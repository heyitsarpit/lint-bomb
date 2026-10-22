# lint-bomb

An opt-in Oxlint plugin with 74 rules for TypeScript, Effect, and Flow State.
Enable individual rules with the `lint-bomb/` prefix. No rule group is enabled automatically.

See [the draft style guide](STYLE.md) for the code style informing future rule prescriptions.
The [examples](examples/) share formatting, linting, and tests configured in [vite.config.ts](vite.config.ts).

| File                                          | Purpose                                         | Run                       |
| --------------------------------------------- | ----------------------------------------------- | ------------------------- |
| [style.ts](examples/style.ts)                 | Effect API reference and style choices          | Read alongside `STYLE.md` |
| [booking.ts](examples/booking.ts)             | Atomic reservations and idempotent retries      | `nub run demo`            |
| [routing.ts](examples/routing.ts)             | Validated policies and shared service Layers    | `nub run demo:policy`     |
| [tracking.ts](examples/tracking.ts)           | Bounded backoff, deadlines, and injectable time | `nub run check:demo`      |
| [reporting.ts](examples/reporting.ts)         | Zoned calendar days, DST, and usage totals      | `nub run check:demo`      |
| [announcements.ts](examples/announcements.ts) | One Service, memory/file implementation Layers  | `nub run check:demo`      |

Run `nub run check:demo` for formatting, type checking, linting, and behavior checks.
Run `nub run fmt:demo` to format the examples.
All 74 lint-bomb rules are enabled, with cyclomatic complexity capped at six.
Host runner and architecture boundaries are configured explicitly.
The Flow State-specific rule remains enabled but does not apply to these examples.
The booking store is in-memory. The routing gateway simulates attempts and sends no notifications.
Example dependencies remain development-only.
See the [boundary review](examples/README.md) for requirements, invariants, test IDs, and open findings.
Effectful checks use `@effect/vitest`; pure checks remain plain tests.

### Reading the research

Files under `proposals/` record analysis and decisions, not a shipping-rule specification.

| File                                                 | Covers                                                       |
| ---------------------------------------------------- | ------------------------------------------------------------ |
| [patterns.md](proposals/patterns.md)                 | P01–P29: observed bad patterns, fixes, and dispositions.     |
| [coverage.md](proposals/coverage.md)                 | Maps those patterns to existing, native, or proposed checks. |
| [quality-patterns.md](proposals/quality-patterns.md) | Four Flow State ownership/type/copy reviews.                 |
| [skill-rules.md](proposals/skill-rules.md)           | SR001–SR171: full skill-derived recommendation catalog.      |
| [skill-lint-rules.md](proposals/skill-lint-rules.md) | Lint feasibility and current proposal selections.            |
| [prescriptions.md](proposals/prescriptions.md)       | Rule/proposal audit: evidence, repairs, and limits.          |

## Install from a local tarball

The package is not published to a registry. From this repository, build a tarball:

```sh
nub install --frozen-lockfile
mkdir -p /tmp/lint-bomb-packages
nub pack --pack-destination /tmp/lint-bomb-packages
```

From a consumer project, install the tarball and the tested Oxlint version:

```sh
nub add --save-dev --save-exact oxlint@1.81.0
nub add --save-dev lint-bomb@file:/tmp/lint-bomb-packages/lint-bomb-0.1.0.tgz
```

The package uses `@oxlint/plugins@1.81.0`. Other Oxlint versions have not been verified.

## Select rules and directories

Use Oxlint overrides to choose where each policy applies. This `.oxlintrc.json` enables spacing
throughout the project and strict TypeScript rules only under `src/`:

```json
{
  "jsPlugins": [{ "name": "lint-bomb", "specifier": "lint-bomb" }],
  "rules": {
    "lint-bomb/require-readable-spacing": "error"
  },
  "overrides": [
    {
      "files": ["src/**/*.ts"],
      "rules": {
        "lint-bomb/no-explicit-any": "error",
        "lint-bomb/no-object-type": "error",
        "lint-bomb/no-known-value-widening": "error",
        "lint-bomb/no-runtime-typeof": "error"
      }
    }
  ]
}
```

Reusable rules have no implicit Flow State source roots. Optional `sourceRoot` or `sourceRoots`
filters further restrict selected files. Test and support exclusions remain for policies that target
production code. The Flow State group retains its application-specific scope.

### Effect host boundaries

Enable Effect rules explicitly. Host directory names do not grant automatic exemptions.
For example, add this rule inside the relevant override's `rules` object:

```json
{
  "lint-bomb/no-effect-runner-in-domain": [
    "error",
    {
      "allowedDirectories": ["src/host"],
      "allowedFiles": ["src/main.ts"]
    }
  ]
}
```

`no-effect-runner-in-domain`, `no-unmanaged-effect-scope`, `no-unsafe-fiber-methods`, and
`no-unwrapped-promise-in-effect-core` accept these boundary options. Test/support exemptions remain.
`no-direct-process-env`, `no-shallow-json-domain-cast`, and `no-escape-hatch-assertion` also accept
explicit boundary options.
Existing `allowedPathFragments` options remain explicit substring matches; prefer anchored directory
and file options when available.

### Architectural boundaries

Three rules require application-specific options. Enabling one without complete boundaries reports
a configuration diagnostic:

```json
{
  "lint-bomb/no-inward-module-dependency": [
    "error",
    {
      "sourceRoot": "src/domain",
      "forbiddenRoots": ["src/host"]
    }
  ],
  "lint-bomb/no-package-dist-or-self-import-in-src": [
    "error",
    {
      "packageName": "my-package",
      "sourceRoot": "src"
    }
  ],
  "lint-bomb/no-public-entrypoint-export-drift": [
    "error",
    {
      "sourceRoot": "src",
      "entrypoints": ["index.ts", "react.ts"]
    }
  ]
}
```

Directory and file options resolve against Oxlint's working directory unless absolute.
`entrypoints` are relative to their profile's `sourceRoot`. Directory matching includes descendants
and excludes sibling prefixes. Use `profiles` or `packages` to configure multiple boundaries.
Import-boundary checks resolve relative specifiers, not `tsconfig` path aliases.
The package self-import rule also checks the configured package name and its subpaths.

### Admission, application state and trusted models

Configure these policies explicitly. No directory name implies an admission or model boundary.

```json
{
  "lint-bomb/no-unknown": [
    "error",
    {
      "sourceRoots": ["src"],
      "admissionRoots": ["src/admission"],
      "reportAnyAdmissionPredicates": false
    }
  ],
  "lint-bomb/no-module-level-mutable-state": [
    "error",
    {
      "sourceRoots": ["src"],
      "allowedFiles": ["src/main.ts"]
    }
  ],
  "lint-bomb/prefer-effect-native-tagged-types": [
    "error",
    {
      "modelRoots": ["src/domain"],
      "excludedFiles": ["src/domain/wire.ts"]
    }
  ]
}
```

- `no-unknown` adds a Schema prescription for handwritten predicates or assertions from explicit
  `unknown`/`any` in `admissionRoots` or exact `admissionFiles`. Its existing `sourceRoots` filter
  still applies. Supported transparent `Schema.is` and `Schema.asserts` delegation remain valid, as does trusted-data narrowing.
  Set `reportAnyAdmissionPredicates: false` when `no-explicit-any` already owns those diagnostics.
- `no-module-level-mutable-state` reports supported module `let` writes and native collection
  mutations from application functions. Opt in with `sourceRoots` or exact `applicationFiles`.
  `allowedFiles` and `allowedDirectories` exempt host owners. Without inclusion scope, it is inactive.
  Initialization-only tables and local builders remain valid. Helper-created state, block-scoped
  storage, destructuring writes and opaque escapes are outside this initial detector.
- `prefer-effect-native-tagged-types` covers two-state unions only in `modelRoots` or exact
  `modelFiles`; exact `excludedFiles` removes the extension from those files. Existing global
  three-state behavior remains. Configured trusted types receive no exemption from names such as
  `Projection` or `Wire`; wire ownership must use explicit exclusions.

These checks use source syntax and lexical bindings. They do not prove complete validation,
application isolation, exhaustive behavior or cleanup. They offer no automatic rewrite.

## Policy details

- `no-known-value-widening` accepts finite-key dictionaries, named object contracts, and empty
  dictionary accumulators. Populated open dictionaries still report. Existing `unknown` exemptions
  remain unchanged.
- `require-safety-comment-for-type-assertion` requires text after `SAFETY:`. Comments above exported
  declarations count. Const assertions and existing `unknown` exemptions remain unchanged.
- `require-readable-spacing` allows consecutive single-line bindings, including exports.
  Leading documentation and multiline declarations start separate groups. Existing blank lines stay.
- `no-runtime-typeof` remains strict by default, including existence probes. No existence-probe
  exception is provided.
- Rules use syntax and lexical binding evidence. They do not provide TypeScript checker proofs or
  validate whether a safety comment's claim is true. Existing `FLOW_STATE_*` waiver markers remain.

## Rule catalog

In a source checkout, each link opens the implementation and its option schema.
Tests sit beside each rule. The installed tarball contains the bundle, not these source files.
All names below use the `lint-bomb/` prefix.

### TypeScript

| Rule                                                                                                             | Purpose                                                                                                                                            | Options                                                                                                                                            |
| ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`no-anonymous-default-export`](src/rules/typescript/no-anonymous-default-export.ts)                             | Disallow anonymous default exports in package source modules.                                                                                      | None                                                                                                                                               |
| [`no-array-filter-map`](src/rules/typescript/no-array-filter-map.ts)                                             | Disallow adjacent array filter/map passes in favor of lazy iterator helpers or a single transformation.                                            | None                                                                                                                                               |
| [`no-array-from-then-map`](src/rules/typescript/no-array-from-then-map.ts)                                       | Disallow direct Array.from(iterable).map(callback) chains.                                                                                         | None                                                                                                                                               |
| [`no-bivariant-callback`](src/rules/typescript/no-bivariant-callback.ts)                                         | Disallow callback types made bivariant by indexing a bivarianceHack method out of an object type.                                                  | None                                                                                                                                               |
| [`no-chained-type-assertions`](src/rules/typescript/no-chained-type-assertions.ts)                               | Disallow chained TypeScript as and angle-bracket assertions, including parenthesized chains.                                                       | None                                                                                                                                               |
| [`no-conditional-array-spread`](src/rules/typescript/no-conditional-array-spread.ts)                             | Disallow conditional array spreads that hide direct branch construction.                                                                           | None                                                                                                                                               |
| [`no-conditional-empty-object-spread`](src/rules/typescript/no-conditional-empty-object-spread.ts)               | Disallow object spreads that hide conditional object shapes or optional omission.                                                                  | None                                                                                                                                               |
| [`no-direct-process-env`](src/rules/typescript/no-direct-process-env.ts)                                         | Disallow direct process.env reads outside configured host and composition modules.                                                                 | `sourceRoot`, `sourceRoots`, `allowedPathFragments`, `allowedFiles`, `allowedDirectories`                                                          |
| [`no-escape-hatch-assertion`](src/rules/typescript/no-escape-hatch-assertion.ts)                                 | Disallow as any, as unknown, as never, and broad dictionary assertions that erase type evidence.                                                   | `allowedFiles`, `allowedDirectories`, `allowedPathFragments`                                                                                       |
| [`no-excessive-cognitive-complexity`](src/rules/typescript/no-excessive-cognitive-complexity.ts)                 | Disallow functions with excessive branching and nesting. Default threshold: 15; functions with fewer than 3 branching constructs are ignored.      | `threshold`, `minimumBranches`                                                                                                                     |
| [`no-expect-in-if`](src/rules/typescript/no-expect-in-if.ts)                                                     | Disallow tests whose only assertion is nested inside an if statement.                                                                              | None                                                                                                                                               |
| [`no-explicit-any`](src/rules/typescript/no-explicit-any.ts)                                                     | Disallow explicit any in production TypeScript code.                                                                                               | None                                                                                                                                               |
| [`no-for-each`](src/rules/typescript/no-for-each.ts)                                                             | Disallow forEach calls. Use a for...of loop so control flow, awaiting, and early exits remain visible.                                             | None                                                                                                                                               |
| [`no-generic-utility-module`](src/rules/typescript/no-generic-utility-module.ts)                                 | Discourage generic utility module names in package source. Name helper modules after their domain owner.                                           | `bannedNames`                                                                                                                                      |
| [`no-god-service-shape`](src/rules/typescript/no-god-service-shape.ts)                                           | Warn when a service-like contract has too many members. Prefer cohesive ports over god dependency bags.                                            | `threshold`                                                                                                                                        |
| [`no-inline-import-type-query`](src/rules/typescript/no-inline-import-type-query.ts)                             | Disallow inline import type queries in ordinary source while allowing declaration and generated files.                                             | None                                                                                                                                               |
| [`no-inward-module-dependency`](src/rules/typescript/no-inward-module-dependency.ts)                             | Disallow core modules from importing host, adapter, testing, runtime, or public entrypoint modules.                                                | `sourceRoot`, `forbiddenRoots`, `profiles`                                                                                                         |
| [`no-known-value-widening`](src/rules/typescript/no-known-value-widening.ts)                                     | Disallow syntactically established values from flowing into explicitly broad or anonymous target types that discard useful evidence.               | None                                                                                                                                               |
| [`no-large-production-file`](src/rules/typescript/no-large-production-file.ts)                                   | Warn when a package source file exceeds its review-size threshold. Split by ownership, not by arbitrary chunks.                                    | `threshold`, `productionThreshold`, `testThreshold`                                                                                                |
| [`no-local-definite-assignment`](src/rules/typescript/no-local-definite-assignment.ts)                           | Disallow definite-assignment assertions on local variable declarations.                                                                            | None                                                                                                                                               |
| [`no-module-mocking`](src/rules/typescript/no-module-mocking.ts)                                                 | Disallow Vitest and Jest module mocking; tests must replace dependencies through real interfaces.                                                  | None                                                                                                                                               |
| [`no-nested-conditional-expression`](src/rules/typescript/no-nested-conditional-expression.ts)                   | Disallow conditional expressions nested inside another ternary.                                                                                    | None                                                                                                                                               |
| [`no-nullish-function-contracts`](src/rules/typescript/no-nullish-function-contracts.ts)                         | Disallow optional, nullish, and defaulted function contracts; use Option for expected absence and an explicit result or error channel for failure. | None                                                                                                                                               |
| [`no-object-freeze`](src/rules/typescript/no-object-freeze.ts)                                                   | Review Object.freeze against the owner contract; observable snapshots may require it.                                                              | None                                                                                                                                               |
| [`no-object-type`](src/rules/typescript/no-object-type.ts)                                                       | Disallow the broad TypeScript object type; use a named owner type or an explicit domain contract.                                                  | `sourceRoots`                                                                                                                                      |
| [`no-optional-domain-properties`](src/rules/typescript/no-optional-domain-properties.ts)                         | Disallow optional and explicitly nullish properties in configured domain source roots.                                                             | `sourceRoots`                                                                                                                                      |
| [`no-package-dist-or-self-import-in-src`](src/rules/typescript/no-package-dist-or-self-import-in-src.ts)         | Disallow package self-imports and relative dist imports from package source modules.                                                               | `packageName`, `sourceRoot`, `packages`                                                                                                            |
| [`no-promise-microtask-barrier`](src/rules/typescript/no-promise-microtask-barrier.ts)                           | Disallow bare await Promise.resolve() scheduler barriers in test files.                                                                            | None                                                                                                                                               |
| [`no-public-entrypoint-export-drift`](src/rules/typescript/no-public-entrypoint-export-drift.ts)                 | Disallow star re-exports and public-entrypoint-to-public-entrypoint coupling in package entrypoints.                                               | `sourceRoot`, `entrypoints`, `packages`                                                                                                            |
| [`no-raw-try-catch`](src/rules/typescript/no-raw-try-catch.ts)                                                   | Disallow native try/catch in selected library source, including host-named folders.                                                                | None                                                                                                                                               |
| [`no-readonly`](src/rules/typescript/no-readonly.ts)                                                             | Review readonly syntax and Readonly-prefixed types against the public contract; use Data where it is the appropriate immutable representation.     | None                                                                                                                                               |
| [`no-reduce-accumulator-copy`](src/rules/typescript/no-reduce-accumulator-copy.ts)                               | Disallow copying growing reducer accumulators with Object.assign, Array.from, or array copy methods.                                               | None                                                                                                                                               |
| [`no-redundant-readonly-wrapper`](src/rules/typescript/no-redundant-readonly-wrapper.ts)                         | Disallow Readonly wrappers whose object members are already individually readonly.                                                                 | None                                                                                                                                               |
| [`no-reflect-apply`](src/rules/typescript/no-reflect-apply.ts)                                                   | Disallow Reflect.apply; call typed functions directly or model dynamic dispatch behind an interface.                                               | None                                                                                                                                               |
| [`no-reflect-get`](src/rules/typescript/no-reflect-get.ts)                                                       | Disallow Reflect.get; use typed property access or parse dynamic input into a domain type.                                                         | None                                                                                                                                               |
| [`no-runtime-typeof`](src/rules/typescript/no-runtime-typeof.ts)                                                 | Disallow runtime typeof checks; external values must be decoded into meaningful types at their I/O boundary.                                       | `allowInTypeGuards`                                                                                                                                |
| [`no-shallow-json-domain-cast`](src/rules/typescript/no-shallow-json-domain-cast.ts)                             | Disallow returning or asserting JSON.parse values as domain contracts before complete decoding.                                                    | `allowedFiles`, `allowedDirectories`, `allowedPathFragments`                                                                                       |
| [`no-shape-in-symbol-names`](src/rules/typescript/no-shape-in-symbol-names.ts)                                   | Disallow the case-insensitive substring "shape" in JavaScript, TypeScript, private, and JSX symbol names.                                          | None                                                                                                                                               |
| [`no-staged-object-assign`](src/rules/typescript/no-staged-object-assign.ts)                                     | Disallow repeated Object.assign mutation of a local object assembled by Object.assign.                                                             | None                                                                                                                                               |
| [`no-swallowed-cleanup-error`](src/rules/typescript/no-swallowed-cleanup-error.ts)                               | Disallow narrowly matched cleanup rejections swallowed with catch(() => undefined) in tests.                                                       | None                                                                                                                                               |
| [`no-ternary-iife`](src/rules/typescript/no-ternary-iife.ts)                                                     | Disallow immediately invoked functions in ternary branches.                                                                                        | None                                                                                                                                               |
| [`no-unknown`](src/rules/typescript/no-unknown.ts)                                                               | Restrict explicit unknown; optionally require Schema-owned admission instead of handwritten unknown/any predicates.                                | `sourceRoots`, `allowedSchemaFields`, `allowedProperties`, `allowedParameters`, `admissionRoots`, `admissionFiles`, `reportAnyAdmissionPredicates` |
| [`no-unsafe-dictionary-type`](src/rules/typescript/no-unsafe-dictionary-type.ts)                                 | Disallow object-dictionary contracts whose direct value type is unknown, any, object, {}, or a union/alias containing one of those escape hatches. | None                                                                                                                                               |
| [`no-widen-then-assert`](src/rules/typescript/no-widen-then-assert.ts)                                           | Disallow local const flows that explicitly widen a known value before asserting the widened binding to a narrower type.                            | None                                                                                                                                               |
| [`prefer-inferred-return-types`](src/rules/typescript/prefer-inferred-return-types.ts)                           | Prefer inferred implementation returns; require a local reason for explicit annotations.                                                           | None                                                                                                                                               |
| [`require-readable-spacing`](src/rules/typescript/require-readable-spacing.ts)                                   | Require readable spacing between declarations and logical statement groups.                                                                        | None                                                                                                                                               |
| [`require-safety-comment-for-type-assertion`](src/rules/typescript/require-safety-comment-for-type-assertion.ts) | Require a nearby SAFETY comment for every TypeScript type assertion except const assertions.                                                       | None                                                                                                                                               |
| [`use-consistent-type-definitions`](src/rules/typescript/use-consistent-type-definitions.ts)                     | Prefer one spelling for simple object type definitions. Default preference: `type`; interfaces with heritage and ambient declarations are ignored. | `preference`                                                                                                                                       |
| [`use-export-type`](src/rules/typescript/use-export-type.ts)                                                     | Require top-level `export type` for syntactically identifiable type-only exports. Ambiguous re-exports are ignored.                                | None                                                                                                                                               |
| [`use-import-type`](src/rules/typescript/use-import-type.ts)                                                     | Require top-level `import type` for imports whose bindings are used only in type positions. Ambiguous and unused imports are ignored.              | None                                                                                                                                               |

### Effect

| Rule                                                                                                 | Purpose                                                                                                                                                | Options                                                                             |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| [`no-constant-effect-flatmap`](src/rules/effect/no-constant-effect-flatmap.ts)                       | Disallow constant Effect.flatMap continuations that should use Effect.as.                                                                              | None                                                                                |
| [`no-context-tag`](src/rules/effect/no-context-tag.ts)                                               | Disallow pre-v4 Effect service constructors such as Context.Tag and Effect.Service.                                                                    | None                                                                                |
| [`no-eager-stateful-effect-succeed`](src/rules/effect/no-eager-stateful-effect-succeed.ts)           | Review explicitly unsafe calls and assignments passed to Effect.succeed; syntax cannot establish whether a value is stateful.                          | None                                                                                |
| [`no-effect-promise`](src/rules/effect/no-effect-promise.ts)                                         | Forbid Effect.promise so Promise conversion uses an explicit, justified tryPromise boundary.                                                           | None                                                                                |
| [`no-effect-ref-read-then-write`](src/rules/effect/no-effect-ref-read-then-write.ts)                 | Disallow Effect Ref.get followed by Ref.set on the same Ref inside one function or method body.                                                        | None                                                                                |
| [`no-effect-runner-in-domain`](src/rules/effect/no-effect-runner-in-domain.ts)                       | Disallow Effect runners in composable code while allowing configured runtime and host adapters.                                                        | `allowedFiles`, `allowedDirectories`, `allowedPathFragments`                        |
| [`no-empty-context-make-unsafe`](src/rules/effect/no-empty-context-make-unsafe.ts)                   | Disallow Context.makeUnsafe for an empty Map.                                                                                                          | None                                                                                |
| [`no-expected-failure-as-defect`](src/rules/effect/no-expected-failure-as-defect.ts)                 | Review non-Error values passed to Effect.die or thrown from Effect.sync; syntax cannot classify an expected failure.                                   | None                                                                                |
| [`no-implicit-effect-concurrency`](src/rules/effect/no-implicit-effect-concurrency.ts)               | Require an explicit concurrency option on sequential-default Effect combinators.                                                                       | None                                                                                |
| [`no-manual-effect-error-tag`](src/rules/effect/no-manual-effect-error-tag.ts)                       | Use Effect tagged error handlers instead of manually branching on `_tag` in a catch handler.                                                           | None                                                                                |
| [`no-manual-tag-comparison`](src/rules/effect/no-manual-tag-comparison.ts)                           | Use Effect Match or Predicate helpers instead of manually branching on `_tag` for Effect tagged values.                                                | None                                                                                |
| [`no-module-level-mutable-state`](src/rules/effect/no-module-level-mutable-state.ts)                 | Allocate mutable application state inside its owning Service Layer; report evidenced module writes in configured source.                               | `sourceRoots`, `applicationFiles`, `allowedFiles`, `allowedDirectories`             |
| [`no-numeric-duration`](src/rules/effect/no-numeric-duration.ts)                                     | Disallow bare numeric duration arguments in Effect and Schedule APIs.                                                                                  | None                                                                                |
| [`no-object-iteration-result-cast`](src/rules/effect/no-object-iteration-result-cast.ts)             | Disallow direct casts of Object.entries/values results into domain collections.                                                                        | None                                                                                |
| [`no-public-runtime-infrastructure`](src/rules/effect/no-public-runtime-infrastructure.ts)           | Review exported runtime infrastructure handles in configured public-route files.                                                                       | `allowedFiles`, `allowedPathFragments`, `propertyNames`, `sourceRoots`, `typeNames` |
| [`no-service-shape-parameter-extraction`](src/rules/effect/no-service-shape-parameter-extraction.ts) | Disallow deriving an Effect service contract through Parameters<(typeof Service)["of"]>[0].                                                            | None                                                                                |
| [`no-stateful-effect-construction`](src/rules/effect/no-stateful-effect-construction.ts)             | Review captured assignments and explicitly unsafe API calls made while constructing an Effect-returning function; syntax cannot prove owner semantics. | None                                                                                |
| [`no-throw-in-effect-gen`](src/rules/effect/no-throw-in-effect-gen.ts)                               | Disallow native throw statements inside Effect.gen, Effect.fn, and Effect.fnUntraced workflows.                                                        | None                                                                                |
| [`no-unjustified-effect-try-promise`](src/rules/effect/no-unjustified-effect-try-promise.ts)         | Require an adjacent justification before object-form Effect.tryPromise in selected source.                                                             | None                                                                                |
| [`no-unmanaged-effect-scope`](src/rules/effect/no-unmanaged-effect-scope.ts)                         | Disallow Scope.make outside Effect.acquireRelease in domain code while allowing explicit host/runtime owners.                                          | `allowedFiles`, `allowedDirectories`, `allowedPathFragments`                        |
| [`no-unsafe-fiber-methods`](src/rules/effect/no-unsafe-fiber-methods.ts)                             | Disallow direct calls to Effect Fiber unsafe methods outside explicit runtime boundaries.                                                              | `allowedFiles`, `allowedDirectories`, `allowedPathFragments`                        |
| [`no-unwrapped-promise-in-effect-core`](src/rules/effect/no-unwrapped-promise-in-effect-core.ts)     | Disallow unwrapped Promise construction in Effect core; normalize foreign async work at the adapter boundary.                                          | `allowedFiles`, `allowedDirectories`, `allowedPathFragments`                        |
| [`prefer-effect-native-tagged-types`](src/rules/effect/prefer-effect-native-tagged-types.ts)         | Prescribe Result or Data.TaggedEnum; extend to two-state models in explicitly configured trusted files.                                                | `modelRoots`, `modelFiles`, `excludedFiles`                                         |

### Flow State

| Rule                                                                                     | Purpose                                                                                                          | Options |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------- |
| [`no-parallel-diagnostic-errors`](src/rules/flow-state/no-parallel-diagnostic-errors.ts) | Disallow parallel Flow State error classes and tagged-error constructors outside the canonical Diagnostic owner. | None    |

## Develop

Requires Node.js 22.18 or newer and `nub@0.7.5`.

```sh
nub install --frozen-lockfile
nub run check
```

`nub run check` typechecks implementation and test files, runs rule and source CLI tests, and
installs a tarball in an isolated consumer. The consumer verifies diagnostics, autofix, directory
overrides, required architecture configuration, and packaged license notices.
The check also runs example formatting, lint/type checks, and behavior tests.

GitHub CI runs the same check on Node.js 22.18 and 24. Run `nub run build` to rebuild `dist/index.js`.
