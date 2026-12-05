# lint-bomb

86 opinionated Oxlint rules for an Effect-first TypeScript writing style.

The rules are one policy: TypeScript and Effect prescriptions belong together. You vendor the source into your
project, so you can edit the rules, messages and configuration.

lint-bomb is specific to Effect TypeScript projects, and it stands alone. It is an optional companion to
[skill-suites](https://github.com/heyitsarpit/skill-suites) and
[project-wiki](https://github.com/heyitsarpit/project-wiki): neither needs it, and it needs neither.
To set up all three, see [mesa-harness](https://github.com/heyitsarpit/mesa-harness).

| Read | For |
|---|---|
| [RULES.md](RULES.md) | Rule targets, prescriptions, messages and options |
| [STYLE.md](STYLE.md) | The style the rules enforce |
| [examples/style.ts](examples/style.ts), [examples/](examples/) | Companion code that passes every rule |

## Install into a project

Give these instructions to your coding agent. Use Node.js 22.18 or newer. Keep existing lint rules and configuration
when adding the plugin.

### 1. Vendor the source

Download an exact revision of [heyitsarpit/lint-bomb](https://github.com/heyitsarpit/lint-bomb). Preserve local
changes and record the source commit. Copy these into `tools/lint-bomb/`, keeping relative paths and nested license
notices:

- `src/`
- `test/rules.test.ts`
- `LICENSE`
- `RULES.md`
- `STYLE.md`
- `examples/`

### 2. Install the pinned tools

These are the tested lint and build versions:

```sh
npm install --save-dev --save-exact \
  oxlint@1.81.0 @oxlint/plugins@1.81.0 esbuild@0.28.1
```

For TypeScript 7, install a compatible, pinned `@effect/tsgo` and complete its
[official setup](https://github.com/Effect-TS/tsgo#installation). Run its compiler diagnostics in CI alongside lint
checks. Use the application's pinned Effect version when running the examples.

### 3. Build the plugin

```sh
npx --no-install esbuild tools/lint-bomb/src/index.ts \
  --bundle --platform=node --format=esm --target=node22 \
  --packages=external --legal-comments=inline \
  --outfile=tools/lint-bomb/dist/index.mjs
```

Add this build before lint in CI, and after dependency installation.

### 4. Configure Oxlint

Merge the plugin into the existing Oxlint or Vite+ configuration:

```json
{
  "ignorePatterns": ["tools/lint-bomb/**"],
  "jsPlugins": [{ "name": "lint-bomb", "specifier": "./tools/lint-bomb/dist/index.mjs" }],
  "rules": {
    "lint-bomb/no-explicit-any": "error"
  }
}
```

This enables one rule. Select the remaining rules from [RULES.md](RULES.md), using each rule's documented severity
and options. Set project-specific paths, public entrypoints and module boundaries before enabling those rules.

For Vite+, place these settings under `lint`, add `tools/lint-bomb/**` to `fmt.ignorePatterns`, and keep the plugin
path relative to your configuration file.

### 5. Verify

```sh
node --experimental-strip-types tools/lint-bomb/test/rules.test.ts
```

Then run the project's lint, typecheck and test commands.

### 6. Tell your agents

Add this to the project's agent instructions (`AGENTS.md`, or `CLAUDE.md` in Claude Code). An agent installing
lint-bomb does this step itself:

```markdown
## Code style

- Write in lint-bomb's style before linting: read `tools/lint-bomb/STYLE.md`, its code companion
  `tools/lint-bomb/examples/style.ts`, and the composed examples in `tools/lint-bomb/examples/`.
  If the project keeps a notes file beside them (such as `tools/lint-bomb/<PROJECT>.md`), it says
  which rules apply here and why.
- Before finishing: run the lint fixes, then the lint check, with zero errors and zero warnings. Fix
  the code; suppress a rule only with a reason on the line, and never to make a check pass.
- When reviewing, check the change against STYLE.md and the examples, not just the linter: the
  linter catches the rules it can, STYLE.md covers the rest.
```

## Edit and update

Edit rules in `tools/lint-bomb/src/` and their colocated tests. Run the copied rule tests and rebuild the plugin after
each change.

Keep local changes in version control. For an upstream update, compare against the recorded revision and merge the
required changes. Preserve local rule settings, messages and project boundaries.

## Develop

Requires Node.js 22.18+ and nub 0.7.5.

```sh
nub install --frozen-lockfile
nub run check     # typecheck, rule tests, consumer tests, demo checks
nub run build
```

`nub run demo` and `nub run demo:policy` run the [booking](examples/booking.ts) and [routing](examples/routing.ts)
examples.

## License

MIT; see [LICENSE](LICENSE). Vendored eslint-stylistic code is noted in `src/vendor/eslint-stylistic/UPSTREAM.md`.
