# lint-bomb

70 opinionated Oxlint rules enforcing a specific Effect-first TypeScript writing style.
Vendor the source so your project can edit the rules, messages, and configuration.
The rules are one policy; TypeScript and Effect prescriptions belong together.

Read [RULES.md](RULES.md) for rule targets, prescriptions, messages, and options.
See [style.ts](examples/style.ts) and the [examples](examples/).

## Install into a project

Give these instructions to your coding agent. Use Node.js 22.18 or newer.
Keep existing lint rules and configuration when adding the plugin.

1. Download an exact repository revision. Preserve local changes and record the source commit.
   Keep the vendored copy in `tools/lint-bomb/`.
2. Copy `src/`, `test/rules.test.ts`, `LICENSE`, `RULES.md`, `STYLE.md`, and `examples/`
   into `tools/lint-bomb/`. Preserve relative paths and nested license notices.
3. Install pinned tools with the project's package manager. The tested lint/build versions are:

   ```sh
   npm install --save-dev --save-exact \
     oxlint@1.81.0 @oxlint/plugins@1.81.0 esbuild@0.28.1
   ```

   For TypeScript 7, install a compatible, pinned `@effect/tsgo` and complete its
   [official setup](https://github.com/Effect-TS/tsgo#installation).
   Run its compiler diagnostics in CI alongside lint checks.
   Use the application’s pinned Effect version when running the examples.

4. Build the editable source:

   ```sh
   npx --no-install esbuild tools/lint-bomb/src/index.ts \
     --bundle --platform=node --format=esm --target=node22 \
     --packages=external --legal-comments=inline \
     --outfile=tools/lint-bomb/dist/index.mjs
   ```

5. Merge the plugin into the existing Oxlint or Vite+ configuration:

   ```json
   {
     "ignorePatterns": ["tools/lint-bomb/**"],
     "jsPlugins": [{ "name": "lint-bomb", "specifier": "./tools/lint-bomb/dist/index.mjs" }],
     "rules": {
       "lint-bomb/no-explicit-any": "error"
     }
   }
   ```

   This configuration enables one rule. Select the remaining rules from [RULES.md](RULES.md).
   Use each rule’s documented severity and options.
   Set project-specific paths, public entrypoints, and module boundaries before enabling those rules.

   For Vite+, place these settings under `lint`.
   Also add `tools/lint-bomb/**` to `fmt.ignorePatterns`.
   Keep the plugin path relative to your configuration file.

   Run the copied rule tests:

   ```sh
   node --experimental-strip-types tools/lint-bomb/test/rules.test.ts
   ```

   Run the project’s lint, typecheck, and test commands.
   Add the plugin build before lint in CI and after dependency installation.

## Edit and update

Edit rules in `tools/lint-bomb/src/` and their colocated tests.
Run the copied rule tests and rebuild the plugin after each change.

Keep local changes in version control.
For an upstream update, compare against the recorded revision and merge the required changes.
Preserve local rule settings, messages, and project boundaries.

## Rule reference

[RULES.md](RULES.md) lists failing code, corrected code, diagnostic messages, and configuration.
Use [style.ts](examples/style.ts) and the [examples folder](examples/) as companion code.

## Develop

Requires Node.js 22.18+ and nub 0.7.5.

```sh
nub install --frozen-lockfile
nub run check
nub run build
```
# lint-bomb
# lint-bomb
# lint-bomb
