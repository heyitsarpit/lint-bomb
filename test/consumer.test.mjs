import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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
  const tarball = join(sandbox, readdirSync(sandbox).find((name) => name.endsWith(".tgz")));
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
  assert.ok(existsSync(join(installedPackage, "dist/index.js")), "installed JavaScript bundle is missing");
  assert.ok(existsSync(join(installedPackage, "LICENSE")), "package license is missing");
  assert.ok(existsSync(join(installedPackage, "src/vendor/eslint-stylistic/LICENSE")), "vendored license is missing from the package");
  assert.ok(existsSync(join(installedPackage, "src/vendor/eslint-stylistic/UPSTREAM.md")), "vendored upstream notice is missing from the package");

  const config = join(consumerRoot, ".oxlintrc.json");
  const invalid = join(consumerRoot, "invalid.ts");
  const valid = join(consumerRoot, "valid.ts");
  const expectedFixed = "export const first = 1;\n\nexport const second = 2;\n";
  writeFileSync(config, `${JSON.stringify({
    jsPlugins: [{ name: "lint-bomb", specifier: "lint-bomb" }],
    rules: { "lint-bomb/require-readable-spacing": "error" },
  }, null, 2)}\n`);
  writeFileSync(invalid, "export const first = 1;\nexport const second = 2;\n");
  writeFileSync(valid, expectedFixed);

  const oxlint = join(consumerRoot, "node_modules/oxlint/bin/oxlint");
  const reported = run(process.execPath, [oxlint, "--config", config, invalid, valid], consumerRoot);
  assert.equal(reported.status, 1, reported.output);
  assert.match(reported.output, /require-readable-spacing/);

  const fixed = run(process.execPath, [oxlint, "--config", config, "--fix", invalid], consumerRoot);
  assert.equal(fixed.status, 0, fixed.output);
  assert.equal(readFileSync(invalid, "utf8"), expectedFixed);
  assert.equal(readFileSync(valid, "utf8"), expectedFixed);

  const clean = run(process.execPath, [oxlint, "--config", config, invalid, valid], consumerRoot);
  assert.equal(clean.status, 0, clean.output);
  console.log("installed package smoke passed: findings, valid input, and automatic fix");
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
