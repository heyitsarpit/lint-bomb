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
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sandbox = mkdtempSync(join(tmpdir(), "lint-bomb-consumer-"));
const consumerRoot = join(sandbox, "consumer");

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: "utf8" });
  const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
  if (result.error) throw result.error;
  return { status: result.status, output };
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
  console.log(
    "installed package smoke passed: diagnostics, autofix, directory overrides, required boundaries, and accepted prescription policies",
  );
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
