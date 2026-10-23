#!/usr/bin/env node

import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const harnessPath = join(repoRoot, "benchmarks/run.mjs");
const options = parseArgs(process.argv.slice(2));
const warmups = integerOption("warmups", options.warmups ?? "1", 0);
const trials = integerOption("trials", options.trials ?? "5", 1);
const threads = integerOption("threads", options.threads ?? "1", 1);
const tempRoot = await mkdtemp(join(tmpdir(), "lint-bomb-cache-"));

try {
  await symlink(join(repoRoot, "node_modules"), join(tempRoot, "node_modules"), "dir");
  const optimizedSource = join(tempRoot, "snapshot/src");
  const controlSource = join(tempRoot, "control/src");
  await cp(join(repoRoot, "src"), optimizedSource, { recursive: true });
  await cp(optimizedSource, controlSource, { recursive: true });
  const sourceSha256 = await hashTree(optimizedSource);
  await disableTypeEnvironmentCache(join(controlSource, "shared/dictionary-types.ts"));

  const optimizedPlugin = join(tempRoot, "optimized/dist/index.js");
  const controlPlugin = join(tempRoot, "control/dist/index.js");
  await buildPlugin(optimizedSource, optimizedPlugin);
  await buildPlugin(controlSource, controlPlugin);

  const commonArgs = [
    "--only",
    "no-known-value-widening,no-unsafe-dictionary-type",
    "--warmups",
    String(warmups),
    "--trials",
    String(trials),
    "--threads",
    String(threads),
  ];
  if (options.corpus) commonArgs.push("--corpus", options.corpus);
  if (options["corpus-revision"]) commonArgs.push("--corpus-revision", options["corpus-revision"]);

  const control = await runBenchmark(controlPlugin, commonArgs);
  const optimized = await runBenchmark(optimizedPlugin, commonArgs);
  assertDiagnosticsMatch(control, optimized);
  const result = {
    format: "lint-bomb-cache-comparison-v1",
    sourceSha256,
    method: "same copied src tree; control disables only the Program-keyed TypeEnvironment WeakMap",
    control: { pluginSha256: control.plugin.sha256, benchmark: control },
    optimized: { pluginSha256: optimized.plugin.sha256, benchmark: optimized },
    diagnosticsMatch: true,
  };
  const json = `${JSON.stringify(result, null, 2)}\n`;
  if (options.out) await writeFile(resolve(options.out), json);
  else process.stdout.write(json);
} finally {
  await rm(tempRoot, { recursive: true, force: true });
}

function parseArgs(values) {
  const parsed = {};
  for (let index = 0; index < values.length; index += 1) {
    const argument = values[index];
    if (!argument.startsWith("--")) throw new Error(`Unexpected argument: ${argument}`);
    const key = argument.slice(2);
    const value = values[index + 1];
    if (!value || value.startsWith("--")) throw new Error(`Missing value for --${key}`);
    if (!["corpus", "corpus-revision", "warmups", "trials", "threads", "out"].includes(key)) {
      throw new Error(`Unknown option: --${key}`);
    }
    parsed[key] = value;
    index += 1;
  }
  return parsed;
}

function integerOption(name, value, minimum) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < minimum)
    throw new Error(`--${name} must be an integer >= ${minimum}`);
  return parsed;
}

async function disableTypeEnvironmentCache(path) {
  let source = await readFile(path, "utf8");
  const cacheDeclaration =
    "const typeEnvironments = new WeakMap<ESTree.Program, TypeEnvironment>();\n\n";
  const lookup =
    "\tconst cached = typeEnvironments.get(program);\n\tif (cached !== undefined) return cached;\n\n";
  const storedReturn =
    "\tconst environment = { aliases, interfaces, shadowedNames };\n\ttypeEnvironments.set(program, environment);\n\treturn environment;";
  for (const [label, snippet] of [
    ["declaration", cacheDeclaration],
    ["lookup", lookup],
    ["store", storedReturn],
  ]) {
    if (!source.includes(snippet))
      throw new Error(`Expected cache ${label} was not found in ${path}`);
  }
  source = source.replace(cacheDeclaration, "").replace(lookup, "");
  source = source.replace(storedReturn, "\treturn { aliases, interfaces, shadowedNames };");
  await writeFile(path, source);
}

async function buildPlugin(sourceRoot, outputPath) {
  await mkdir(dirname(outputPath), { recursive: true });
  const entry = join(sourceRoot, "index.ts");
  const args = [
    entry,
    "--bundle",
    "--platform=node",
    "--format=esm",
    "--target=node22",
    "--packages=external",
    `--outfile=${outputPath}`,
    "--legal-comments=inline",
  ];
  await run(join(repoRoot, "node_modules/.bin/esbuild"), args, repoRoot);
}

async function runBenchmark(plugin, commonArgs) {
  const args = [harnessPath, "--plugin", plugin, ...commonArgs];
  const output = await run(process.execPath, args, repoRoot);
  return JSON.parse(output.stdout);
}

function run(command, args, cwd) {
  return new Promise((resolveRun, reject) => {
    const child = spawn(command, args, { cwd, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.setEncoding("utf8").on("data", (chunk) => {
      stderr += chunk;
    });
    child.once("error", reject);
    child.once("close", (code) => {
      if (code !== 0)
        reject(
          new Error(
            `${command} exited ${code}: ${stderr.slice(0, 2_000)}\n${stdout.slice(0, 2_000)}`,
          ),
        );
      else resolveRun({ stdout, stderr });
    });
  });
}

function assertDiagnosticsMatch(control, optimized) {
  for (const name of ["focusedPair", "all"]) {
    const before = control[name];
    const after = optimized[name];
    if (
      JSON.stringify(before.diagnostics) !== JSON.stringify(after.diagnostics) ||
      JSON.stringify(before.diagnosticIdentities) !== JSON.stringify(after.diagnosticIdentities)
    ) {
      throw new Error(`Diagnostic counts or identities differ in ${name}`);
    }
  }
}

async function hashTree(directory) {
  const hash = createHash("sha256");
  async function visit(current) {
    for (const entry of (await readdir(current, { withFileTypes: true })).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile())
        hash
          .update(path.slice(directory.length + 1))
          .update("\0")
          .update(await readFile(path))
          .update("\0");
    }
  }
  await visit(directory);
  return hash.digest("hex");
}
