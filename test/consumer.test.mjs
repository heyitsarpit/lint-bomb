import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sandbox = mkdtempSync(join(tmpdir(), "lint-bomb-consumer-"));
const consumerRoot = join(sandbox, "consumer");

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: "utf8" });
  const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
  if (result.error) throw result.error;
  return { status: result.status, output, stdout: result.stdout };
}

function runOrThrow(command, args, cwd) {
  const result = run(command, args, cwd);
  assert.equal(result.status, 0, `${command} ${args.join(" ")} failed:\n${result.output}`);
  return result.output;
}

try {
  runOrThrow("nub", ["pack", "--pack-destination", sandbox], repositoryRoot);
  const tarball = join(
    sandbox,
    readdirSync(sandbox).find((name) => name.endsWith(".tgz")),
  );
  const packageJson = {
    name: "lint-bomb-consumer-smoke",
    private: true,
    type: "module",
    packageManager: "nub@0.7.5",
  };
  mkdirSync(consumerRoot, { recursive: true });
  writeFileSync(join(consumerRoot, "package.json"), `${JSON.stringify(packageJson, null, 2)}\n`);
  runOrThrow("nub", ["add", "--save-dev", "--save-exact", "oxlint@1.81.0"], consumerRoot);
  runOrThrow("nub", ["add", "--save-dev", `lint-bomb@file:${tarball}`], consumerRoot);
  runOrThrow("nub", ["install", "--frozen-lockfile"], consumerRoot);
  const installedPackage = join(consumerRoot, "node_modules/lint-bomb");
  assert.ok(
    existsSync(join(installedPackage, "dist/index.js")),
    "installed JavaScript bundle is missing",
  );
  assert.ok(existsSync(join(installedPackage, "LICENSE")), "package license is missing");
  const rulesReference = readFileSync(join(installedPackage, "RULES.md"), "utf8");
  assert.equal(rulesReference, readFileSync(join(repositoryRoot, "RULES.md"), "utf8"));
  const { default: installedPlugin } = await import(
    pathToFileURL(join(installedPackage, "dist/index.js")).href
  );
  assert.equal(Object.keys(installedPlugin.rules).length, 73);
  assert.equal("no-parallel-diagnostic-errors" in installedPlugin.rules, false);
  assert.equal(existsSync(join(installedPackage, "personal")), false);
  const sections = new Map(
    [...rulesReference.matchAll(/^## ([^\n]+)\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm)].map((match) => [
      match[1],
      match[2],
    ]),
  );
  assert.equal(
    [...rulesReference.matchAll(/^## /gm)].length,
    sections.size,
    "duplicate rule headings",
  );
  assert.deepEqual([...sections.keys()].sort(), Object.keys(installedPlugin.rules).sort());
  for (const [name, rule] of Object.entries(installedPlugin.rules)) {
    for (const [messageId, message] of Object.entries(rule.meta.messages)) {
      assert.ok(
        sections.get(name).includes(message),
        `RULES.md does not match the installed ${name}/${messageId} diagnostic`,
      );
    }
  }

  assert.ok(
    existsSync(join(installedPackage, "src/vendor/eslint-stylistic/LICENSE")),
    "vendored license is missing from the package",
  );
  assert.ok(
    existsSync(join(installedPackage, "src/vendor/eslint-stylistic/UPSTREAM.md")),
    "vendored upstream notice is missing from the package",
  );

  const config = join(consumerRoot, ".oxlintrc.json");
  const invalid = join(consumerRoot, "invalid.ts");
  const valid = join(consumerRoot, "valid.ts");
  const expectedFixed =
    "export const first = 1;\n\n/** Second binding. */\nexport const second = 2;\n";
  writeFileSync(
    config,
    `${JSON.stringify(
      {
        jsPlugins: [{ name: "lint-bomb", specifier: "lint-bomb" }],
        rules: { "lint-bomb/require-readable-spacing": "error" },
      },
      null,
      2,
    )}\n`,
  );
  writeFileSync(
    invalid,
    "export const first = 1;\n/** Second binding. */\nexport const second = 2;\n",
  );
  writeFileSync(valid, expectedFixed);

  const oxlint = join(consumerRoot, "node_modules/oxlint/bin/oxlint");
  const reported = run(
    process.execPath,
    [oxlint, "--config", config, invalid, valid],
    consumerRoot,
  );
  assert.equal(reported.status, 1, reported.output);
  assert.match(reported.output, /require-readable-spacing/);

  const fixed = run(process.execPath, [oxlint, "--config", config, "--fix", invalid], consumerRoot);
  assert.equal(fixed.status, 0, fixed.output);
  assert.equal(readFileSync(invalid, "utf8"), expectedFixed);
  assert.equal(readFileSync(valid, "utf8"), expectedFixed);

  const clean = run(process.execPath, [oxlint, "--config", config, invalid, valid], consumerRoot);
  assert.equal(clean.status, 0, clean.output);

  const cacheConfig = join(consumerRoot, "cache.oxlintrc.json");
  const safeAlias = join(consumerRoot, "cache-a-safe.ts");
  const unsafeAlias = join(consumerRoot, "cache-z-unsafe.ts");
  writeFileSync(
    safeAlias,
    "type Payload = string; export type Values = Record<string, Payload>;\n",
  );
  writeFileSync(unsafeAlias, "type Payload = any; export type Values = Record<string, Payload>;\n");
  writeFileSync(
    cacheConfig,
    JSON.stringify({
      jsPlugins: [{ name: "lint-bomb", specifier: "lint-bomb" }],
      rules: {
        "lint-bomb/no-known-value-widening": "error",
        "lint-bomb/no-unsafe-dictionary-type": "error",
      },
    }),
  );
  const cacheResult = run(
    process.execPath,
    [oxlint, "--config", cacheConfig, "--format=json", "--threads=1", safeAlias, unsafeAlias],
    consumerRoot,
  );
  assert.equal(cacheResult.status, 1, cacheResult.output);
  const cacheDiagnostics = JSON.parse(cacheResult.stdout).diagnostics.filter((diagnostic) =>
    diagnostic.code?.startsWith("lint-bomb("),
  );
  assert.equal(cacheDiagnostics.length, 1, cacheResult.output);
  assert.equal(cacheDiagnostics[0].code, "lint-bomb(no-unsafe-dictionary-type)");
  assert.ok(cacheDiagnostics[0].filename.endsWith("cache-z-unsafe.ts"), cacheResult.output);

  // createOnce listeners must release each file's analysis before reusing the worker.
  const isolationConfig = join(consumerRoot, "isolation.oxlintrc.json");
  const dirtyAssertion = join(consumerRoot, "isolation-a-dirty.test.ts");
  const cleanAssertion = join(consumerRoot, "isolation-b-clean.test.ts");
  const dirtyService = join(consumerRoot, "isolation-c-dirty.ts");
  const cleanService = join(consumerRoot, "isolation-d-clean.ts");
  writeFileSync(dirtyAssertion, 'test("conditional", () => { if (flag) expect(1).toBe(1); });');
  writeFileSync(cleanAssertion, 'test("unconditional", () => { expect(1).toBe(1); });');
  writeFileSync(
    dirtyService,
    "export interface AppService { a(): void; b(): void; c(): void; d(): void; }",
  );
  writeFileSync(cleanService, "export interface AppService { a(): void; }");
  writeFileSync(
    isolationConfig,
    JSON.stringify({
      jsPlugins: [{ name: "lint-bomb", specifier: "lint-bomb" }],
      globals: { test: "readonly", expect: "readonly" },
      rules: {
        "lint-bomb/no-expect-in-if": "error",
        "lint-bomb/no-god-service-shape": ["error", { threshold: 3 }],
      },
    }),
  );
  const isolation = run(
    process.execPath,
    [
      oxlint,
      "--config",
      isolationConfig,
      "--format=json",
      "--threads=1",
      dirtyAssertion,
      cleanAssertion,
      dirtyService,
      cleanService,
    ],
    consumerRoot,
  );
  assert.equal(isolation.status, 1, isolation.output);
  const isolationDiagnostics = JSON.parse(isolation.stdout).diagnostics.filter((diagnostic) =>
    diagnostic.code?.startsWith("lint-bomb("),
  );
  assert.equal(isolationDiagnostics.length, 2, isolation.output);
  assert.deepEqual(
    isolationDiagnostics.map((diagnostic) => [diagnostic.code, diagnostic.filename]).sort(),
    [
      ["lint-bomb(no-expect-in-if)", dirtyAssertion],
      ["lint-bomb(no-god-service-shape)", dirtyService],
    ].sort(),
  );

  const wideningConfig = join(consumerRoot, "widening-isolation.oxlintrc.json");
  const wideningDirtyA = join(consumerRoot, "widening-a-dirty.ts");
  const wideningDirtyB = join(consumerRoot, "widening-b-dirty.ts");
  const wideningClean = join(consumerRoot, "widening-c-clean.ts");
  const wideningSource = 'const labels: Record<string, string> = { save: "Save" };';
  writeFileSync(wideningDirtyA, wideningSource);
  writeFileSync(wideningDirtyB, wideningSource);
  writeFileSync(wideningClean, 'const labels = { save: "Save" };');
  writeFileSync(
    wideningConfig,
    JSON.stringify({
      jsPlugins: [{ name: "lint-bomb", specifier: "lint-bomb" }],
      rules: { "lint-bomb/no-known-value-widening": "error" },
    }),
  );
  for (const files of [
    [wideningDirtyA, wideningDirtyB, wideningClean],
    [wideningClean, wideningDirtyB, wideningDirtyA],
  ]) {
    const widening = run(
      process.execPath,
      [oxlint, "--config", wideningConfig, "--format=json", "--threads=1", ...files],
      consumerRoot,
    );
    assert.equal(widening.status, 1, widening.output);
    const findings = JSON.parse(widening.stdout).diagnostics.filter((diagnostic) =>
      diagnostic.code?.startsWith("lint-bomb("),
    );
    assert.deepEqual(
      findings.map((diagnostic) => [diagnostic.code, diagnostic.filename]).sort(),
      [
        ["lint-bomb(no-known-value-widening)", wideningDirtyA],
        ["lint-bomb(no-known-value-widening)", wideningDirtyB],
      ].sort(),
      widening.output,
    );
  }

  const domain = join(consumerRoot, "src/domain");
  const host = join(consumerRoot, "src/host");
  mkdirSync(domain, { recursive: true });
  mkdirSync(host, { recursive: true });
  const domainFile = join(domain, "service.ts");
  const hostFile = join(host, "runtime.ts");
  writeFileSync(
    domainFile,
    'import "../host/runtime";\nexport function inspect(value: object) { return value; }\n',
  );
  writeFileSync(hostFile, "export function inspect(value: object) { return value; }\n");
  writeFileSync(
    config,
    `${JSON.stringify(
      {
        jsPlugins: [{ name: "lint-bomb", specifier: "lint-bomb" }],
        rules: {
          "lint-bomb/no-inward-module-dependency": [
            "error",
            {
              sourceRoot: "src/domain",
              forbiddenRoots: ["src/host"],
            },
          ],
        },
        overrides: [
          { files: ["src/domain/**/*.ts"], rules: { "lint-bomb/no-object-type": "error" } },
        ],
      },
      null,
      2,
    )}\n`,
  );
  const scoped = run(
    process.execPath,
    [oxlint, "--config", config, "--format", "json", domainFile, hostFile],
    consumerRoot,
  );
  assert.equal(scoped.status, 1, scoped.output);
  const diagnostics = JSON.parse(scoped.output).diagnostics;
  const policyFindings = diagnostics.filter((diagnostic) =>
    diagnostic.code?.startsWith("lint-bomb("),
  );
  assert.equal(policyFindings.length, 2, scoped.output);
  assert.ok(
    policyFindings.every((diagnostic) => diagnostic.filename.endsWith("src/domain/service.ts")),
    scoped.output,
  );
  assert.ok(
    policyFindings.some((diagnostic) => diagnostic.code.includes("no-inward-module-dependency")),
    scoped.output,
  );
  assert.ok(
    policyFindings.some((diagnostic) => diagnostic.code.includes("no-object-type")),
    scoped.output,
  );

  writeFileSync(
    config,
    `${JSON.stringify(
      {
        jsPlugins: [{ name: "lint-bomb", specifier: "lint-bomb" }],
        rules: { "lint-bomb/no-inward-module-dependency": "error" },
      },
      null,
      2,
    )}\n`,
  );
  const missingBoundary = run(
    process.execPath,
    [oxlint, "--config", config, domainFile],
    consumerRoot,
  );
  assert.equal(missingBoundary.status, 1, missingBoundary.output);
  assert.match(missingBoundary.output, /Configure explicit nonempty architecture boundaries/);
  // Exercise the installed plugin, option schemas and path policies together.
  const application = join(consumerRoot, "src/application");
  const wire = join(application, "wire");
  const outside = join(consumerRoot, "src/application-other");
  mkdirSync(wire, { recursive: true });
  mkdirSync(outside, { recursive: true });
  const admissionFile = join(application, "admission.ts");
  const stateFile = join(application, "registry.ts");
  const modelFile = join(application, "models.ts");
  const wireFile = join(wire, "payload.ts");
  const outsideFile = join(outside, "unselected.ts");
  const invalidAdmission =
    "export const isProfile = (value: unknown): value is { name: string } => true;\n";
  const invalidState =
    "const members = new Map<string, string>();\nexport const register = (id: string) => members.set(id, id);\n";
  const internalModel =
    'export type Projection = { _tag: "Connected"; id: string } | { _tag: "Disconnected"; reason: string };\n';
  writeFileSync(admissionFile, invalidAdmission);
  writeFileSync(stateFile, invalidState);
  writeFileSync(modelFile, internalModel);
  writeFileSync(wireFile, internalModel);
  writeFileSync(outsideFile, invalidAdmission + invalidState + internalModel);
  writeFileSync(hostFile, invalidState);
  writeFileSync(
    config,
    `${JSON.stringify(
      {
        jsPlugins: [{ name: "lint-bomb", specifier: "lint-bomb" }],
        rules: {
          "lint-bomb/no-unknown": [
            "error",
            {
              sourceRoots: ["src/application"],
              admissionFiles: ["src/application/admission.ts"],
            },
          ],
          "lint-bomb/no-module-level-mutable-state": [
            "error",
            {
              sourceRoots: ["src/application", "src/host"],
              allowedFiles: ["src/host/runtime.ts"],
            },
          ],
          "lint-bomb/prefer-effect-native-tagged-types": [
            "error",
            {
              modelRoots: ["src/application"],
              excludedFiles: ["src/application/wire/payload.ts"],
            },
          ],
        },
      },
      null,
      2,
    )}\n`,
  );
  const policyFiles = [admissionFile, stateFile, modelFile, wireFile, outsideFile, hostFile];
  const acceptedPolicies = run(
    process.execPath,
    [oxlint, "--config", config, "--format", "json", ...policyFiles],
    consumerRoot,
  );
  assert.equal(acceptedPolicies.status, 1, acceptedPolicies.output);
  assert.match(
    acceptedPolicies.output,
    /^\s*\{/,
    `Accepted policy configuration must load:\n${acceptedPolicies.output}`,
  );
  const acceptedFindings = JSON.parse(acceptedPolicies.output).diagnostics.filter((diagnostic) =>
    diagnostic.code?.startsWith("lint-bomb("),
  );
  assert.equal(acceptedFindings.length, 3, acceptedPolicies.output);
  for (const [rule, filename, prescription] of [
    ["no-unknown", "src/application/admission.ts", /Schema/],
    ["no-module-level-mutable-state", "src/application/registry.ts", /Service Layer/],
    ["prefer-effect-native-tagged-types", "src/application/models.ts", /Data\.TaggedEnum/],
  ]) {
    const finding = acceptedFindings.find((diagnostic) => diagnostic.code.includes(rule));
    assert.ok(finding, acceptedPolicies.output);
    assert.ok(finding.filename.replaceAll("\\", "/").endsWith(filename), acceptedPolicies.output);
    assert.match(finding.message, prescription);
  }

  writeFileSync(
    admissionFile,
    `import { Schema } from "effect";
const Profile = Schema.Struct({ name: Schema.String });
export const decodeProfile = Schema.decodeUnknownResult(Profile);
`,
  );
  writeFileSync(
    stateFile,
    `import { Context, Effect, Layer } from "effect";
export class Registry extends Context.Service<Registry, { register: (id: string) => Effect.Effect<void> }>()("app/Registry") {
  static layer = Layer.effect(Registry, Effect.sync(() => {
    const members = new Map<string, string>();
    return Registry.of({ register: (id: string) => Effect.sync(() => { members.set(id, id); }) });
  }));
}
`,
  );
  writeFileSync(
    modelFile,
    `import { Data } from "effect";
export type Projection = Data.TaggedEnum<{ Connected: { id: string }; Disconnected: { reason: string } }>;
export const Projection = Data.taggedEnum<Projection>();
`,
  );
  const correctedPolicies = run(
    process.execPath,
    [oxlint, "--config", config, "--format", "json", ...policyFiles],
    consumerRoot,
  );
  assert.equal(correctedPolicies.status, 0, correctedPolicies.output);
  assert.equal(
    JSON.parse(correctedPolicies.output).diagnostics.filter((diagnostic) =>
      diagnostic.code?.startsWith("lint-bomb("),
    ).length,
    0,
    correctedPolicies.output,
  );
  const constructionFile = join(application, "construction.ts");
  const constructionSource = `import { Data, Effect } from "effect";
type Phase = Data.TaggedEnum<{ Ready: { value: number }; Done: {} }>;
const Phase = Data.taggedEnum<Phase>();
const state: Phase = { _tag: "Ready", value: 1 };
const resource = Effect.acquireRelease(Effect.succeed(new Map()), () => Effect.void);
`;
  writeFileSync(constructionFile, constructionSource);
  writeFileSync(
    config,
    JSON.stringify({
      jsPlugins: [{ name: "lint-bomb", specifier: "lint-bomb" }],
      rules: {
        "lint-bomb/prefer-effect-native-tagged-types": "error",
        "lint-bomb/no-stateful-effect-construction": "error",
      },
    }),
  );
  const construction = run(
    process.execPath,
    [oxlint, "--config", config, "--format=json", constructionFile],
    consumerRoot,
  );
  assert.equal(construction.status, 1, construction.output);
  assert.deepEqual(
    JSON.parse(construction.stdout)
      .diagnostics.filter((diagnostic) => diagnostic.code?.startsWith("lint-bomb("))
      .map((diagnostic) => diagnostic.code)
      .sort(),
    ["lint-bomb(no-stateful-effect-construction)", "lint-bomb(prefer-effect-native-tagged-types)"],
  );
  writeFileSync(
    constructionFile,
    constructionSource
      .replace('{ _tag: "Ready", value: 1 }', "Phase.Ready({ value: 1 })")
      .replace("Effect.succeed(new Map())", "Effect.sync(() => new Map())"),
  );
  const correctedConstruction = run(
    process.execPath,
    [oxlint, "--config", config, "--format=json", constructionFile],
    consumerRoot,
  );
  assert.equal(correctedConstruction.status, 0, correctedConstruction.output);
  console.log(
    "installed package smoke passed: diagnostics, autofix, directory overrides, required boundaries, and accepted prescription policies",
  );
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
