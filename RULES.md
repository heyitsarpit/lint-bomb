# Rules

Rule targets and messages, including implemented admission, module-state and tagged-model changes.
Captured-mutation expansion needs a decision; discarded-Effect detection remains proposed.

## no-anonymous-default-export

**Target**

File: `/project/packages/demo/src/value.ts`.

```ts
export default () => 1;
```

**Message**

Use a named export or a named default declaration so this module's public owner is discoverable.

## no-array-filter-map

**Target**

```ts
[].filter(active).map(email);
```

**Message**

Avoid consecutive array `{{first}}` and `{{second}}` passes. Prefer `.values().{{first}}(...).{{second}}(...).toArray()` where iterator helpers are supported, or a single `flatMap`/locally mutating reducer. Preserve callback ordering, indexes, and filtering semantics.

## no-array-from-then-map

**Target**

```ts
const values = Array.from(iterable).map(callback);
```

**Message**

Pass the mapping callback directly to `Array.from(iterable, callback)` instead of chaining `.map(callback)`.

## no-bivariant-callback

**Target**

```ts
type Callback<A, B> = { bivarianceHack(args: A): B }["bivarianceHack"];
```

**Message**

This bivarianceHack disables safe callback parameter checking. Use a normal function type so callback inputs remain contravariant.

## no-chained-type-assertions

**Target**

```ts
const value = input as const as string;
```

**Message**

This assertion chain discards type evidence. Preserve the precise type; for untrusted input, define a Schema and decode it once at admission.

## no-conditional-array-spread

**Target**

```ts
const values = [...(condition ? [] : [enabled])];
```

**Message**

This array hides a conditional array behind a spread. Build the complete branch directly or use explicit insertion.

## no-conditional-empty-object-spread

**Target**

```ts
const value = { ...(condition ? {} : { enabled: true }) };
```

**Message**

This conditional spread hides an object variant or optional omission. Build the complete object in explicit branches.

## no-constant-effect-flatmap

**Target**

```ts
import { Effect } from "effect";
Effect.flatMap(() => Effect.succeed(false));
```

**Message**

This flatMap ignores its input and returns a constant. Use Effect.as(value) to make the intent explicit.

## no-context-tag

**Target**

```ts
import { Context } from "effect";
Context.Tag("Service");
```

**Message**

Use Effect v4 Context.Service&lt;Self, Contract&gt;()("ServiceId") for the capability contract. Provide its implementation through a Layer.

## no-direct-process-env

**Target**

File: `/project/packages/flow-state/src/value.ts`.

```ts
const value = process.env.VALUE;
```

**Message**

Load validated configuration with Config.schema at the configured composition boundary. Pass typed settings as arguments or provide them through a Service Layer; do not read process.env inside domain code.

## no-eager-stateful-effect-succeed

**Target**

```ts
import { Effect } from "effect";
Effect.succeed(queue.offerUnsafe(value));
```

**Message**

This argument is evaluated before Effect.succeed runs. If it changes owner state, use the native Effect operation or defer synchronous work with Effect.sync. Pure values can remain in Effect.succeed.

## no-effect-promise

**Target**

```ts
import { Effect } from "effect";
Effect.promise(() => Promise.resolve(1));
```

**Message**

Effect.promise is forbidden. Make the operation Effect-native; use Effect.tryPromise({ try, catch }) only for unavoidable Promise interop.

## no-effect-ref-read-then-write

**Target**

```ts
import { Effect, Ref } from "effect";

const increment = (state: Ref.Ref<number>) =>
  Effect.gen(function* () {
    const current = yield* Ref.get(state);
    yield* Ref.set(state, current + 1);
  });
```

**Message**

Separate Ref.get and Ref.set can lose concurrent updates. Use Ref.update for a state-only transition or Ref.modify when returning a result.

## no-effect-runner-in-domain

**Target**

File: `/project/packages/flow-state/src/core/orchestrator/orchestrator-system.ts`.

Rule options: `[{"allowedFiles":["/project/packages/flow-state/src/core/orchestrator/orchestrator-system.ts"]}]`.

```ts
import { Effect } from "effect";
Effect.gen(function* () {
  yield* Effect.runPromise(Effect.succeed(1));
});
```

**Messages**

Return this Effect to the caller. Compose service dependencies with Layers and execute only at the configured host boundary.

Yield this Effect instead of starting another runtime inside the workflow. Keep dependencies, interruption, and resource lifetime in the existing execution.

## no-empty-context-make-unsafe

**Target**

```ts
import { Context } from "effect";
Context.makeUnsafe(new Map());
```

**Message**

Use Context.empty() for an empty context. Reserve Context.makeUnsafe for a populated, already-validated context map.

## no-escape-hatch-assertion

**Target**

```ts
const value = input as any;
```

**Message**

This assertion erases type evidence. Preserve the inferred type or generic; decode untrusted data with Schema at its boundary. Isolate any required erasure in a documented adapter.

## no-excessive-cognitive-complexity

**Target**

Rule options: `[{"threshold":2,"minimumBranches":3}]`.

```ts
function configured(value) {
  if (value) return 1;
  if (value) return 2;
  if (value) return 3;
}
```

**Message**

Function {{name}} has cognitive complexity {{complexity}} (threshold {{threshold}}). Simplify decisions or extract boundaries with coherent responsibilities; preserve ordering and failure behavior.

## no-expect-in-if

**Target**

File: `/project/src/example.test.ts`.

```ts
test("works", () => {
  if (value) expect(value).toBe(true);
});
```

**Message**

This test's only assertion is inside an if and may never run. Add an unconditional assertion or expect.assertions/expect.hasAssertions.

## no-expected-failure-as-defect

**Target**

```ts
import { Effect } from "effect";
Effect.die(mailboxAdmissionFailure("closed"));
```

**Message**

Review this defect encoding against the owner contract. Use Effect.fail for expected errors or Effect.failCause when propagating an existing Cause. Reserve Effect.die for invariant defects.

## no-explicit-any

**Target**

File: `/project/src/domain.ts`.

```ts
const value: any = 1;
```

**Message**

This explicit any erases the value contract. Preserve a generic or named protocol; keep unknown at the external admission boundary and decode with Schema. Isolate required erasure in a documented adapter.

## no-for-each

**Target**

```ts
items.forEach((item) => consume(item));
```

**Message**

Use a `for...of` loop instead of `.forEach(...)`. This keeps control flow and async behavior visible.

## no-generic-utility-module

**Target**

File: `/project/packages/demo/src/utils.ts`.

```ts
export const parseValue = () => 1;
```

**Message**

Name this module after the domain concept it owns instead of using a generic utility filename.

## no-god-service-shape

**Target**

File: `/project/packages/demo/src/service.ts`.

```ts
interface LargeService {
  one(): void;
  two(): void;
  three(): void;
  four(): void;
  five(): void;
  six(): void;
  seven(): void;
  eight(): void;
  nine(): void;
  ten(): void;
  eleven(): void;
  twelve(): void;
  thirteen(): void;
  fourteen(): void;
  fifteen(): void;
  sixteen(): void;
  seventeen(): void;
}
```

**Message**

`{{name}}` has {{members}} members. Split this dependency bag into cohesive ports owned by separate capabilities.

## no-implicit-effect-concurrency

**Target**

```ts
import { Effect } from "effect";
Effect.all(items);
```

**Message**

Effect.{{method}} runs sequentially by default. Pass an explicit { concurrency } option: use 1 for serial work or a finite application budget for independent work. This rule checks explicitness, not whether the budget is finite.

## no-inline-import-type-query

**Target**

File: `/project/src/domain.ts`.

```ts
type Snapshot = import("../api/types.js").FlowResourceSnapshot;
```

**Message**

Replace this inline import type query with a named `import type` declaration. Declaration and generated files are exempt.

## no-inward-module-dependency

**Target**

File: `/project/packages/flow-state/src/core/value.ts`.

Rule options: `[{"sourceRoot":"/project/packages/flow-state/src/core","forbiddenRoots":["/project/packages/flow-state/src/cli","/project/packages/flow-state/src/react","/project/packages/flow-state/src/testing","/project/packages/flow-state/src/runtime","/project/packages/flow-state/src/index.ts","/project/packages/flow-state/src/server.ts"]}]`.

```ts
import { run } from "../cli/run.js";
void run;
```

**Messages**

Configure explicit nonempty architecture boundaries for this rule; see its options.

Core code must not import the configured boundary {{root}}. Depend on a narrow contract and move implementation selection to application composition; use Layer wiring when the dependency is an Effect Service.

## no-known-value-widening

**Target**

```ts
const labels: Record<string, string> = { save: "Save" };
```

**Message**

The explicit {{target}} type on {{subject}} discards known type evidence. Keep inference, validate with `satisfies`, or use a named owner contract.

## no-large-production-file

**Target**

File: `/project/packages/demo/src/custom.ts`.

Rule options: `[{"productionThreshold":3}]`.

```ts
const customValue0 = 0;
const customValue1 = 1;
const customValue2 = 2;
const customValue3 = 3;
```

**Message**

This source module is {{lines}} lines long. Review whether its responsibilities remain cohesive; split independent concerns when justified, rather than dividing the file into arbitrary chunks.

## no-local-definite-assignment

**Target**

```ts
let app!: App;
app = createApp();
```

**Message**

This local definite-assignment assertion hides an uninitialized state. Initialize the variable at its declaration or restructure the control flow so TypeScript can prove assignment.

## no-manual-effect-error-tag

**Target**

```ts
import { Effect } from "effect";
Effect.catch((error) => (error._tag === "NotFound" ? recover : fail));
```

**Messages**

Use Effect.catchTag or Effect.catchTags instead of manually discriminating a tagged error in a broad Effect catch handler.

Use Effect.catchReason or Effect.catchReasons instead of manually discriminating a tagged `reason` in a broad Effect catch handler.

## no-manual-tag-comparison

**Target**

```ts
import { Option } from "effect";
Option.some(1)._tag === "Some";
```

**Messages**

For a case test, use the representation’s guard, such as Option.isSome, Result.isSuccess, or enum.$is. For dispatch, use its matcher; use Match or Predicate.isTagged for other admitted tagged values.

Use the representation’s exhaustive matcher: enum.$match, schema.match, Option.match, or Result.match; use Match for other admitted tagged unions. Preserve all existing cases.

## no-module-level-mutable-state

**Target**

Configured Effect application source; module-level application state, whether private or exported.

```ts
import { Effect } from "effect";

type Member = { id: string };

const members = new Map<string, Member>();

export const register = (member: Member) =>
  Effect.sync(() => {
    members.set(member.id, member);
  });
```

**Message**

This module-level state is mutated by application operations. Allocate it inside its owning Service Layer and expose domain operations.

## no-module-mocking

**Target**

File: `/project/src/example.test.ts`.

```ts
import { vi } from "vitest";
vi.mock("./dependency");
```

**Message**

Provide an alternative implementation through the real dependency contract. For Effect capabilities, supply a Layer; exercise the unchanged consumer and real internal owners.

## no-nested-conditional-expression

**Target**

```ts
const value = (enabled ? first : second) ? one : two;
```

**Message**

Do not nest a conditional expression inside another conditional. Use explicit control flow or name the intermediate decision.

## no-nullish-function-contracts

**Target**

```ts
function find(value?: string): string {
  return value ?? "fallback";
}
```

**Message**

Function contract {{name}} leaves absence or defaults implicit. Use required Option&lt;T&gt; for expected absence, explicit variants for distinct operations, Result for pure failure, or Effect’s E channel for execution failure.

## no-numeric-duration

**Target**

```ts
import { Effect } from "effect";
Effect.sleep(100);
```

**Message**

Bare numeric durations hide their unit. Use Duration.seconds/millis or a unit-tagged duration string.

## no-object-freeze

**Target**

```ts
Object.freeze(value);
```

**Message**

Review this Object.freeze call against its ownership guarantee. Remove unnecessary freezing; retain it when an observable snapshot or admission contract requires it.

## no-object-iteration-result-cast

**Target**

```ts
const values = Object.values(definition) as EventToken[];
```

**Message**

This collection assertion recreates element types lost during iteration. Preserve the typed collection or admit external elements with Schema before constructing it.

## no-object-type

**Target**

File: `/project/packages/flow-state-rewrite/src/value.ts`.

```ts
function read(value: object): object {
  return value;
}
```

**Message**

The TypeScript `object` type is forbidden. Use a named owner type or an explicit domain contract.

## no-optional-domain-properties

**Target**

File: `/project/packages/flow-state/src/core/api/value.ts`.

```ts
interface Value {
  value?: string;
}
```

**Message**

Use a required Option&lt;T&gt; for independent absence. If the field belongs only to one state, make it required in that tagged variant. Normalize optional/nullish wire input with Schema.OptionFromOptionalNullOr.

## no-package-dist-or-self-import-in-src

**Target**

File: `/project/packages/flow-state/src/core/domain.ts`.

Rule options: `[{"packageName":"flow-state","sourceRoot":"/project/packages/flow-state/src"}]`.

```ts
import * as flow from "flow-state";
```

**Messages**

Configure explicit nonempty architecture boundaries for this rule; see its options.

Package source must not import its own public package name. Import the owning source module directly.

Package source must not import built dist output. Import the owning source module directly.

## no-parallel-diagnostic-errors

**Target**

File: `/project/packages/flow-state-rewrite/src/feature.ts`.

```ts
import { Data, Schema } from "effect";
class A extends Data.TaggedError("A") {}
class B extends Schema.TaggedError<B>()("B", {}) {}
```

**Message**

Do not define another Flow State error type. Use Diagnostic; add a diagnostic code and owned projector when a new failure needs representation.

## no-promise-microtask-barrier

**Target**

File: `/project/src/example.test.ts`.

```ts
async function flush() {
  await Promise.resolve();
}
```

**Message**

A microtask turn does not prove readiness. Await an explicit lifecycle signal, such as Deferred.await; use TestClock to control elapsed time rather than scheduler progress.

## no-public-entrypoint-export-drift

**Target**

File: `/project/packages/flow-state/src/index.ts`.

Rule options: `[{"sourceRoot":"/project/packages/flow-state/src","entrypoints":["index.ts","react-entry.ts","testing.ts","server.ts","inspect.ts"]}]`.

```ts
export * from "./core/api/types.js";
```

**Messages**

Configure explicit nonempty architecture boundaries for this rule; see its options.

Public entrypoints must list exports explicitly so internal additions cannot drift into the public API.

Public entrypoints must not compose through another public entrypoint. Import the owning internal module instead.

## no-public-runtime-infrastructure

**Target**

```ts
import { Queue, Effect } from "effect";
export interface Engine {
  mailbox: Queue.Queue<string>;
  consumer: Effect.Effect<void>;
}
```

**Message**

Review this infrastructure handle exported through a public route. Keep it private to its owner and expose domain commands, observations, drain, or shutdown instead.

## no-raw-try-catch

**Target**

File: `/project/packages/flow-state/src/runtime/host.ts`.

```ts
try {
  work();
} catch (error) {
  report(error);
}
```

**Message**

Use Schema for admission and Result for pure expected failure. For an unavoidable throwing foreign API, use Effect.try with a typed error at the adapter boundary.

## no-readonly

**Target**

```ts
type Value = { readonly value: string };
```

**Message**

Review this readonly declaration against its public contract and owner boundary. Remove redundant annotations; retain readonly when the observable contract requires it.

## no-reduce-accumulator-copy

**Target**

```ts
items.reduce((acc, item) => ({ ...acc, [item.id]: item }), {});
```

**Message**

Do not copy the reducer accumulator on every iteration; growing copies can cause quadratic work. Mutate a fresh, locally owned accumulator and return it, or use an iterator pipeline/flatMap.

## no-redundant-readonly-wrapper

**Target**

```ts
type Value = Readonly<{ readonly value: string }>;
```

**Message**

This Readonly wrapper duplicates readonly members. Choose either Readonly&lt;{ ... }&gt; or readonly properties.

## no-reflect-apply

**Target**

```ts
Reflect.apply(callback, undefined, [value]);
```

**Message**

Replace `Reflect.apply` with a typed function call. Model dynamic dispatch behind a named interface.

## no-reflect-get

**Target**

```ts
Reflect.get(value, key);
```

**Message**

Replace `Reflect.get` with typed property access. Parse dynamic input into a named domain type before reading it.

## no-runtime-typeof

**Target**

```ts
const kind = typeof value;
```

**Message**

This typeof check establishes a representation, not a domain contract. Decode external input once with its Schema, then branch on admitted variants or domain values.

## no-service-shape-parameter-extraction

**Target**

```ts
import { Context } from "effect";
class Service extends Context.Service<Service>()("Service") {}
type Value = Parameters<(typeof Service)["of"]>[0];
```

**Message**

Declare the capability contract directly in Context.Service&lt;Self, Contract&gt;. Do not recover it through Parameters&lt;(typeof Service)["of"]&gt;[0].

## no-shallow-json-domain-cast

**Target**

```ts
const value = JSON.parse(source) as DomainValue;
```

**Message**

This JSON.parse path does not establish an admitted domain value. Define a Schema.fromJsonString codec and reuse Schema.decodeEffect or Schema.decodeResult at the JSON boundary.

## no-shape-in-symbol-names

**Target**

```ts
const shapeValue = 1;
```

**Message**

Rename symbol "{{name}}" for its domain role; "shape" describes structure rather than ownership.

## no-staged-object-assign

**Target**

```ts
function create() {
  const value = Object.assign({ kind: "module" }, inventory);
  return Object.assign(value, { summary });
}
```

**Message**

Do not stage object construction through repeated Object.assign calls. Compute derived values first and return one object literal.

## no-stateful-effect-construction [MODIFY — NEEDS DECISION]

The captured-collection extension is on hold pending a user decision. Existing checks remain in place.

**Target**

Existing detection: captured assignments during Effect construction.

```ts
import { Effect } from "effect";
let revision = 0;
function make(): Effect.Effect<void> {
  revision += 1;
  return Effect.void;
}
```

Extend detection to mutations of captured built-in collections. Here the Layer owns the Map,
but calling register mutates it before the returned Effect executes.

```ts
const layer = Layer.effect(
  MemberRegistry,
  Effect.sync(() => {
    const members = new Map<string, Member>();

    const register = (member: Member) => {
      members.set(member.id, member);

      return Effect.void;
    };

    return MemberRegistry.of({ register });
  }),
);
```

**Messages**

Review this captured mutation or unsafe call during Effect construction. Defer execution-time work inside Effect.sync or Effect.gen; use Effect.suspend for a factory returning another Effect. Local construction builders need no extra wrapper.

This captured collection is mutated while constructing an Effect. Defer execution-time mutation
with Effect.sync or inside Effect.gen. Use Effect.suspend when deferring an Effect-producing
factory. Local construction builders need no extra wrapper.

## no-swallowed-cleanup-error

**Target**

File: `/project/src/example.test.ts`.

```ts
await runtime.dispose().catch(() => undefined);
```

**Message**

This cleanup rejection is converted to success, so the test cannot detect failed cleanup. Await the Promise directly or use assert.rejects for an expected rejection; for Effect cleanup, inspect Effect.exit when the complete Cause matters.

## no-ternary-iife

**Target**

```ts
const value = enabled ? (() => buildValue())() : fallback;
```

**Message**

Move this immediately invoked function out of the conditional expression and use explicit control flow.

## no-throw-in-effect-gen

**Target**

```ts
import { Effect } from "effect";
Effect.gen(function* () {
  throw new Error("boom");
});
```

**Message**

Yield Effect.fail with a tagged error for expected failure, or Effect.die for an invariant defect. Native throw bypasses the typed error channel.

## no-unjustified-effect-try-promise

**Target**

File: `/project/packages/flow-state-rewrite/src/adapter.ts`.

```ts
import { Effect } from "effect";
Effect.tryPromise({ try: work, catch: mapError });
```

**Messages**

Prefer an Effect-native dependency. For unavoidable Promise interop, use Effect.tryPromise({ try, catch }) in the foreign adapter and document why the boundary is needed.

Use Effect.tryPromise({ try, catch }) at the foreign adapter. Translate rejection into a domain error, using Data.TaggedError internally or Schema.TaggedError for an encoded error contract.

## no-unknown

**Target**

```ts
type Box = { value: unknown };
```

**Message**

This `unknown` loses an application contract. Use a named type or generic, decode at the boundary, or document intentional erasure with `FLOW_STATE_ALLOW_UNKNOWN:`.

**Target — configured admission**

The `admissionRoots` / `admissionFiles` options enable this additional diagnostic in `no-unknown`.

```ts
type Profile = { name: string };
const isProfile = (value: unknown): value is Profile => true;
```

**Message**

This configured admission function manually asserts a domain type from unknown input. Define the admission contract with Schema and use its decoder.

## no-unmanaged-effect-scope

**Target**

```ts
import { Scope } from "effect";
function open() {
  const scope = Scope.make();
  return scope;
}
```

**Message**

Own this Scope.make with Effect.acquireRelease and close it with Scope.close during release. Prefer Effect.scoped when no explicit scope handle is needed.

## no-unsafe-dictionary-type

**Target**

```ts
type Values = Record<string, any>;
```

**Message**

This dictionary's {{value}} value type gives callers no concrete value contract. Use an owner/schema-derived value type; parse external payloads before insertion.

## no-unsafe-fiber-methods

**Target**

File: `/project/packages/flow-state/src/core/domain.ts`.

```ts
import { Fiber } from "effect";
declare const fiber: Fiber.Fiber<number, never>;
fiber.pollUnsafe();
```

**Message**

Fiber.{{method}} is a runtime hook. Use Fiber.await or Fiber.join to wait, and Fiber.interrupt to cancel. Keep required nonblocking runtime inspection at the configured host boundary; waiting is not equivalent to polling.

## no-unwrapped-promise-in-effect-core

**Target**

File: `/project/packages/flow-state/src/core/domain.ts`.

```ts
import { Effect } from "effect";
const value = Promise.resolve(1);
```

**Message**

Keep Promise conversion in the foreign adapter: use Effect.tryPromise({ try, catch }) for Promise APIs or Effect.callback for callback APIs. Return Effects through domain code, or move host conversion to its configured boundary.

## no-widen-then-assert

**Target**

```ts
const erased: any = { id: "x" };
const value = erased as { id: string };
```

**Message**

Binding "{{name}}" discards type evidence and later recreates it with an assertion. Keep the precise type from initialization through use; parse boundary input once.

## prefer-effect-native-tagged-types

Implemented extension: cover two-state unions in explicitly configured trusted-model files.
See [the detector contract](proposals/proposed-rules.md#declared-tagged-models-own-trusted-closed-variants-accepted).

**Target**

```ts
type Outcome<Value> = { _tag: "observation"; value: Value } | { _tag: "defect"; error: Error };
```

**Messages**

{{name}} hand-writes success and failure alternatives. Use Result.Result&lt;Success, Failure&gt; for a pure outcome; if this is a wire contract, let Schema own its variants.

`{{name}}` uses a handwritten closed tagged union. Define it with `Data.TaggedEnum` and construct variants with `Data.taggedEnum` to follow the project's model convention.

## prefer-inferred-return-types

**Target**

File: `/project/packages/flow-state/src/example.ts`.

```ts
function read(): string {
  return "value";
}
```

**Message**

Prefer an inferred return type: repeated annotations add maintenance and can hide precise inference. Remove it if the contract is preserved, or add an adjacent // RETURN_TYPE: comment explaining the required contract or inference limitation. Keep meaningful function names; do not inline or add casts just to avoid this warning.

## require-readable-spacing

**Target**

```ts
const a = 1;
/** B docs. */
const b = 2;
```

**Messages**

Unexpected blank line before this statement.

Expected blank line before this statement.

## require-safety-comment-for-type-assertion

**Target**

```ts
const value = input as DomainValue;
```

**Message**

This type assertion has no `SAFETY:` justification. State the checked invariant immediately before the assertion or its containing statement.

## use-consistent-type-definitions

**Target**

```ts
interface Value {
  value: string;
}
```

**Messages**

Prefer a `type` alias for this simple object contract. The project default is `type`.

Prefer an `interface` for this simple object contract. Configure `preference: "type"` if this module intentionally uses type aliases.

## use-export-type

**Target**

```ts
type Value = string;
export { Value };
```

**Message**

This export carries only types. Use top-level `export type { ... }` to make the public boundary explicit.

## use-import-type

**Target**

```ts
import { Value } from "./types.js";
type Result = Value;
```

**Message**

This import is used only as a type. Use top-level `import type { ... }` so the runtime boundary is explicit.
