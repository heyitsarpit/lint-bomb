# Rules

Rule targets and messages, including implemented admission, module-state and tagged-model changes.
Captured native-collection mutation is covered by the construction warning; discarded-Effect detection remains proposed.

Prescriptions follow [the examples](examples/). Reviewed rules through `no-throw-in-effect-gen`
are approved; their documented and shipped messages are aligned. Both construction-timing checks are narrowed
and configured as warnings in the example application. Remaining prescriptions await approval.
Deviation notes distinguish documented messages from shipped diagnostics in `src/rules/`.

## no-anonymous-default-export

### Prescription

Give exported behavior a meaningful name. Use a named export or named default declaration so
consumers can identify the boundary.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

File: `/project/packages/demo/src/value.ts`.

```ts
export default () => 1;
```

**Message**

Give this export a meaningful name. Use a named export or named default declaration so consumers can identify the operation or value.

## no-array-from-then-map

### Prescription

Use Array.from(iterable, callback) when mapping can happen during collection without changing
behavior. Materialize first when mapping depends on the completed array or the original iteration
order of effects.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
const values = Array.from(iterable).map(callback);
```

**Message**

Use Array.from(iterable, callback) to map during collection when behavior is preserved. Retain the separate .map when its callback needs the completed array or when mapping during iteration would change observable effects.

## no-bivariant-callback

### Prescription

Preserve the relationship between the callback input and the values its caller may supply. Declare a
normal function type instead of bypassing parameter checking with an indexed method signature.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
type Callback<A, B> = { bivarianceHack(args: A): B }["bivarianceHack"];
```

**Message**

This bivarianceHack bypasses safe callback parameter checking. Declare a normal function type so the callback's accepted inputs remain consistent with the values its caller supplies.

## no-chained-type-assertions

### Prescription

Preserve type evidence through the transformation instead of erasing and asserting it back. Keep
inference or generic relationships. For external input, derive the admitted type from its Schema and
decode at admission.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
const value = input as const as string;
```

**Message**

This assertion chain replaces type evidence with assertions. Preserve the inferred type or generic relationship; for external input, derive the admitted type from its Schema and decode once at admission.

## no-conditional-array-spread

### Prescription

Make collection selection visible through complete branches or explicit insertion into a fresh local
collection. Keep evaluation order and element order unchanged. This is a readability convention, not
proof that conditional spread is incorrect.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
const values = [...(condition ? [] : [enabled])];
```

**Message**

Make this conditional collection selection explicit. Build the complete branch or insert into a fresh local collection, preserving evaluation order and element order.

## no-conditional-empty-object-spread

### Prescription

Construct a complete value for each alternative. Model meaningful states with their required fields;
use Option for independent domain absence. Preserve omission when an external protocol distinguishes
it from a present field.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
const value = { ...(condition ? {} : { enabled: true }) };
```

**Message**

Build complete object alternatives in explicit branches. For domain data, use Data.TaggedEnum for trusted state variants, Schema-owned variants at admission, or Option for independent absence. Preserve wire omission when the protocol distinguishes it from a present field.

## no-constant-effect-flatmap

### Prescription

Use Effect.as for a constant success replacement and Effect.asVoid to discard success. Keep
Effect.map for pure value-dependent transformations and Effect.flatMap for choosing subsequent
Effects.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
import { Effect } from "effect";
Effect.flatMap(() => Effect.succeed(false));
```

**Message**

This flatMap ignores its input and returns a constant success. Use Effect.as(value) to replace success, or Effect.asVoid when deliberately discarding it. Keep Effect.map for pure value-dependent transformations and Effect.flatMap for choosing subsequent Effects.

## no-context-tag

### Prescription

Declare an injectable capability with Context.Service<Self, Contract> and an explicit operation
contract. Supply implementations through Layers. Keep operation payloads as arguments and pure
transformations as plain functions.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
import { Context } from "effect";
Context.Tag("Service");
```

**Message**

Declare the capability with Effect v4 Context.Service<Self, Contract>()("ServiceId") and provide its implementation through a Layer. Keep operation payloads as arguments and pure transformations as plain functions.

## no-direct-process-env

### Prescription

Read configuration at application composition or Service construction through Config and
ConfigProvider. Reuse Schema constraints with Config.schema. Pass typed settings inward or capture
them in the owning Service Layer.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

File: `/project/packages/flow-state/src/value.ts`.

```ts
const value = process.env.VALUE;
```

**Message**

Load validated configuration through Config and ConfigProvider at application composition or configured Service construction. Reuse Schema constraints with Config.schema, then pass typed settings inward or capture them in the owning Service Layer instead of reading process.env in domain code.

## no-eager-stateful-effect-succeed

### Prescription

Keep execution-time mutation inside the owner's Effect-native operation or Effect.sync.
This warning detects direct assignments and increments to captured or parameter bindings inside
Effect.succeed arguments. It skips local builders, tests, and recognized execution callbacks.
It does not infer mutation from helper calls, collection methods, or unsafe method names.
Callback exemptions cover inline Effect.gen/fn/fnUntraced/fnUntracedEager bodies and
Effect.sync/suspend/map/flatMap/tap/andThen callbacks. Other execution contexts are not resolved.
Consumer configuration controls severity; the example application selects warn.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
import { Effect } from "effect";
const increment = (state: { count: number }) => Effect.succeed(++state.count);
```

**Message**

This Effect.succeed argument writes to captured or parameter state during argument evaluation. For execution-time mutation, use the owner's Effect-native operation or Effect.sync so each execution performs the change. Pure construction can remain in Effect.succeed.

## no-effect-promise

### Prescription

Prefer an Effect-native dependency. Adapt an unavoidable foreign Promise once with object-form
Effect.tryPromise, translating rejection into the adapter contract. Keep subsequent domain
composition Effect-native.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
import { Effect } from "effect";
Effect.promise(() => Promise.resolve(1));
```

**Message**

Effect.promise is forbidden. Make the operation Effect-native; use Effect.tryPromise({ try, catch }) only for unavoidable Promise interop.

## no-effect-ref-read-then-write

### Prescription

When a decision depends on current shared state, read, decide, and publish together through
Ref.modify. Use Ref.update for a pure state-only transition. Keep external effects outside the
transition, as the reservation owner does in [booking.ts](examples/booking.ts).

**Message deviation:** None. The approved prescription and both messages are aligned.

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

This Ref.set follows a separate Ref.get on the same Ref. If the decision depends on that read, publish it atomically with Ref.update for a state-only transition or Ref.modify when returning a result. Keep external effects outside the transition; preserve any intentional separate observations or existing synchronization.

## no-effect-runner-in-domain

### Prescription

Return composable Effects from domain boundaries and yield them inside existing workflows. Supply
dependencies through Layers. Execute the assembled program at its host boundary; own and dispose a
ManagedRuntime when the host needs repeated calls.

**Message deviation:** None. The approved prescription and both messages are aligned.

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

Return this Effect to the caller and compose dependencies through Layers. Execute the assembled program only at its configured host boundary; when the host needs repeated calls, own and dispose its ManagedRuntime there.

Yield this Effect instead of starting another runtime inside the workflow. Preserve dependencies, interruption, and resource lifetime in the existing execution.

## no-empty-context-make-unsafe

### Prescription

Construct an empty Context with Context.empty. Use capability-aware Context construction for
populated contexts; reserve unsafe construction for an adapter with an established map contract.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
import { Context } from "effect";
Context.makeUnsafe(new Map());
```

**Message**

Use Context.empty() for an empty context. For populated contexts, prefer typed Context.make or Context.add; reserve Context.makeUnsafe for a documented adapter whose map contract is already established.

## no-escape-hatch-assertion

### Prescription

Keep precise inferred types, generic relationships, and named protocols. Decode unknown external
data through Schema. Isolate unavoidable erasure in a documented adapter; do not revalidate trusted
values merely to eliminate a cast.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
const value = input as any;
```

**Message**

This assertion erases type evidence. Preserve the inferred type, generic relationship, or named protocol. Decode unknown external data with Schema at admission, and isolate unavoidable erasure in a documented adapter. Do not revalidate trusted values merely to remove a cast.

## no-excessive-cognitive-complexity

### Prescription

Simplify decisions or extract a boundary that owns a coherent concern, invariant, or reusable
transformation. Keep ordering and workflow policy visible at composition. Preserve related state
transitions together; do not extract helpers solely to reduce the metric.

**Message deviation:** None. The approved prescription and both messages are aligned.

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

Function `{{name}}` has cognitive complexity {{complexity}} (threshold {{threshold}}). Simplify decisions or extract a boundary with a coherent responsibility. Keep ordering and workflow policy visible, preserve failure behavior and related state transitions, and do not add helpers solely to reduce the score.

## no-expect-in-if

### Prescription

Make the required test observation unavoidable. Assert the expected outcome before inspecting its
case-specific fields. If conditional observations are intentional, assert their required count or
occurrence.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

File: `/project/src/example.test.ts`.

```ts
test("works", () => {
  if (value) expect(value).toBe(true);
});
```

**Message**

This test's assertions are conditional and may never run. Assert the expected outcome unconditionally before inspecting case-specific fields. For intentional conditional observations, assert their required count or occurrence; an unrelated assertion does not prove the intended observation happened.

## no-explicit-any

### Prescription

Preserve the value contract with a generic, inferred type, or named protocol. Keep unknown at
external admission and decode with Schema. Confine necessary type erasure to a documented adapter.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

File: `/project/src/domain.ts`.

```ts
const value: any = 1;
```

**Message**

This explicit any erases the value contract. Preserve a generic, inferred type, or named protocol. Keep unknown at a genuine external admission boundary and decode with Schema before passing values downstream. Confine unavoidable erasure to a documented adapter.

## no-for-each

### Prescription

Use for...of for imperative iteration or Effect.forEach with an explicit concurrency policy for
Effectful traversal. Native .forEach discards callback results and does not await asynchronous work.
Returning an Effect from its callback does not execute it. The blanket ban is a preventive style
convention; synchronous .forEach is valid, and this detector does not prove asynchronous misuse.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
items.forEach((item) => consume(item));
```

**Message**

Use for...of for imperative iteration or Effect.forEach with an explicit concurrency policy for Effectful traversal. Native .forEach discards callback results and does not await asynchronous work; returning an Effect does not execute it.

## no-generic-utility-module

### Prescription

Name a module after its coherent responsibility. Keep domain knowledge with its domain, even when
many consumers reuse it. Put genuinely generic reused functions in focused shared modules, and reuse
library operations first. Keep small private helpers with their consumer. Do not duplicate functions,
create a Service, or create a file per helper merely to avoid a utility filename.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

File: `/project/packages/demo/src/utils.ts`.

```ts
export const parseValue = () => 1;
```

**Message**

Name this module after its coherent responsibility. Keep domain knowledge with its domain; put genuinely generic, reused functions in focused shared modules. Reuse existing library operations first, and do not duplicate functions or create a file per helper merely to avoid a utility filename.

## no-god-service-shape

### Prescription

Review whether operations serve one cohesive capability. Split independent authority or lifetimes
into explicit Service contracts and compose their Layers. Keep operations together when their shared
invariants require one owner.

**Message deviation:** None. The approved prescription and both messages are aligned.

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

`{{name}}` has {{members}} members. Review whether these operations serve one cohesive capability. Split independent authority or lifetimes into explicit contracts and compose Service Layers where appropriate; keep operations together when shared invariants require one owner. Member count alone does not justify a split.

## no-implicit-effect-concurrency

### Prescription

Choose traversal concurrency explicitly at the composition site. Use 1 for serial execution, a
finite budget for bounded parallel work, or unbounded only as a deliberate application policy. State
ownership must enforce correctness independently of that choice.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
import { Effect } from "effect";
Effect.all(items);
```

**Message**

Effect.{{method}} runs sequentially by default. Choose an explicit concurrency policy at this composition site: 1 for serial execution, a finite budget for bounded parallel work, or "unbounded" when deliberate. This rule checks explicitness; state ownership must enforce correctness independently of concurrency.

## no-inline-import-type-query

### Prescription

Declare reusable type dependencies with named import type declarations. Keep the dependency visible
at module scope. Preserve declaration-file and generated-code exceptions.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

File: `/project/src/domain.ts`.

```ts
type Snapshot = import("../api/types.js").FlowResourceSnapshot;
```

**Message**

Replace this inline import type query with a named `import type` declaration. Declaration and generated files are exempt.

## no-inward-module-dependency

### Prescription

Keep configured dependency direction explicit. Core consumers depend on the required protocol or
capability contract; application composition selects implementations. Use Layer wiring for Effect
Services without inventing Services for pure values.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

File: `/project/packages/flow-state/src/core/value.ts`.

Rule options: `[{"sourceRoot":"/project/packages/flow-state/src/core","forbiddenRoots":["/project/packages/flow-state/src/cli","/project/packages/flow-state/src/react","/project/packages/flow-state/src/testing","/project/packages/flow-state/src/runtime","/project/packages/flow-state/src/index.ts","/project/packages/flow-state/src/server.ts"]}]`.

```ts
import { run } from "../cli/run.js";
void run;
```

**Messages**

Configure explicit nonempty architecture boundaries for this rule; see its options.

Core code must not import the configured boundary `{{root}}`. Depend on the required protocol or capability contract and select implementations at application composition. Use Layer wiring for Effect Services; keep pure transformations as plain functions.

## no-known-value-widening

### Prescription

Preserve inferred fields, literal relationships, and generic information through use. Use satisfies
to check compatibility without replacing inference. Keep an explicit named contract when that
abstraction is intentional; do not replace valid finite-key dictionaries merely because they use
Record.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
const labels: Record<string, string> = { save: "Save" };
```

**Message**

The explicit {{target}} type on {{subject}} discards known type evidence. Preserve inference and generic relationships, or check compatibility with satisfies. Keep deliberate named contracts and valid finite-key dictionaries; review whether a broader dictionary is intentionally open before replacing it.

## no-large-production-file

### Prescription

Review cohesion and the number of concerns a reader must trace. Split independent responsibilities
at meaningful boundaries when justified. Keep one invariant owner intact; line count alone does not
justify more files.

**Message deviation:** None. The approved prescription and both messages are aligned.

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

This source module is {{lines}} lines long. Review whether its responsibilities remain cohesive and extract independent concerns when justified. Keep related invariants and their owner together; line count alone does not justify arbitrary file splits.

## no-local-definite-assignment

### Prescription

Construct the value at declaration or return it from explicit control flow. Let TypeScript establish
assignment before use rather than suppressing the uninitialized state with a definite-assignment
assertion.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
let app!: App;
app = createApp();
```

**Message**

This local definite-assignment assertion hides an uninitialized state. Initialize the variable at its declaration or restructure the control flow so TypeScript can prove assignment.

## no-manual-effect-error-tag

### Prescription

Recover selected expected errors with Effect.catchTag or catchTags; use catchReason or catchReasons
for supported nested reasons. Translate error vocabularies with mapError. Preserve the original
fallback, failure channels, and interruption behavior.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
import { Effect } from "effect";
Effect.catch((error) => (error._tag === "NotFound" ? recover : fail));
```

**Messages**

Use Effect.catchTag or Effect.catchTags for selective tagged-error recovery. Preserve the existing fallback and failure channels; do not drop recovery for other cases. Use Effect.mapError when translating error vocabulary rather than recovering.

Use Effect.catchReason or Effect.catchReasons for selective recovery from supported tagged reasons. Preserve the existing fallback, failure channels, and interruption behavior; replacing selected cases must not discard other handling.

## no-manual-tag-comparison

### Prescription

For case tests, use Option.isSome/isNone, Result.isSuccess/isFailure, or Exit.isSuccess/isFailure.
Use $is from Data.taggedEnum for trusted variants, or .isAnyOf from Schema.TaggedUnion or
Schema.toTaggedUnion for Schema-owned variants. For dispatch, use Option.match, Result.match,
Exit.match, Data.taggedEnum's $match, or the Schema union's .match as appropriate.
Use Predicate.isTagged for other admitted case tests and Match.value with Match.tag or
Match.tagsExhaustive for other admitted tagged unions. These guards do not validate unknown payloads.
Detection covers selected Effect constructors and aliases, not every application-defined variant.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
import { Option } from "effect";
Option.some(1)._tag === "Some";
```

**Messages**

For a case test, use Option.isSome/isNone, Result.isSuccess/isFailure, or Exit.isSuccess/isFailure for those values. For trusted variants use $is from Data.taggedEnum; for Schema-owned variants use .isAnyOf from Schema.TaggedUnion or Schema.toTaggedUnion. Use Predicate.isTagged for other admitted tagged values. These guards do not validate unknown payloads.

Dispatch with Option.match, Result.match, or Exit.match for those values; use $match from Data.taggedEnum for trusted variants or .match from Schema.TaggedUnion/Schema.toTaggedUnion for Schema-owned variants. For other admitted tagged unions, use Match.value with Match.tag or Match.tagsExhaustive. Preserve every existing case and any intentional fallback.

## no-module-level-mutable-state

### Prescription

Allocate mutable application instances inside their owning Service Layer. Expose domain operations
instead of storage handles, and share instances through Layer composition. Keep Service identities,
lazy Layers, static tables, and private synchronous initialization at module scope when appropriate.

**Message deviation:** None. The approved prescription and both messages are aligned.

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

### Prescription

Test the unchanged consumer and real internal owners. Replace a named external capability through
its existing contract; supply an alternative Layer for an Effect Service. Keep test state fresh
unless shared ownership is intentional.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

File: `/project/src/example.test.ts`.

```ts
import { vi } from "vitest";
vi.mock("./dependency");
```

**Message**

Provide an alternative implementation of a named external dependency through its real contract. For Effect Services, supply an alternative Layer; exercise the unchanged consumer and real internal owners. Keep test state fresh unless sharing is intentional, and do not invent interfaces solely to mock internal functions.

## no-nested-conditional-expression

### Prescription

Choose the clearest representation of each decision. Use ordinary if branches or name an
intermediate decision for simple control flow. For trusted tagged variants, use $match from
Data.taggedEnum. For Schema-owned variants, use .match from Schema.TaggedUnion or Schema.toTaggedUnion.
Use Option.match, Result.match, or Exit.match when handling those respective values.
Use Match.value or Match.type with Match.when when structural patterns or predicate cases read more
clearly. Finish with Match.exhaustive for complete case handling, or Match.orElse for an intentional
fallback. Preserve branch laziness and evaluation order; do not invent a model just to remove a
ternary.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
const value = (enabled ? first : second) ? one : two;
```

**Message**

Replace nested conditional expressions with clear decisions. Use if branches or name an intermediate decision for simple control flow. For trusted tagged variants, use $match from Data.taggedEnum; for Schema-owned variants, use .match from Schema.TaggedUnion or Schema.toTaggedUnion. Use Option.match, Result.match, or Exit.match for those values. Use Match.value/Match.type with Match.when when structural or predicate cases read more clearly. Preserve branch laziness, evaluation order, and intentional fallbacks; require exhaustive handling when the contract covers every case.

## no-nullish-function-contracts

### Prescription

Represent meaningful absence with required Option inputs or outputs. Use Result for pure rejection
and Effect's E channel for execution failure. Intentional default parameters are allowed: a default
can resolve omission before the function body without introducing a domain absence. Explicit
nullish annotations and optional parameters remain checked, including annotations on defaulted
parameters. Do not introduce Option solely to replace a sensible default.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
function find(value?: string): string {
  return value ?? "fallback";
}
```

**Message**

Function contract `{{name}}` includes an optional parameter or explicitly nullish type. Use Option for meaningful absence, Result for pure rejection, or Effect's E channel for execution failure. Intentional default parameters are allowed; explicit nullish annotations remain subject to this rule.

## no-numeric-duration

### Prescription

Make elapsed units explicit with Duration constructors or unit-tagged duration strings. Keep retry
policy in Schedule and read time through Clock. Use TestClock for deterministic elapsed-time tests;
unit spelling alone does not establish timing correctness.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
import { Effect } from "effect";
Effect.sleep(100);
```

**Message**

Bare numeric durations hide their unit. Use Duration.seconds/millis or a unit-tagged duration string.

## no-object-freeze

### Prescription

Keep ordinary internal trusted values plain. At retention and publication boundaries, establish the
required ownership guarantee through controlled access and appropriate copying. Retain runtime
freezing when the contract requires it; shallow freeze alone does not isolate nested mutable values.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
Object.freeze(value);
```

**Message**

Review the ownership guarantee behind this Object.freeze call. Remove unnecessary freezing of internal trusted values; retain freezing required by an observable contract. Capture owned representations of retained mutable input and publish detached values when isolation is required. Shallow freezing alone does not protect nested mutable values.

## no-object-iteration-result-cast

### Prescription

Preserve established collection value types with typed Record or Struct operations instead of
recreating them with a cast. Decode external elements only at their actual admission boundary. An
assertion justified by preserved facts requires a specific safety argument; it does not require
repeated validation.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
const values = Object.values(definition) as EventToken[];
```

**Message**

This collection assertion recreates element types after iteration. Use Record.toEntries or Record.values from effect when their inferred types preserve the required relationships, or preserve those relationships in the collection's declared contract. Decode genuinely external elements with Schema at admission; do not revalidate trusted values merely to remove a cast.

## no-object-type

### Prescription

Describe the facts consumers actually need through a named protocol or preserved generic
relationship. Avoid the broad object keyword in configured application contracts. A type name alone
does not make an equally broad contract useful.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

File: `/project/packages/flow-state-rewrite/src/value.ts`.

```ts
function read(value: object): object {
  return value;
}
```

**Message**

The TypeScript object type does not describe the facts this consumer needs. Declare the required protocol fields or preserve the input/output relationship with a generic. A pure value needs no state owner, and giving an equally broad type a name does not strengthen its contract.

## no-optional-domain-properties

### Prescription

Use a required Option for independent absence. Put state-specific required fields in their tagged
variant. Normalize wire omission, null, and undefined through Schema only when they share one
meaning; preserve distinctions required by the protocol.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

File: `/project/packages/flow-state/src/core/api/value.ts`.

```ts
interface Value {
  value?: string;
}
```

**Message**

Use a required Option for independent absence. Put state-specific required fields in their variant: Data.TaggedEnum for trusted states or Schema.TaggedUnion for admitted states. Normalize wire omission, null, and undefined with Schema.OptionFromOptionalNullOr only when they mean the same thing; preserve distinctions required by the protocol.

## no-package-dist-or-self-import-in-src

### Prescription

Import the owning source module directly from package internals. Keep public entrypoints as consumer
routes and generated output as build output. Configure package boundaries explicitly.

**Message deviation:** None. The approved prescription and both messages are aligned.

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

### Prescription

Within Flow State's configured diagnostic architecture, extend the canonical Diagnostic
representation and its owned projectors. Outside that project contract, use domain Data.TaggedError
values internally and Schema.TaggedError for encoded contracts. Do not impose Diagnostic on generic
consumers.

**Message deviation:** None. Approved within its existing Flow State-only scope; do not impose Diagnostic on generic consumers.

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

### Prescription

Wait for a contract-owned readiness or completion signal, such as Deferred.await. Control elapsed
Effect time with TestClock. Advancing time or yielding a microtask does not independently prove that
a lifecycle transition occurred.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

File: `/project/src/example.test.ts`.

```ts
async function flush() {
  await Promise.resolve();
}
```

**Message**

A microtask turn does not prove readiness or completion. Await a contract-owned lifecycle signal, such as Deferred.await. Use TestClock to control elapsed Effect time; advancing time does not independently prove that a lifecycle transition occurred.

## no-public-entrypoint-export-drift

### Prescription

Declare public exports explicitly and import their internal owners directly. Keep separate public
routes independent so internal additions cannot silently expand another route. Configure the actual
entrypoints explicitly.

**Message deviation:** None. The approved prescription and both messages are aligned.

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

## no-raw-try-catch

### Prescription

Use Schema parsers for admission and Result for pure expected rejection; Result is not an exception
catcher. Adapt synchronous foreign exceptions with object-form Effect.try and foreign Promise
rejections with object-form Effect.tryPromise. Compose existing Effects directly through gen,
flatMap, or other combinators. Use mapError for error translation and catchTag/catchTags for selective
recovery. Preserve required fallbacks and failure channels.

Effect.try establishes Effect<A, E, never> from a synchronous callback and its error mapper.
It does not execute an Effect returned by the callback or lift that inner Effect's channels.
Existing Effects keep their requirements through composition; mapError deliberately changes E
while preserving A and R. Do not run an Effect inside a constructor merely to catch its failure.

**Message deviation:** None. The approved prescription and both messages are aligned.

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

Raw try/catch is forbidden here. Use Schema parsers for admission and Result for pure expected rejection. Adapt synchronous foreign exceptions with Effect.try({ try, catch }) and foreign Promise rejections with Effect.tryPromise({ try, catch }). Compose existing Effects directly; use Effect.mapError for error translation and Effect.catchTag/catchTags for selective recovery. Effect.try does not execute a returned Effect or lift its A/E/R channels into the outer Effect.

## no-readonly

### Prescription

Keep internal trusted records plain unless the contract needs immutability. Preserve required public
readonly guarantees. Protect retained facts through ownership and detached publication where
required; readonly syntax alone does not provide runtime isolation.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
type Value = { readonly value: string };
```

**Message**

Review whether this readonly declaration is required by the observable contract. Keep ordinary internal trusted records plain and retain required public readonly guarantees. Protect retained facts through ownership and detached publication where needed; readonly syntax alone does not provide runtime isolation. Do not introduce Data merely to replace readonly spelling.

## no-reduce-accumulator-copy

### Prescription

Avoid repeatedly copying a growing accumulator. Mutate a fresh local builder before publication, or
use a collection operation with the required output and traversal semantics. Never mutate
caller-owned or already-published state merely to remove copies.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
items.reduce((acc, item) => ({ ...acc, [item.id]: item }), {});
```

**Message**

Repeatedly copying a growing reducer accumulator can cause quadratic work. Mutate a fresh, locally owned builder before publication, or use a collection operation with the required output and traversal semantics. Preserve copying when the initial state is shared or prior versions must remain observable; never mutate caller-owned or published state merely to remove copies.

## no-redundant-readonly-wrapper

### Prescription

Use one readonly representation when the public contract requires it. For ordinary internal records,
remove unnecessary qualification under the same ownership policy as no-readonly. Coordinate
diagnostics so the suggested correction does not trigger a conflicting rule.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
type Value = Readonly<{ readonly value: string }>;
```

**Message**

This Readonly wrapper duplicates readonly members. If the contract requires readonly, keep one spelling; otherwise use a plain internal record. Preserve public guarantees and configure required readonly contracts as exceptions to the broader readonly review policy rather than removing them to silence another diagnostic.

## no-reflect-apply

### Prescription

Call through a typed function contract so argument and result relationships remain visible. Model
unavoidable dynamic dispatch at an explicit adapter. Preserve receiver binding when replacing
Reflect.apply; a direct unbound call may change behavior.

**Message deviation:** None. The approved prescription and both messages are aligned.

**Target**

```ts
Reflect.apply(callback, undefined, [value]);
```

**Message**

Replace Reflect.apply with a call through a typed function contract, preserving argument and result relationships. Preserve receiver binding: a bare callback call is not equivalent when the original receiver matters. Keep unavoidable dynamic invocation in an explicit adapter with a declared dispatch contract.

## no-reflect-get

### Prescription

Use typed property access on an established protocol. Decode unknown input at admission; preserve
generic key/value relationships for trusted dynamic access. Do not revalidate a trusted object
merely because its key is selected dynamically.

**Message deviation:** None. The approved prescription and shipped message are aligned.

**Target**

```ts
Reflect.get(value, key);
```

**Message**

Use typed property access that preserves the key/value relationship. Decode external unknown input with Schema at admission and carry that type downstream. If Reflect.get uses an explicit receiver, preserve its getter semantics when redesigning the access.

## no-runtime-typeof

### Prescription

Keep the runtime typeof ban. Inspect declared and inferred value types, object-property types,
function-return types, control-flow narrowing, and provenance before choosing a replacement.
Remove a check when its fact is already established. If admission did not establish a required fact,
use Schema there and strengthen the protocol passed downstream; consumers reuse that evidence.

For genuine local narrowing, use Predicate.isString/isNumber/hasProperty. For declared variants,
use Data.taggedEnum $is/$match, Schema.TaggedUnion or Schema.toTaggedUnion .isAnyOf/.match,
or Option/Result guards and matchers as appropriate. Do not mechanically replace redundant typeof
checks with redundant predicates.

The detector bans syntax. Type inspection and tracing admission are repair steps for the agent;
the rule does not perform TypeScript type analysis or prove that validation is missing.

**Message deviation:** None. The approved prescription and shipped message are aligned.

**Target**

```ts
const kind = typeof value;
```

**Message**

Runtime typeof is disallowed. Inspect declared/inferred value, property and return types, control-flow narrowing, and provenance first; remove checks whose facts are already established. If facts are missing, establish them with Schema at admission and strengthen the downstream protocol. Use Predicate.isString/isNumber/hasProperty only for genuine local narrowing, or the declared tagged model, Option or Result guards/matchers for their own variants.

## no-service-shape-parameter-extraction

### Prescription

Declare the capability operation contract explicitly in Context.Service<Self, Contract>. Let the
Layer implementation satisfy that contract and infer its construction dependencies. Do not recover
the public contract indirectly from the Service.of constructor machinery.

**Message deviation:** None. The approved prescription and shipped message are aligned.

**Target**

```ts
import { Context } from "effect";
class Service extends Context.Service<Service>()("Service") {}
type Value = Parameters<(typeof Service)["of"]>[0];
```

**Message**

Declare the capability contract directly in Context.Service<Self, Contract> and let its Layer satisfy it. Do not recover the public contract through Parameters<(typeof Service)["of"]>[0]; infer construction dependencies from the implementation.

## no-shallow-json-domain-cast

### Prescription

Declare one Schema.fromJsonString codec for the JSON protocol and derive reusable decoders and
encoders as needed. Use Effect parsers in workflows or Result parsers for synchronous admission.
Reuse schema-aware HTTP or storage adapters when they already own decoding.

**Message deviation:** None. The approved prescription and shipped message are aligned.

**Target**

```ts
const value = JSON.parse(source) as DomainValue;
```

**Message**

This JSON.parse path does not establish an admitted domain value. Define a Schema.fromJsonString codec and reuse Schema.decodeEffect or Schema.decodeResult at the JSON boundary. Reuse a schema-aware adapter when it already owns decoding.

## no-shape-in-symbol-names

### Prescription

Name application symbols for their responsibility or protocol meaning. Treat the configured naming
ban as a project convention; a word alone cannot establish duplicated authority or incorrect data
modeling.

**Message deviation:** None. The approved prescription and shipped message are aligned.

**Target**

```ts
const shapeValue = 1;
```

**Message**

Rename symbol "{{name}}" for its domain role; "shape" describes structure rather than ownership.

## no-staged-object-assign

### Prescription

Compute derived fields before constructing a complete value. Return one object literal when
construction does not require observable intermediate mutation. Preserve property precedence and any
meaningful source-evaluation behavior.

**Message deviation:** None. The approved prescription and shipped message are aligned.

**Target**

```ts
function create() {
  const value = Object.assign({ kind: "module" }, inventory);
  return Object.assign(value, { summary });
}
```

**Message**

Compute derived values first and construct one complete object literal when behavior is equivalent. Preserve property overwrite precedence, source evaluation, getter/setter behavior, and any observable intermediate identity.

## no-stateful-effect-construction

### Prescription

Defer execution-time writes to captured owner state with its Effect-native operation, Effect.sync,
or an executed Effect.gen/Effect.fn generator. Use Effect.suspend for an Effect-producing factory.
Keep fresh local builders plain. Deferred.make and Scope.make already describe lazy allocation;
do not wrap them merely because they are constructors. Allocate mutable initial values inside the
intended execution or Layer lifetime: a fresh Ref does not copy its initial Map.

This is a warning in the example configuration. It recognizes captured assignments/updates and
direct mutations of captured bindings initialized with unshadowed native Map, Set, Array, or array
literals. It excludes fresh same-function builders, reassigned bindings, custom/imported receivers,
and collection aliases. Effect-return inference is syntactic, not TypeScript checking; helper bodies,
arbitrary side effects, and intentional timing contracts require review.

Recognized deferred callbacks include sync/suspend, selected combinators, gen/fn/fnUntraced.
fnUntracedEager does not receive that lazy exemption. Assignments and increments inside succeed
arguments belong to the paired eager-value warning; direct native mutator calls stay in this rule, avoiding duplicates.

**Message deviation:** None. The approved prescription and shipped message are aligned.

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

Detection also covers direct mutations of captured built-in collections. Here the Layer owns the Map,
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

**Message**

Review this captured-state write during Effect construction. For execution-time mutation, use the owner's Effect-native operation, Effect.sync for a synchronous operation, or an executed Effect.gen/Effect.fn generator. Use Effect.suspend for an Effect-producing factory. Keep fresh local builders plain and do not wrap already-lazy constructors such as Deferred.make or Scope.make. Mutable initial values must be allocated in the intended execution or Layer lifetime.

## no-swallowed-cleanup-error

### Prescription

Keep cleanup failures observable in tests. Await successful cleanup directly; assert an expected
rejection explicitly. For Effect cleanup, inspect Effect.exit when defects, interruption, or
combined causes are part of the tested contract.

**Message deviation:** None. The approved prescription and shipped message are aligned.

**Target**

File: `/project/src/example.test.ts`.

```ts
await runtime.dispose().catch(() => undefined);
```

**Message**

This cleanup rejection is converted to success, so the test cannot detect failed cleanup. Await the Promise directly or use assert.rejects for an expected rejection; for Effect cleanup, inspect Effect.exit when the complete Cause matters.

## no-ternary-iife

### Prescription

Express branch-local work through ordinary control flow or a meaningful named boundary. Keep branch
evaluation lazy and preserve its result; avoid an immediately invoked wrapper whose only role is
fitting statements into an expression.

**Message deviation:** None. The approved prescription and shipped message are aligned.

**Target**

```ts
const value = enabled ? (() => buildValue())() : fallback;
```

**Message**

Remove a trivial immediately invoked wrapper; otherwise use explicit branches or a meaningful named function. Preserve lazy branch evaluation and the branch result.

## no-throw-in-effect-gen

### Prescription

Represent expected failure with Effect.fail and a declared domain error. Use Effect.die for an
invariant defect. Native throws become defects outside the typed E channel; they do not inherently
bypass Effect finalizers.

**Message deviation:** None. The approved prescription and shipped message are aligned.

**Target**

```ts
import { Effect } from "effect";
Effect.gen(function* () {
  throw new Error("boom");
});
```

**Message**

Yield Effect.fail with a tagged error for expected failure, or Effect.die for an invariant defect. Native throw bypasses the typed E channel, but does not inherently bypass Effect finalizers. Compose the Effect without starting a nested runtime.

## no-unjustified-effect-try-promise

### Prescription

Prefer Effect-native dependencies. At an unavoidable foreign Promise seam, use Effect.tryPromise({
try, catch }) and document the constraint. Translate rejection into a domain Data.TaggedError, or
Schema.TaggedError when the error has an encoded contract. Preserve the underlying cause.

**Message deviation:** The documented messages give the domain error choices but omit cause
preservation. The shipped invalid-form message requires Diagnostic, leaking a Flow State-specific
contract into a generic adapter rule.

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

### Prescription

Preserve named protocols and generic relationships inside the application. At configured admission
boundaries, derive validation and the admitted type from Schema. Keep unknown only where the
boundary genuinely receives unconstrained data or a documented erasure requires it.

**Message deviation:** Both messages largely align. The general unknown message should make boundary
decoding explicit; a named type or waiver alone cannot establish external input validity. Local
predicates over already-established data remain distinct from admission.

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

### Prescription

Prefer an existing scope or Effect.scoped when no separate scope handle is required. When creating a
child scope explicitly, register Scope.close with Effect.acquireRelease in its owning lifetime.
Acquisition syntax alone does not prove that the finalizer closes the correct scope with the
required Exit.

**Message deviation:** The documented message names scoped and Scope.close. The shipped message
requires immediate acquireRelease ownership without either detail; its syntax check does not verify
the release body.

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

### Prescription

Give dictionary values a concrete named, generic, or Schema-derived contract. Preserve finite-key
relationships where required. Admit external payloads before insertion, then let consumers rely on
those established facts.

**Message deviation:** None. The documented and shipped messages follow this prescription.

**Target**

```ts
type Values = Record<string, any>;
```

**Message**

This dictionary's {{value}} value type gives callers no concrete value contract. Use an owner/schema-derived value type; parse external payloads before insertion.

## no-unsafe-fiber-methods

### Prescription

Use Fiber.join or Fiber.await when the contract requires waiting, and Fiber.interrupt for
cooperative cancellation. Keep necessary immediate nonblocking runtime inspection at its configured
host owner. Waiting is not a behavior-preserving replacement for polling.

**Message deviation:** The documented message names the APIs and preserves polling semantics. The
shipped message only says safe Fiber API or host owner, leaving the actual operation and its
semantic difference unspecified.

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

### Prescription

Keep domain execution Effect-native. At a foreign adapter, use object-form Effect.tryPromise for
Promise APIs or Effect.callback for callback registration. Convert Effects to host Promises only at
the configured host boundary.

**Message deviation:** The documented message aligns. The shipped message recommends Effect.async,
absent from installed Effect 4.0.5. Adapter recognition also uses the old async spelling; aligning
the text later will require aligning that detector behavior.

**Target**

File: `/project/packages/flow-state/src/core/domain.ts`.

```ts
import { Effect } from "effect";
const value = Promise.resolve(1);
```

**Message**

Keep Promise conversion in the foreign adapter: use Effect.tryPromise({ try, catch }) for Promise APIs or Effect.callback for callback APIs. Return Effects through domain code, or move host conversion to its configured boundary.

## no-widen-then-assert

### Prescription

Carry the original inferred type or generic relationship from construction through consumption. Do
not widen to a broad container and then assert the original facts back. Decode genuinely unknown
boundary input once.

**Message deviation:** None. The documented and shipped messages follow this prescription.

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

### Prescription

Use Data.TaggedEnum and Data.taggedEnum for trusted closed domain cases. Use Result for pure
success/failure and Exit when a complete Effect outcome is required. Let Schema own admitted or
encoded variants and derive matching from that same model; do not add a parallel Data enum.

**Message deviation:** The documented Result message acknowledges wire contracts, but both
tagged-union messages prescribe Data without the Schema-owned alternative. The shipped Result
message also omits wire contracts. Trusted-model configuration and projection exceptions remain part
of detector scope.

**Target**

```ts
type Outcome<Value> = { _tag: "observation"; value: Value } | { _tag: "defect"; error: Error };
```

**Messages**

{{name}} hand-writes success and failure alternatives. Use Result.Result&lt;Success, Failure&gt; for a pure outcome; if this is a wire contract, let Schema own its variants.

`{{name}}` uses a handwritten closed tagged union. Define it with `Data.TaggedEnum` and construct variants with `Data.taggedEnum` to follow the project's model convention.

## prefer-inferred-return-types

### Prescription

Preserve precise inferred results, including Effect success, error, and requirement channels. Keep
explicit return contracts when they protect a public boundary or resolve an inference limitation,
with a meaningful RETURN_TYPE reason. Do not inline behavior or add casts merely to avoid the
convention.

**Message deviation:** None. The documented and shipped messages follow this prescription.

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

### Prescription

Separate declarations and logical statement groups with readable whitespace. Keep related short
bindings together and attach comments to their declarations. Treat this as formatting policy without
adding conceptual layers or helper functions.

**Message deviation:** None. Short expected/unexpected blank-line diagnostics are sufficient for
this formatting prescription.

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

### Prescription

Prefer constructions and generic relationships that preserve type evidence. When an assertion is
unavoidable, state the specific established invariant in an adjacent SAFETY comment. A comment
records the argument; it does not validate input or make an unsound assertion safe.

**Message deviation:** Both messages request a checked invariant but omit the preference to
eliminate the assertion and the limit of comment-based evidence. This rule verifies documentation
presence, not the invariant itself.

**Target**

```ts
const value = input as DomainValue;
```

**Message**

This type assertion has no `SAFETY:` justification. State the checked invariant immediately before the assertion or its containing statement.

## use-consistent-type-definitions

### Prescription

Use type aliases for simple object contracts under the default convention. Preserve interfaces where
declaration merging, inheritance, or an existing external contract requires them. Apply configured
preferences without implying that either syntax validates values.

**Message deviation:** None for the simple declarations this rule targets. The broader prescription
retains contract-driven exceptions rather than demanding mechanical conversion.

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

### Prescription

Mark type-only public exports with top-level export type. Keep value exports explicit so the emitted
runtime surface reflects the public contract.

**Message deviation:** None. The documented and shipped messages follow this prescription.

**Target**

```ts
type Value = string;
export { Value };
```

**Message**

This export carries only types. Use top-level `export type { ... }` to make the public boundary explicit.

## use-import-type

### Prescription

Mark type-only dependencies with top-level import type. Keep runtime dependencies visible and
preserve any intentionally required module side effects separately.

**Message deviation:** None. The documented and shipped messages follow this prescription.

**Target**

```ts
import { Value } from "./types.js";
type Result = Value;
```

**Message**

This import is used only as a type. Use top-level `import type { ... }` so the runtime boundary is explicit.
