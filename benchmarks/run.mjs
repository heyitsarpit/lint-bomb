#!/usr/bin/env node

import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = parseArgs(process.argv.slice(2));
const pluginPath = resolve(args.plugin ?? join(repoRoot, "dist/index.js"));
const oxlintPath = resolve(args.oxlint ?? join(repoRoot, "node_modules/.bin/oxlint"));
const corpusPath = args.corpus ? resolve(args.corpus) : null;
const warmups = integerArg("warmups", args.warmups ?? "1");
const trials = integerArg("trials", args.trials ?? "3");
const threads = integerArg("threads", args.threads ?? "1");
const imported = await import(pathToFileURL(pluginPath).href);
const rules = Object.keys(imported.default?.rules ?? {}).sort();
if (rules.length !== 71) throw new Error(`Expected 71 lint-bomb rules; found ${rules.length}`);
if (trials < 1) throw new Error("--trials must be at least 1");
const selectedRules = args.only ? args.only.split(",") : rules;
for (const name of selectedRules)
  if (!rules.includes(name)) throw new Error(`Unknown lint-bomb rule: ${name}`);
const focusedPairRules = ["no-known-value-widening", "no-unsafe-dictionary-type"];

const options = {
  "no-effect-runner-in-domain": {
    allowedFiles: ["packages/flow-state-rewrite/src/hosts/runtime.ts"],
  },
  "no-escape-hatch-assertion": {
    allowedFiles: ["packages/flow-state-rewrite/src/hosts/runtime.ts"],
  },
  "no-inward-module-dependency": {
    sourceRoot: "packages/flow-state-rewrite/src/model",
    forbiddenRoots: [
      "packages/flow-state-rewrite/src/runtime",
      "packages/flow-state-rewrite/src/hosts",
    ],
  },
  "no-module-level-mutable-state": {
    sourceRoots: ["packages/flow-state-rewrite/src"],
    applicationFiles: ["packages/flow-state-rewrite/src/app/state.ts"],
    allowedFiles: ["packages/flow-state-rewrite/src/hosts/runtime.ts"],
  },
  "no-package-dist-or-self-import-in-src": {
    packageName: "flow-state-rewrite",
    sourceRoot: "packages/flow-state-rewrite/src",
  },
  "no-public-entrypoint-export-drift": {
    sourceRoot: "packages/flow-state-rewrite/src",
    entrypoints: ["index.ts", "react-entry.ts", "testing.ts", "server.ts", "inspect.ts"],
  },
  "no-shallow-json-domain-cast": {
    allowedFiles: ["packages/flow-state-rewrite/src/hosts/runtime.ts"],
  },
  "no-unknown": {
    sourceRoots: ["packages/flow-state-rewrite/src"],
    admissionRoots: ["packages/flow-state-rewrite/src/admission"],
    reportAnyAdmissionPredicates: false,
  },
  "no-unmanaged-effect-scope": {
    allowedFiles: ["packages/flow-state-rewrite/src/hosts/runtime.ts"],
  },
  "no-unsafe-fiber-methods": { allowedFiles: ["packages/flow-state-rewrite/src/hosts/runtime.ts"] },
  "no-unwrapped-promise-in-effect-core": {
    allowedFiles: ["packages/flow-state-rewrite/src/hosts/runtime.ts"],
  },
  "prefer-effect-native-tagged-types": { modelRoots: ["packages/flow-state-rewrite/src/model"] },
};

const root = await mkdtemp(join(tmpdir(), "lint-bomb-bench-"));
try {
  const sourceFiles = [];
  if (corpusPath) {
    await copyTypeScriptTree(
      corpusPath,
      join(root, "packages/flow-state-rewrite/src/repo"),
      sourceFiles,
    );
  } else {
    await copyTypeScriptTree(join(repoRoot, "examples"), join(root, "examples"), sourceFiles);
  }
  for (const [path, source] of Object.entries(scopeFixtures())) {
    await put(root, path, source, sourceFiles);
  }
  await put(
    root,
    "packages/flow-state-rewrite/src/app/benchmark-stress.ts",
    stressFixture(2500),
    sourceFiles,
  );
  sourceFiles.sort((a, b) => a.path.localeCompare(b.path));
  const corpus = corpusMetadata(sourceFiles);

  const configurations = {
    "no-plugin": { rules: {} },
    "plugin-idle": { jsPlugins: [{ name: "lint-bomb", specifier: pluginPath }], rules: {} },
  };
  for (const name of rules) {
    configurations[`rule-${name}`] = {
      jsPlugins: [{ name: "lint-bomb", specifier: pluginPath }],
      rules: { [`lint-bomb/${name}`]: ["error", ...(options[name] ? [options[name]] : [])] },
    };
  }
  configurations.all = {
    jsPlugins: [{ name: "lint-bomb", specifier: pluginPath }],
    rules: Object.fromEntries(
      rules.map((name) => [
        `lint-bomb/${name}`,
        ["error", ...(options[name] ? [options[name]] : [])],
      ]),
    ),
  };
  configurations["focused-pair"] = {
    jsPlugins: [{ name: "lint-bomb", specifier: pluginPath }],
    rules: Object.fromEntries(
      focusedPairRules.map((name) => [
        `lint-bomb/${name}`,
        ["error", ...(options[name] ? [options[name]] : [])],
      ]),
    ),
  };
  for (const [name, config] of Object.entries(configurations)) {
    await writeFile(join(root, `${name}.json`), JSON.stringify(config));
  }

  const startup = {};
  for (const name of ["no-plugin", "plugin-idle"]) {
    startup[name] = await measure(name);
  }
  const perRule = {};
  for (const name of selectedRules) perRule[name] = await measure(`rule-${name}`);
  const focusedPair = await measure("focused-pair");
  assertAliasIsolation(focusedPair.diagnosticIdentities);
  const all = await measure("all");
  const version = await runVersion();
  const result = {
    format: "lint-bomb-benchmark-v1",
    createdAt: new Date().toISOString(),
    environment: {
      platform: process.platform,
      release: (await import("node:os")).release(),
      arch: process.arch,
      cpus: (await import("node:os"))
        .cpus()
        .map((cpu) => cpu.model)
        .filter((model, i, allModels) => allModels.indexOf(model) === i),
      node: process.version,
      oxlint: version,
      threads,
      warmups,
      trials,
      selectedRules,
    },
    plugin: { sha256: await hashFile(pluginPath), rules: rules.length },
    corpus: { ...corpus, sourceRevision: args["corpus-revision"] ?? null },
    startup,
    perRule,
    focusedPair,
    all,
    timingsSummaryEmitted: [
      startup["no-plugin"],
      startup["plugin-idle"],
      ...Object.values(perRule),
      focusedPair,
      all,
    ].some((entry) => entry.timingsSummaryEmitted),
  };
  const json = `${JSON.stringify(result, null, 2)}\n`;
  if (args.out) await writeFile(resolve(args.out), json);
  else process.stdout.write(json);
  console.error(
    `Benchmarked ${rules.length} rules on ${corpus.files} files (${corpus.lines.toLocaleString()} lines, ${corpus.bytes.toLocaleString()} bytes).`,
  );

  async function measure(configName) {
    const command = [
      "--config",
      join(root, `${configName}.json`),
      "--disable-nested-config",
      "--threads",
      String(threads),
      "--format=json",
      "--debug",
      "timings",
      "-A",
      "all",
      ".",
    ];
    for (let i = 0; i < warmups; i += 1) await runOxlint(command);
    const samples = [];
    for (let i = 0; i < trials; i += 1) samples.push(await runOxlint(command));
    const counts = samples.map((sample) => sample.counts);
    if (counts.some((count) => JSON.stringify(count) !== JSON.stringify(counts[0]))) {
      throw new Error(`Diagnostic counts varied across trials for ${configName}`);
    }
    const identities = samples.map((sample) => sample.diagnosticIdentities);
    if (identities.some((value) => JSON.stringify(value) !== JSON.stringify(identities[0]))) {
      throw new Error(`Diagnostic identities varied across trials for ${configName}`);
    }
    return {
      wallMs: summarize(samples.map((sample) => sample.wallMs)),
      oxlintStartSeconds: summarize(samples.map((sample) => sample.startSeconds)),
      diagnostics: counts[0],
      diagnosticIdentities: identities[0],
      timingsSummaryEmitted: samples.some((sample) => sample.timingsSummaryEmitted),
    };
  }

  async function runOxlint(command) {
    const started = process.hrtime.bigint();
    const child = spawn(oxlintPath, command, { cwd: root });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.setEncoding("utf8").on("data", (chunk) => {
      stderr += chunk;
    });
    const exitCode = await new Promise((resolveExit, reject) => {
      child.once("error", reject);
      child.once("close", resolveExit);
    });
    const wallMs = Number(process.hrtime.bigint() - started) / 1e6;
    if (exitCode !== 0 && exitCode !== 1) {
      throw new Error(
        `Oxlint exited ${exitCode}: ${stderr.slice(0, 2000)}\n${stdout.slice(0, 2000)}`,
      );
    }
    const json = extractJson(stdout);
    const counts = Object.create(null);
    const diagnosticIdentities = [];
    for (const diagnostic of json.diagnostics ?? []) {
      const match = /^lint-bomb\((.+)\)$/u.exec(diagnostic.code ?? "");
      if (!match) continue;
      counts[match[1]] = (counts[match[1]] ?? 0) + 1;
      const filename = relative(root, resolve(root, diagnostic.filename ?? ""));
      const spans = (diagnostic.labels ?? [])
        .map(({ span }) => `${span.line}:${span.column}:${span.offset}+${span.length}`)
        .join(",");
      diagnosticIdentities.push(
        [match[1], filename, diagnostic.severity, spans, diagnostic.message].join("\0"),
      );
    }
    return {
      wallMs,
      startSeconds: json.start_time ?? null,
      counts: Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b))),
      diagnosticIdentities: diagnosticIdentities.sort(),
      timingsSummaryEmitted: /Rule timings:/u.test(stdout + stderr),
    };
  }
} finally {
  await rm(root, { recursive: true, force: true });
}

function assertAliasIsolation(identities) {
  const relevant = identities.filter((identity) => identity.includes("benchmark-alias-"));
  if (
    relevant.length !== 1 ||
    !relevant[0]?.includes("benchmark-alias-z-unsafe.ts") ||
    !relevant[0]?.startsWith("no-unsafe-dictionary-type\0")
  ) {
    throw new Error(
      `Same-name alias fixture did not isolate the unsafe definition: ${JSON.stringify(relevant)}`,
    );
  }
}

function parseArgs(values) {
  const parsed = {};
  for (let i = 0; i < values.length; i += 1) {
    const arg = values[i];
    if (!arg.startsWith("--")) throw new Error(`Unexpected argument: ${arg}`);
    const key = arg.slice(2);
    const value = values[i + 1];
    if (!value || value.startsWith("--")) throw new Error(`Missing value for --${key}`);
    parsed[key] = value;
    i += 1;
  }
  return parsed;
}

function integerArg(name, value) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < (name === "threads" ? 1 : 0)) {
    throw new Error(`--${name} must be an integer >= ${name === "threads" ? 1 : 0}`);
  }
  return parsed;
}

async function copyTypeScriptTree(from, to, output) {
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const source = join(from, entry.name);
    if (entry.isDirectory()) await copyTypeScriptTree(source, join(to, entry.name), output);
    else if (entry.isFile() && /\.(?:ts|tsx)$/u.test(entry.name)) {
      await mkdir(dirname(join(to, entry.name)), { recursive: true });
      const contents = await readFile(source);
      await writeFile(join(to, entry.name), contents);
      output.push({ path: relative(root, join(to, entry.name)), contents });
    }
  }
}

async function put(base, path, source, output) {
  const fullPath = join(base, path);
  await mkdir(dirname(fullPath), { recursive: true });
  const contents = Buffer.from(source);
  await writeFile(fullPath, contents);
  output.push({ path, contents });
}

function corpusMetadata(files) {
  const hash = createHash("sha256");
  let lines = 0;
  let bytes = 0;
  for (const file of files) {
    hash.update(file.path).update("\0").update(file.contents).update("\0");
    bytes += file.contents.byteLength;
    lines += file.contents.toString("utf8").split("\n").length - 1;
  }
  return { files: files.length, lines, bytes, sha256: hash.digest("hex") };
}

function scopeFixtures() {
  const src = "packages/flow-state-rewrite/src";
  return {
    [`${src}/admission/decode.ts`]: `export function decode(input: unknown) {\n\tif (typeof input === "object" && input !== null) return input as { id: string };\n\treturn {};\n}\n`,
    [`${src}/app/state.ts`]: `import type { Runtime } from "flow-state-rewrite/dist/runtime";\n\nlet active: string[] = [];\nexport function activate(id: string) { active.push(id); return Runtime; }\n`,
    [`${src}/hosts/runtime.ts`]: `export function runHost(effect: unknown) { return JSON.parse(String(effect)) as unknown; }\n`,
    [`${src}/model/state.ts`]: `import type { Runtime } from "../runtime/runtime.js";\n\nexport type State = { _tag: "Empty" } | { _tag: "Ready"; value: string };\nexport type Model = { readonly state: State; readonly runtime: Runtime };\n`,
    [`${src}/runtime/runtime.ts`]: `export interface Runtime { readonly run: (value: string) => Promise<string> }\n`,
    [`${src}/index.ts`]: `export * from "./repo/index.js";\nexport * from "./app/state.js";\n`,
    [`${src}/react-entry.ts`]: `export * from "./index.js";\n`,
    [`${src}/testing.ts`]: `export { activate } from "./app/state.js";\n`,
    [`${src}/server.ts`]: `export { activate } from "./app/state.js";\n`,
    [`${src}/inspect.ts`]: `export { activate } from "./app/state.js";\n`,
    [`${src}/model/benchmark-alias-a-safe.ts`]: `type BenchmarkPayload = string;\nexport type BenchmarkDictionary = Record<string, BenchmarkPayload>;\n`,
    [`${src}/model/benchmark-alias-z-unsafe.ts`]: `type BenchmarkPayload = any;\nexport type BenchmarkDictionary = Record<string, BenchmarkPayload>;\n`,
  };
}

function stressFixture(count) {
  const blocks = [];
  for (let i = 0; i < count; i += 1) {
    const id = String(i).padStart(4, "0");
    blocks.push(
      `export function selectRecord${id}(record: BenchmarkRecord, minimum: number) {\n\tconst selected = record.values.filter((value) => value >= minimum);\n\tconst projected = selected.map((value) => value + record.key.length);\n\tconst total = projected.reduce((sum, value) => sum + value, 0);\n\n\treturn { key: record.key, values: projected, total, mode: total === 0 ? "empty" as const : "ready" as const };\n}`,
    );
  }
  return `type BenchmarkRecord = { key: string; values: number[]; enabled: boolean };\n\n${blocks.join("\n\n")}\n`;
}

function summarize(samples) {
  const values = [...samples].sort((a, b) => a - b);
  const median = values[Math.floor(values.length / 2)] ?? 0;
  const deviations = values.map((value) => Math.abs(value - median)).sort((a, b) => a - b);
  return {
    median: round(median),
    min: round(values[0] ?? 0),
    max: round(values.at(-1) ?? 0),
    mad: round(deviations[Math.floor(deviations.length / 2)] ?? 0),
    samples: samples.map(round),
  };
}

function round(value) {
  return Math.round(value * 1000) / 1000;
}

function extractJson(output) {
  const start = output.indexOf("{");
  if (start < 0) throw new Error(`Oxlint did not emit JSON: ${output.slice(0, 2000)}`);
  let depth = 0;
  let quoted = false;
  let escaped = false;
  for (let i = start; i < output.length; i += 1) {
    const char = output[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === "{") depth += 1;
    else if (char === "}" && --depth === 0) return JSON.parse(output.slice(start, i + 1));
  }
  throw new Error("Oxlint emitted incomplete JSON");
}

async function hashFile(path) {
  return createHash("sha256")
    .update(await readFile(path))
    .digest("hex");
}

async function runVersion() {
  const child = spawn(oxlintPath, ["--version"]);
  let stdout = "";
  child.stdout.setEncoding("utf8").on("data", (chunk) => {
    stdout += chunk;
  });
  await new Promise((resolveExit, reject) => {
    child.once("error", reject);
    child.once("close", resolveExit);
  });
  return stdout.trim();
}
