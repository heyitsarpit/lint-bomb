# Prescription map

Status: design and audit. This file proposes diagnostic wording and repair choices.
It changes no rule implementation, configuration, approval, or proposal status.
The [style guide](../STYLE.md) defines the desired programming model.

Read the [recommended changes](#recommended-changes-to-prescriptions) for the implementation order.
Use [data-modeling prescriptions](#data-modeling-prescriptions) for the API choices.
The [audit coverage](#audit-coverage) is a lookup appendix, not a sequential reading assignment.

## Read the result first

Prescribe a property before naming an API. Choose the smallest repair that establishes it.
An API name alone does not establish admission, ownership, atomicity, or boundedness.

| Evidence | May prescribe | Does not prove |
| --- | --- | --- |
| Resolved syntax | Repair a known local pattern | Semantic equivalence |
| Configured boundary | Follow its declared policy | Similar names identify ingress |
| Supported type engine | Handle a proven value type | The JS plugin exposes a checker |
| Contract review | Choose model and owner | Syntax proves that choice |
| Behavior tests | Establish the tested law | Whole-system correctness |

Each prescription needs: the detected evidence, the violated property, the repair, and its limit.
Do not autofix a semantic choice. Offer a conditional repair when the evidence cannot choose it.
Resolve imports and shadowing before naming an Effect API. Preserve configured boundary exceptions.

## Data-modeling prescriptions

### D1. Give absence one explicit domain meaning

**Recognize:** optional properties, nullish contract unions, or repeated absence normalization.
The first two are syntactic evidence; repeated normalization needs local data flow or review.

**Choose the repair:**

- Independent expected absence: required `Option<T>` in the admitted model.
- Unknown optional/nullable input: `Schema.OptionFromOptionalNullOr(inner)` at its schema owner.
- A foreign lookup without a schema: `Option.fromNullishOr` at the adapter.
- Fields required only for a particular state: a tagged variant with required fields.
- Distinct omission, clearing, and replacement: separate variants; do not merge them into `None`.

**Diagnostic:** “This domain contract leaves absence implicit. Use a required `Option<T>` for
independent absence, or a required field in its state variant.
Normalize wire absence at the adapter.”

Do not turn every optional field into `Option` mechanically. External PATCH contracts may need
`Keep`, `Clear`, and `Set` meanings. Commands returning `void` do not represent optional data.

**Current coverage:** `no-nullish-function-contracts` and `no-optional-domain-properties` catch
declarations, not the correctness of normalization or the relationship between optional fields.
Their messages should distinguish independent absence from state-specific requirements.

### D2. Make valid combinations explicit

**Recognize:** handwritten tagged object unions under the existing recognizer.
Independent flags and fields suggest a state-model review, but do not prove mutual exclusion.

**Choose the repair:** trusted closed alternatives use `Data.TaggedEnum` and `Data.taggedEnum`.
Unknown or serialized alternatives use `Schema.TaggedUnion` or an existing union's
`Schema.toTaggedUnion`. Keep the schema as the authority when it already owns the domain.
Canonical presence/absence uses `Option`; pure recoverable success/failure uses `Result`.

```ts
// Before: callers must infer and preserve relationships between these fields.
type Load = { loading: boolean; value?: string; error?: string };

// After: each case states its required facts.
type Load = Data.TaggedEnum<{
  Pending: {};
  Ready: { value: string };
  Failed: { error: string };
}>;
const Load = Data.taggedEnum<Load>();
```

This example defines the intended three-state contract. A real migration must account for every
previously valid state, including refresh-with-existing-value behavior if the contract permits it.

**Diagnostic:** “This closed model hand-writes its alternatives. Use `Data.TaggedEnum` for
trusted variants, or derive the type and handlers from its admission schema.”

**Current coverage:** `prefer-effect-native-tagged-types` recognizes specific top-level `_tag`
aliases. It does not generally detect flag combinations, custom discriminants, or wire ownership.
Its special-case exclusions require review; an alias name does not establish semantic safety.

### D3. Dispatch through the representation's owner

**Recognize:** `_tag` comparisons on values the existing lexical helper identifies as Effect data.
An arbitrary tag comparison does not establish a complete union or validate its payload.

| Owned value | Total handling | Deliberate partial selection |
| --- | --- | --- |
| `Data.taggedEnum` model | Model's `$match` | Model's `$is` |
| Schema tagged union | Schema's `.match` | Schema's `.isAnyOf` or derived guards |
| `Option` | `Option.match` | `Option.isSome` / `Option.isNone` |
| `Result` | `Result.match` | Result's success/failure guards |
| Other admitted tagged value | Exhaustive `Match` when suitable | A proven typed predicate |

**Diagnostic:** “Handle this admitted value with its owner's matcher. Use `$match` for the
Data enum, `.match` for its schema, or `Option.match` / `Result.match` for canonical outcomes.”

**Current coverage:** `no-manual-tag-comparison` currently prescribes general `Match` or
`Predicate.isTagged`. That misses the style's preference for owner-derived handlers.
Keep selective error recovery with `Effect.catchTag` / `catchTags`; it is a different operation.
Do not replace an existing exhaustive switch solely to claim a correctness improvement.

### D4. Admit the whole value once

**Recognize:** casts after raw JSON parsing, unsupported user-defined boundary predicates, or
configured input boundaries with no approved decoder. These are separate detection scopes.

**Repair:** define the admission schema, derive its type, and reuse a decoder at the boundary.
Use `Schema.decodeUnknownEffect` for an Effect failure channel or `decodeUnknownResult` for pure
admission. For statically encoded input, use the corresponding typed decoder.
Do not duplicate a framework's schema-owned admission.

**Diagnostic:** “This boundary has no established complete admission contract. Decode with the
owner's Schema before passing the value inward; derive the admitted type from that schema.”

Place single-field constraints in `.check` refinements. Put cross-field relationships in
`Schema.makeFilter`, with issues attached to responsible fields. Bind registry-dependent checks
to an explicit stable context. A tag guard, brand, or type assertion does not establish validity.

**Current coverage:** JSON, assertion, unknown, and `typeof` rules catch particular spellings.
They do not establish complete validation. P06/P22 and SL02 discuss boundary recognition;
their current decisions remain in their source catalogs.

### D5. Carry collection guarantees in the value

**Recognize:** an explicitly required nonempty collection or complete finite table contradicted
by its declared representation. A first-element access alone does not prove empty is invalid.

**Repair:** use `Schema.NonEmptyArray` for admitted nonempty collections; use a trusted nonempty
type only after its constructor or guard establishes the guarantee. If empty is meaningful, handle
it with `Option` or an explicit branch. Use finite-key `Schema.Record` for admitted complete tables.
An ordinary finite-key TypeScript record remains appropriate for trusted complete static tables.

**Diagnostic:** “This consumer requires a collection guarantee the input does not establish.
Admit a nonempty collection or complete finite table, or handle the missing case explicitly.”

**Current coverage:** `no-unsafe-dictionary-type` restricts unsafe value contracts.
It does not establish key coverage or non-emptiness. Do not extend it into an unrelated policy.
SR021–SR022 retain these representation obligations; use native unchecked-index checks where useful.

### D6. Derive related representations without losing their laws

**Recognize:** a known schema's `.mapFields`, a second definition apparently duplicating fields,
or raw encoded input passed into a type-side schema. Only the first is a direct API observation.

**Repair:** use `.mapFields(Struct.pick(...))` for a genuinely related field projection.
Rebuild applicable parent-level relationships: `.mapFields` drops parent checks by default.
Use `Schema.toType` for a schema over decoded values, not as a shortcut for wire admission.
Keep separate contracts when their meanings or evolution differ.

**Diagnostic:** “This derived schema changes the original contract. Preserve selected field
schemas and explicitly establish the relationships the derived value still needs.”

**Current coverage:** assertion/widening rules do not prove contract derivation is correct.
SL08 already discusses restricting check-preservation escape hatches; SR013–SR014 own the laws.
Duplicate-looking declarations are review evidence, not proof of duplicate authority.

### D7. Give defaults an admission policy

**Recognize:** schema constructor defaults, decoding defaults, or fallback expressions at a
known boundary. A fallback expression alone does not identify missing-only semantics.

**Repair:** `Schema.withDecodingDefaultKey` when a missing encoded key means a specific value.
Use `Schema.withConstructorDefault` only for construction convenience.
Retain `Option` when absence remains meaningful. Invalid present input must not silently default.

**Diagnostic:** “Choose where this default applies. A constructor default does not admit missing
wire input. Use a decoding default only when omission has that meaning.”

**Current coverage:** nullish-contract rules report defaulted parameters, but cannot infer whether
their domain meaning is valid. P04/P05 and SR017/SR075 cover unsafe fallback decisions.
Do not mechanically replace `||` with `??`, or a parameter default with an `Option`.

### D8. Derive comparison and tests only when their laws fit

**Recognize:** custom equality, repeated field comparison, or generated valid fixtures.
These forms are not defects by themselves; the relevant evidence is the claimed domain law.

**Repair:** `Schema.toEquivalence` when schema-defined structural equality is the intended law.
Retain identity checks for registrations and dedicated algorithms for graphs and aliasing.
Schema-derived valid generators can support property tests when the consuming version provides them.
`Schema.toArbitrary` is absent from inspected Effect 4.0.5.
Do not prescribe that API for this version.

**Diagnostic:** “Prove this comparison or generator preserves the domain's distinctions.
Derive it from the schema only when those derived laws match the contract.”

**Current coverage:** no generic equality or generator prescription is implemented.
SR036–SR038 and the proof proposals require law tests.
Keep invalid, identity, and aliasing fixtures.

## Execution and ownership prescriptions

### E1. Keep decisions pure; defer actual work

Pure functions transform admitted values. Use `Effect.fromResult` when execution consumes a pure
decision with expected failure. Do not wrap pure calculations in `Effect.gen` to satisfy a style.

For synchronous work not expected to throw, defer an eager side effect with `Effect.sync`.
Use `Effect.try` for foreign throwing work and `tryPromise` for foreign rejecting work.
Use a generator for readable multi-step execution.
Use `Effect.suspend` for an Effect-producing factory.
An eagerly captured allocation also needs the correct per-execution or per-Layer lifetime.

**Diagnostic:** “This operation runs during construction. Defer the operation inside execution;
allocate shared application state when its owning Layer builds.”

**Current coverage:** construction rules recognize particular eager work and writes.
SL13's captured-collection extension must distinguish captured-state mutation from local builders.
P15/SR146 propose inspectable plans only when multiple consumers benefit from the decision.

### E2. Own mutable application state through domain operations

State requiring shared application lifetime belongs inside an owning service's `Layer.effect`.
Expose operations, not the underlying mutable map or set. Reuse an existing cohesive service first.
Local construction builders and module-level immutable lookup tables need no new service.

Use `Ref.modify` when a Ref owns a pure atomic read/decide/update transition.
Do not perform external work inside that callback. A database transaction or unique constraint
requires its own storage-level prescription; a Ref cannot substitute for it.

**Diagnostic:** “This mutable application instance has no declared lifetime owner. Allocate it
inside its service Layer and expose domain operations; keep purely local builders local.”

**Current coverage:** exported-infrastructure and Ref rules cover narrower patterns.
SL13's service-owned-state follow-up is a proposal, not an existing general global-state ban.
Stale finalizers, reentrancy, and partial settlement still need owner protocols and behavior proofs.

### E3. Preserve the intended failure lane and lifetime

Expected recoverable failure uses `Result` in pure decisions or Effect's `E` channel in execution.
Use `Data.TaggedError` for internal cases and `Schema.TaggedError` for encoded error contracts.
Use `Effect.try` / object-form `tryPromise` at foreign throwing/rejecting adapters.
Use `catchTag` / `catchTags` for selective recovery.
Preserve `Cause` / `Exit` when full outcomes matter.

Resources confined to one operation use `acquireUseRelease`.
Resources lasting within a scope use `acquireRelease`.
Stream-owned acquisition uses `Stream.scoped`.
Cleanup still needs a reachable owner and an explicit failure policy.
No bracket makes arbitrary external effects atomic or indefinitely blocking acquisition safe.

**Diagnostic:** name the failure or ownership obligation actually observed.
Do not recommend `Effect.fail` for an invariant defect, or treat every catch as invalid recovery.

### E4. Express execution policy without changing its semantics

Use `map` for pure success transformation; `flatMap` for an Effect-producing continuation.
Use `andThen` for following work independent of the earlier success.
Use `tap` to retain that success.
Use finite `forEach` / `all` concurrency for growing admitted work when a bound is required.
Choose fail-fast, accumulated typed validation, or retained individual outcomes deliberately.
`Effect.validate` accumulates typed failures.
It does not turn defects or interruption into validation.

**Diagnostic:** “State this operation's execution policy explicitly. Preserve its success,
failure-collection, ordering, and cancellation contract when replacing the implementation.”

**Current coverage:** `no-implicit-effect-concurrency` requires explicitness, not a finite budget.
P01 owns the bounded-concurrency proposal. Queues, parked producers, payload bytes, and caches
require separate retention budgets; a traversal's concurrency property does not establish them.

## Recommended changes to prescriptions

Start with message and documentation improvements to existing owners, not a new rule per API.

1. Route absence diagnostics between `Option`, state variants, and boundary normalization.
2. Route tagged-model diagnostics between trusted Data values and schema-owned contracts.
3. Prefer owner-derived matchers in tag-handling messages; keep selective recovery separate.
4. State the limited guarantees of construction, concurrency, and ownership detectors.
5. Retain relational checks, defaults, equality, and lifecycle laws as review/proof obligations
   unless a configured or type-aware recognizer has enough evidence.

## Audit coverage

The following inventories map every registered custom rule and existing proposal entry.
Their scope descriptions describe the inspected source, not a new enforcement guarantee.

### Project-specific canonical diagnostics

**`no-parallel-diagnostic-errors`** applies only under Flow State rewrite source paths.
It recognizes imported Data/Schema tagged-error constructors, supported aliases, and classes
directly extending an identifier spelled `Error`. The canonical `Diagnostic` declaration receives
a narrow exception. The `Error` superclass recognizer does not establish that the identifier is
global.

Prescribe the project's canonical `Diagnostic` construction/projector for a new represented failure.
Do not recommend replacing that owner with a new `Data.TaggedError` just to satisfy a generic
recipe.
The current message is appropriate for this configured project policy, not for every Effect project.
The rule does not prove that diagnostic codes, details, and projectors cover the actual failure.

### Registered Effect rules

#### `no-constant-effect-flatmap`

[Detector](../src/rules/effect/no-constant-effect-flatmap.ts)
[Fixtures](../src/rules/effect/no-constant-effect-flatmap.test.ts)

**Detect:** Imported `Effect.flatMap` member calls, in supported data-first/data-last forms, whose
callback ignores its parameters and returns a constant `Effect.succeed(...)`; includes limited pure
conditional branches returning the same constant. It does not match arbitrary values/computed
branches.

**Prescribe:** If continuation does not use the success value and only replaces it, use
`Effect.as(effect, value)` / `.pipe(Effect.as(value))`. Keep `flatMap` when the next Effect depends
on the prior value or when the callback expresses real branching.

**Message / limit:** Adequate; it says use `Effect.as` for a constant continuation. No need for
`gen`.

#### `no-context-tag`

[Detector](../src/rules/effect/no-context-tag.ts)
[Fixtures](../src/rules/effect/no-context-tag.test.ts)

**Detect:** Import-aware references to legacy `Context.Tag`, `Context.GenericTag`, and
`Effect.Service`, including supported aliases, namespace imports, and computed literal members. Does
not flag arbitrary same-named local identifiers.

**Prescribe:** Declare the v4 service with `Context.Service<Shape>("Name")` or class-style
`Context.Service<Self, Shape>()("Name")`, choosing the form that fits the declared contract.

**Message / limit:** Adequate; could say explicitly “service declaration” but not required.

#### `no-eager-stateful-effect-succeed`

[Detector](../src/rules/effect/no-eager-stateful-effect-succeed.ts)
[Fixtures](../src/rules/effect/no-eager-stateful-effect-succeed.test.ts)

**Detect:** `Effect.succeed(arg)` outside tests when `arg` contains assignment/update or recognized
explicitly unsafe calls; follows limited const/function aliases and nested expressions. It
intentionally does not infer that any call such as `update()` is stateful.

**Prescribe:** Keep `succeed` for an already-computed pure value.
Use `Effect.sync` for synchronous work not expected to throw, or `Effect.try` for foreign throws.
Use the owning state operation where available, such as `Ref.update` / `modify`.
Use `Effect.suspend` only when construction/selection of a fresh Effect itself must be deferred.

**Message / limit:** Cautious review wording is adequate; retain “review” rather than claiming every
call is detected.

#### `no-effect-promise`

[Detector](../src/rules/effect/no-effect-promise.ts)
[Fixtures](../src/rules/effect/no-effect-promise.test.ts)

**Detect:** Imported `Effect.promise` through member/named/aliased references; follows stable const
aliases and supported computed/call/apply/bind forms. It does not ban native Promises generally.

**Prescribe:** Prefer the library’s Effect-native operation. At an unavoidable Promise-returning
foreign boundary, use object-form `Effect.tryPromise({ try, catch })`; use `Effect.callback` only
for callback-based APIs.

**Message / limit:** Adequate; the native/foreign distinction is useful.

#### `no-effect-ref-read-then-write`

[Detector](../src/rules/effect/no-effect-ref-read-then-write.ts)
[Fixtures](../src/rules/effect/no-effect-ref-read-then-write.test.ts)

**Detect:** Lexical `Ref.get` then later `Ref.set` for the same tracked Ref identifier in one
function body, including supported import aliases. Any earlier read and later set can trigger: no
control-flow or value-dependency proof. It does not identify aliases to the Ref, non-Ref state, or
`update` calls.

**Prescribe:** If the write derives from the read, express one atomic transition with `Ref.modify`
(returning any needed result) or `Ref.update` when no result is needed. Keep separate read/write
when intentionally independent; verify the owner’s race/identity law separately.

**Message / limit:** **Change recommended:** “Use `modify` or `update`” overstates all lexical
matches. Say “If the write is derived from this read, make it one Ref transition…”

#### `no-effect-runner-in-domain`

[Detector](../src/rules/effect/no-effect-runner-in-domain.ts)
[Fixtures](../src/rules/effect/no-effect-runner-in-domain.test.ts)

**Detect:** Calls to recognized `Effect`, `Runtime`, or `ManagedRuntime` runner methods; follows
supported import aliases, destructuring, stable aliases, bind/call/apply, and ManagedRuntime values
from `.make`. Reports runners inside recognized Effect workflows even at a host boundary
(`nestedRunner`). Otherwise reports outside configured host boundaries.

**Prescribe:** Compose/yield the Effect and run it once at an approved host edge. For repeated host
calls, own one `ManagedRuntime` and dispose it at host shutdown. `NodeRuntime.runMain` is the
process entry pattern when appropriate.

**Message / limit:** **Change recommended:** generic message “Return it to the Runtime host
boundary” is ambiguous; say “Compose/return this Effect and execute it at the configured host edge.”
Nested-runner message is clear.

#### `no-empty-context-make-unsafe`

[Detector](../src/rules/effect/no-empty-context-make-unsafe.ts)
[Fixtures](../src/rules/effect/no-empty-context-make-unsafe.test.ts)

**Detect:** Import-aware `Context.makeUnsafe(new Map())` and `new Map([])` forms, with
aliases/namespaces. Requires the empty `Map` expression; does not follow a variable that happens to
hold an empty Map.

**Prescribe:** Use `Context.empty()` when the desired context has no services.

**Message / limit:** Adequate and exact.

#### `no-expected-failure-as-defect`

[Detector](../src/rules/effect/no-expected-failure-as-defect.ts)
[Fixtures](../src/rules/effect/no-expected-failure-as-defect.test.ts)

**Detect:** `Effect.die(value)` and non-Error-shaped `throw` directly inside a recognized
`Effect.sync` callback. It treats `new Error`/Error-named classes or annotated Error identifiers as
Error-shaped; tests demonstrate those are ignored. It cannot determine whether a value is an
expected domain failure.

**Prescribe:** For a throwing foreign synchronous operation, use `Effect.try({ try, catch })`; for
an expected domain failure, return/fail with an owned tagged error via `Effect.fail`; reserve
`Effect.die` for an invariant defect. Classify even Error subclasses by semantics.

**Message / limit:** **Change recommended:** current signal reads like it can distinguish “expected”
failures and suggests `fail`/`failCause`; it cannot. State that it flags non-Error-shaped throws for
review and offer `Effect.try` for foreign throws plus `Effect.fail` for expected domain failures.

#### `no-implicit-effect-concurrency`

[Detector](../src/rules/effect/no-implicit-effect-concurrency.ts)
[Fixtures](../src/rules/effect/no-implicit-effect-concurrency.test.ts)

**Detect:** Recognized imported Effect collection/fanout calls (`all`, `filterMapEffect`, `forEach`,
`partition`, `replicateEffect`, `validate`) require a literal options object at the expected final
argument with a `concurrency` property. It does not validate that value; tests allow `"unbounded"`
and arbitrary expressions in the property. Effect 4.0.5 itself resolves omitted collection
concurrency to sequential (`1`), so the current rule is a visibility policy, not a correction for an
unsafe library default.

**Prescribe:** Choose a policy explicitly: sequential/dependent work `{ concurrency: 1 }`;
independent caller-sized work a positive finite budget. Distinguish cardinality/retained input from
active concurrency. The current rule only requires visibility; bounded-work enforcement is the
separate P01 proposal.

**Message / limit:** Adequate for current guarantee (“make concurrency explicit”), but **must not
claim finite/bounded work**. P01 proposal/message should name finite budget and configured scope.

#### `no-manual-effect-error-tag`

[Detector](../src/rules/effect/no-manual-effect-error-tag.ts)
[Fixtures](../src/rules/effect/no-manual-effect-error-tag.test.ts)

**Detect:** `_tag` string equality/inequality or switch within broad Effect
`catch`/`catchAll`/`catchIf` handlers, using supported bindings/aliases and nested catch scopes. It
is not a ban on every manual tag check.

**Prescribe:** Use `Effect.catchTag`/`catchTags` for known typed failures; use
`Effect.catchReason`/`catchReasons` for Cause reasons when that is the intended lane. Keep explicit
matching where it encodes a different domain policy.

**Message / limit:** Adequate; the recovery-specific context is important.

#### `no-manual-tag-comparison`

[Detector](../src/rules/effect/no-manual-tag-comparison.ts)
[Fixtures](../src/rules/effect/no-manual-tag-comparison.test.ts)

**Detect:** `_tag` comparisons/switches on values traced from recognized
`Effect.exit`/`option`/`runSyncExit`, `Cause`, `Exit`, legacy `Either`, `Option`, or `Result`
constructors. It excludes catch handlers handled by the prior rule. It is syntax/binding based, not
type-aware; it does not recognize user `Data.TaggedEnum` or Schema unions. The `Either` test fixture
is stale for installed 4.0.5: the root Effect package has no `Either` namespace.

**Prescribe:** Use the owner’s total match (`Option.match`, `Result.match`, `Exit.match`),
`Match.tagsExhaustive` for generic closed Effect tags, or generated `$match` for an owned
`Data.TaggedEnum`. `Predicate.isTagged` is only a narrowing/tag check, not exhaustive handling. For
unknown payloads validate first.

**Message / limit:** **Change recommended:** current “Match.tag/tags or Predicate.isTagged”
conflates narrowing with total handling and omits owner match APIs. Say to use total owner matching;
reserve predicate guidance for narrowing. Remove/update stale `Either` fixture against consuming
version.

#### `no-numeric-duration`

[Detector](../src/rules/effect/no-numeric-duration.ts)
[Fixtures](../src/rules/effect/no-numeric-duration.test.ts)

**Detect:** Numeric literals (including signed literals) at recognized imported Effect and Schedule
duration-taking methods, plus numeric literal duration fields for `Effect.timeoutOrElse` and
`Schedule.upTo`. Does not trace variables/calculations.

**Prescribe:** Wrap a number in `Duration.millis(n)` or `Duration.seconds(n)` only when that unit is
what the value means; a unit-bearing string is also valid where the API accepts it. Preserve
calendar/relative-time semantics where relevant.

**Message / limit:** Adequate. Message should not imply every number means milliseconds; current
unit-explicit alternatives are sound.

#### `no-object-iteration-result-cast`

[Detector](../src/rules/effect/no-object-iteration-result-cast.ts)
[Fixtures](../src/rules/effect/no-object-iteration-result-cast.test.ts)

**Detect:** Direct `as`/angle-bracket casts from global `Object.entries`/`Object.values` to a narrow
collection type; excludes shadowed globals, broad targets, and supported localized safety comments.
It does not report every iteration or determine whether inputs were already typed/admitted.

**Prescribe:** If values are untrusted, validate the complete elements at the true ingress with the
owning Schema/decoder, then construct the collection. If iteration is over already typed owner data,
preserve inferred types and avoid redundant decoding.

**Message / limit:** **Change recommended:** current “admit each element with schema or predicate
before asserting” overgeneralizes; qualify to untrusted/unadmitted input and prefer deriving types
over asserting.

#### `no-public-runtime-infrastructure`

[Detector](../src/rules/effect/no-public-runtime-infrastructure.ts)
[Fixtures](../src/rules/effect/no-public-runtime-infrastructure.test.ts)

**Detect:** Advisory scan of configured public-route declarations. Finds imported Effect `PubSub`,
`Queue`, `Scope`, `Stream` in exported type trees, or Effect type on selected infrastructure-named
properties; descends into common type nodes but does not follow aliases/reexports/indexed types.
`Effect` itself is not categorically forbidden.

**Prescribe:** Keep coordinator handles private when consumers need only domain operations/outcomes.
Keep a stream/queue public when it is intentionally the consumer-owned protocol and the public
lifetime/consumption policy is clear.

**Message / limit:** **Change recommended:** current command/observation/drain/shutdown prescription
is too specific as universal advice; describe domain operations/outcomes and the
intentional-public-protocol exception.

#### `no-service-shape-parameter-extraction`

[Detector](../src/rules/effect/no-service-shape-parameter-extraction.ts)
[Fixtures](../src/rules/effect/no-service-shape-parameter-extraction.test.ts)

**Detect:** Exact `Parameters<(typeof Service)["of"]>[0]`-style extraction for classes extending
imported v4 `Context.Service` or legacy `Effect.Service`; limited computed/string syntax. Does not
flag unrelated `Parameters` or every type extraction.

**Prescribe:** Name the service shape explicitly and pass it into the relevant
`Context.Service<Self, Shape>()("name")` declaration form. Keep operation inputs as method/function
arguments, not hidden constructor extraction.

**Message / limit:** Adequate. Rule concerns service contract declaration, not a general ban on
type-level reflection.

#### `no-stateful-effect-construction`

[Detector](../src/rules/effect/no-stateful-effect-construction.ts)
[Fixtures](../src/rules/effect/no-stateful-effect-construction.test.ts)

**Detect:** Advisory on a function syntactically returning Effect when captured variables are
assigned/updated or recognized unsafe state constructors are used during Effect construction. Tracks
lexical captures and selected `Deferred.make`/`Scope.make`/unsafe calls; exempts recognized lazy
Effect callbacks and `Effect.succeed` (paired rule covers that). It does not detect arbitrary
external side effects.

**Prescribe:** Put state claims/transitions in the executing Effect and use the state owner’s native
operation. `Effect.sync` is for synchronous work not expected to throw.
Use `Effect.try` for foreign throwing work and `Effect.suspend` for deferred Effect construction.
Keep values intentionally initialized at definition time.

**Message / limit:** Cautious review message is adequate; do not mechanically move every
construction expression into `sync`.

#### `no-throw-in-effect-gen`

[Detector](../src/rules/effect/no-throw-in-effect-gen.ts)
[Fixtures](../src/rules/effect/no-throw-in-effect-gen.test.ts)

**Detect:** Any native `throw` lexically inside recognized imported `Effect.gen`/`fn`/`fnUntraced`
callback bodies, including nested callbacks within the workflow. Does not infer that arbitrary
called functions throw.

**Prescribe:** Yield `Effect.fail(taggedError)` for expected failure; yield `Effect.die(defect)` for
an invariant violation. Wrap a foreign synchronous thrower at its boundary with `Effect.try`.

**Message / limit:** Adequate. Optional clarification that typed domain failures should use the
owning tagged error.

#### `no-unjustified-effect-try-promise`

[Detector](../src/rules/effect/no-unjustified-effect-try-promise.ts)
[Fixtures](../src/rules/effect/no-unjustified-effect-try-promise.test.ts)

**Detect:** Checks object-form `Effect.tryPromise` calls for a literal object with callable `try`
and `catch`; a nearby standalone `FLOW_STATE_ALLOW_EFFECT_TRY_PROMISE: reason` comment waives
justification. Does not prove cancellation forwarding or error classification.

**Prescribe:** Prefer an Effect-returning dependency if available. For an unavoidable Promise
boundary, map rejection to the owning typed error and forward the supplied `AbortSignal` when the
foreign API supports it. Keep a localized, reasoned waiver for the actual exception.

**Message / limit:** `unjustified` message is adequate. **Change `invalid` message:** “Map rejection
to Diagnostic” is project-specific; say “map rejection to the owning typed error.” Mention
cancellation as prescription, not a property the rule verifies.

#### `no-unmanaged-effect-scope`

[Detector](../src/rules/effect/no-unmanaged-effect-scope.ts)
[Fixtures](../src/rules/effect/no-unmanaged-effect-scope.test.ts)

**Detect:** `Scope.make` imported alias/namespace/computed calls outside configured host boundaries,
unless syntactically wrapped as the acquisition argument to `Effect.acquireRelease`. It does not
verify that the release closes the right Scope or covers every path.

**Prescribe:** Acquire with `Effect.acquireRelease(Scope.make(), (scope, exit) => Scope.close(scope,
exit))` in the owner’s Effect scope/Layer; verify release semantics and all-exit cleanup at that
owner. Prefer a scoped API if it already provides the required lifetime.

**Message / limit:** Adequate as a syntactic warning; preserve the explicit lifetime proof caveat.

#### `no-unsafe-fiber-methods`

[Detector](../src/rules/effect/no-unsafe-fiber-methods.ts)
[Fixtures](../src/rules/effect/no-unsafe-fiber-methods.test.ts)

**Detect:** `interruptUnsafe`/`pollUnsafe` calls only when the receiver’s shallow TS type resolves
through supported aliases/interfaces/fields to imported `Fiber.Fiber`; host-boundary allowances
apply. Untyped or untracked fiber values can escape.

**Prescribe:** `Fiber.interrupt(fiber)` when interruption must await cleanup; `Fiber.await(fiber)`
to inspect the complete `Exit`; `Fiber.join(fiber)` to propagate success/failure. Effect 4.0.5 has
no safe synchronous poll operation; if nonblocking observation is required, make completion state an
explicit owner protocol.

**Message / limit:** **Change recommended:** generic “Use safe Fiber API” lacks semantics. Give
method-specific choices and state that `poll` has no direct safe async replacement.

#### `no-unwrapped-promise-in-effect-core`

[Detector](../src/rules/effect/no-unwrapped-promise-in-effect-core.ts)
[Fixtures](../src/rules/effect/no-unwrapped-promise-in-effect-core.test.ts)

**Detect:** In files with runtime import from `effect` or subpath, catches global Promise
constructor and recognized static Promise methods, following stable aliases. Exempts occurrences
nested inside recognized `Effect.promise`/`tryPromise`/`callback` adapters and configured host
boundaries. Type-only imports do not activate it.

**Prescribe:** Use Effect-native work when the operation already has an Effect API; use
`Effect.tryPromise` for an unavoidable Promise dependency, `Effect.callback` for a callback
protocol, or move Promise conversion to the host boundary.

**Message / limit:** Adequate; keep advice conditional so callback adapters are not prescribed for
ordinary Promise dependencies.

#### `prefer-effect-native-tagged-types`

[Detector](../src/rules/effect/prefer-effect-native-tagged-types.ts)
[Fixtures](../src/rules/effect/prefer-effect-native-tagged-types.test.ts)

**Detect:** Top-level TS aliases containing locally recognized tagged object unions. Suggests
`Result` for selected two-case success/failure-like tags or `Data.TaggedEnum` for three or more
variants. Skips wrapped aliases, selected semantic names (Cause/Envelope/Evidence/Projection/Wire),
success/failure/defect/interrupt outcomes, and primitive/general unions. It has no
Schema/wire/type-owner knowledge.

**Prescribe:** For an internal closed domain union, use `Result` only for actual two-way
success/failure, or `Data.TaggedEnum` plus `Data.taggedEnum` constructors for three-plus closed
variants. Retain external Schema/wire contracts or a plain TypeScript model when Effect data
provides no consumer benefit.

**Message / limit:** **Change recommended:** current message is categorical. Qualify it to internal
closed domain unions and explicitly preserve schema/wire representations and plain models where
appropriate.


### Registered TypeScript rules

#### `no-explicit-any`

[Detector](../src/rules/typescript/no-explicit-any.ts)
[Fixtures](../src/rules/typescript/no-explicit-any.test.ts)

**Detect:** Every any keyword except test files, testing paths, and typecheck paths. No type or
origin analysis.

**Prescribe:** Preserve a generic relationship. At ingress use unknown, decode once, then pass the
admitted type inward. Localize unavoidable foreign erasure in a named adapter.

**Message / limit:** Strong default. Unknown is a valid raw input, not a universal substitute;
no-unknown may flag it. Tests cover parameters, arrays, aliases, and exclusions.

#### `no-unknown`

[Detector](../src/rules/typescript/no-unknown.ts)
[Fixtures](../src/rules/typescript/no-unknown.test.ts)

**Detect:** Reports explicit unknown except generic/conditional machinery, catch bindings,
type-guard parameters, some Schema decoder contexts, configured fields/parameters, and adjacent
FLOW_STATE_ALLOW_UNKNOWN comment. A direct-decoder exception scans the whole enclosing function body
for any matching imported Schema.decodeUnknown* call that mentions a same-spelled parameter; it does
not prove use, control-flow dominance, or validated return. Schema.Unknown is also checked.

**Prescribe:** Keep external raw input unknown and decode at the actual ingress using
Schema.decodeUnknownEffect, Schema.decodeUnknownResult, or Schema.decodeUnknownSync. Use the decoded
type in domain output/state. Keep intentional heterogeneous storage only at its owner and narrow
reads.

**Message / limit:** Current message that unknown “loses an application contract” is wrong for
boundary input. Prefer target unknown in domain outputs/fields/storage and allow raw input until
use. The direct decoder exception is a heuristic. Tests show fields, returns, Record values, Effect
channels and as unknown can report; generics, catch, and selected Schema contexts pass.

#### `no-shallow-json-domain-cast`

[Detector](../src/rules/typescript/no-shallow-json-domain-cast.ts)
[Fixtures](../src/rules/typescript/no-shallow-json-domain-cast.test.ts)

**Detect:** Outside tests/non-TS/configured boundary files, reports direct JSON.parse calls at
casts, variable initializers, assignments, and returns. No shadowing or alias resolution; no
completeness proof for allowed boundary.

**Prescribe:** Decode the full admitted model with Schema.decodeUnknownEffect/Result/Sync, depending
on the owning boundary. Keep decoded output, not a cast, as the domain value.

**Message / limit:** Good intent. Say what complete admission means; a Schema call on just a
discriminator does not validate payload. An allowed file transfers responsibility only. Even raw
typed unknown JSON.parse reports unless boundary exempt.

#### `no-runtime-typeof`

[Detector](../src/rules/typescript/no-runtime-typeof.ts)
[Fixtures](../src/rules/typescript/no-runtime-typeof.test.ts)

**Detect:** Reports every unary runtime typeof, including classification/existence probes, unless
allowInTypeGuards is true and the expression is inside a function annotated as a type predicate. No
operand-origin analysis.

**Prescribe:** At external ingress decode with Schema; afterward branch on domain tags, Option, or
Result. The requested broad runtime typeof ban stays.

**Message / limit:** Message fits. TypeScript typeof type queries are not unary runtime expressions
and are outside this visitor. Type-guard option is a broad policy exception, not proof predicate
completeness; leave disabled for the broad policy.

#### `no-escape-hatch-assertion`

[Detector](../src/rules/typescript/no-escape-hatch-assertion.ts)
[Fixtures](../src/rules/typescript/no-escape-hatch-assertion.test.ts)

**Detect:** Reports outer assertions to any, never, object, or broad dictionaries; exempts
test/testing/configured boundaries, as const, targets containing unknown, nested assertions owned by
another rule, and an exact allow comment.

**Prescribe:** Keep source evidence, use satisfies for shape checking, or decode untrusted values at
ingress. If one assertion remains, place the actual runtime invariant and proof nearby.

**Message / limit:** Clear but an adapter name alone is not validation. Its unknown target exemption
is not a whole-plugin pass: no-unknown normally reports the token and
require-safety-comment-for-type-assertion requires a comment on outer narrowing assertion.

#### `no-chained-type-assertions`

[Detector](../src/rules/typescript/no-chained-type-assertions.ts)
[Fixtures](../src/rules/typescript/no-chained-type-assertions.test.ts)

**Detect:** Reports outer assertion in a multi-assertion chain with a non-const cast, except if any
assertion target in the chain contains unknown.

**Prescribe:** Keep one inferred/declared truthful type or decode once at ingress. Avoid assertion
ladders; if unavoidable, use one justified assertion.

**Message / limit:** Do not say as unknown as T is globally permitted: this rule and no-escape-hatch
skip some such chains, but no-unknown normally reports inner unknown and safety-comment rule reports
the outer assertion. Both separate waivers can satisfy diagnostics, but comments do not prove
validity. Tests of this rule alone exempt unknown chains.

#### `no-widen-then-assert`

[Detector](../src/rules/typescript/no-widen-then-assert.ts)
[Fixtures](../src/rules/typescript/no-widen-then-assert.test.ts)

**Detect:** Tracks syntactically known values through const annotations/assertions any, object, or
broad dictionaries, then flags a later narrower assertion in the same function boundary. Only
const/local binding flow; skips unknown-bearing annotations and does not use semantic type equality.

**Prescribe:** Preserve the known value type through its binding; use satisfies to check without
widening, or decode raw input at the boundary.

**Message / limit:** Message fits. This is a narrow flow recognizer, not general assertion
verification. Rule tests only invalid any/object examples; unknown may be exempt here but flagged by
no-unknown separately.

#### `no-known-value-widening`

[Detector](../src/rules/typescript/no-known-value-widening.ts)
[Fixtures](../src/rules/typescript/no-known-value-widening.test.ts)

**Detect:** Uses local syntax/alias evidence to flag known literal/object/function/array/const
values flowing to explicit unknown, object, anonymous object, open dictionary, or generic container
annotations, properties, returns, and casts. Skips unknown-containing targets, empty accumulator,
satisfies, unresolved/unknown evidence, and primitive widening.

**Prescribe:** Preserve inference, use satisfies for a compile-time contract check, or use a named
owner contract. Prefer finite-key Record when key domain is actually closed.

**Message / limit:** Strong direction. A public annotation can deliberately hide literal detail or
stabilize API; preserve it when callers rely on it. Tests show finite-key records accepted, broad
dictionary/object targets flagged, primitive literal-to-string widening accepted. Not arbitrary
conditional-type analysis.

#### `no-unsafe-dictionary-type`

[Detector](../src/rules/typescript/no-unsafe-dictionary-type.ts)
[Fixtures](../src/rules/typescript/no-unsafe-dictionary-type.test.ts)

**Detect:** Flags dictionary value types that resolve locally to any, object, empty object, or a
union/alias/intersection containing one. It skips unknown because no-unknown owns that policy.

**Prescribe:** Give each value a concrete owner type; for external values decode before insertion.
Use Schema.Record for a schema-owned dictionary and finite-key Record when complete coverage is
required.

**Message / limit:** Message is actionable. Do not mechanically replace object with
Record<PropertyKey, unknown>; it changes the type and hits no-unknown. Static local alias resolution
only.

#### `no-object-type`

[Detector](../src/rules/typescript/no-object-type.ts)
[Fixtures](../src/rules/typescript/no-object-type.test.ts)

**Detect:** Flags the object keyword in configured roots; without roots, all files. It does not flag
object literals or typeof expressions.

**Prescribe:** Use a named record for known fields, T extends object when the true contract is
generic nonprimitive, or unknown until untrusted input is admitted.

**Message / limit:** “Named owner type” is better than claiming Record is equivalent. object can be
a valid generic constraint; either allow that use or state the policy deliberately. Tests cover
nested keyword and root scope.

#### `no-nullish-function-contracts`

[Detector](../src/rules/typescript/no-nullish-function-contracts.ts)
[Fixtures](../src/rules/typescript/no-nullish-function-contracts.test.ts)

**Detect:** Reports optional/default parameters and any null/undefined recursively in function
inputs/outputs, including aliases, Promise payload, arrays, tuple, conditional types, and Effect
channels. No path scope. Does not scan object properties.

**Prescribe:** Use Option and Option.match for internal expected absence; Result and Result.match
for pure recoverable failure; Effect<A, E, R> for effectful failure. Combine independent concepts as
Effect<Option<A>, E, R>. At ingress use Schema.OptionFromOptionalNullOr only if
missing/null/undefined share one absence meaning.

**Message / limit:** Much broader than “hidden domain absence”: it flags normal optional/default API
parameters and public/wire contracts. Keep those where part of the contract; normalize to required
domain Option at an adapter. Narrow to configured domain signatures or make it a review signal. Do
not replace every Promise/Effect nullish type.

#### `no-optional-domain-properties`

[Detector](../src/rules/typescript/no-optional-domain-properties.ts)
[Fixtures](../src/rules/typescript/no-optional-domain-properties.test.ts)

**Detect:** In configured source roots (all by default), flags optional properties and explicit
null/undefined recursively through local aliases, unions, arrays, tuples. Does not resolve imported
aliases or prove a Schema boundary.

**Prescribe:** Keep normalized domain fields required; represent meaningful absence with Option.
Decode optional/nullish wire forms at Schema boundary; use OptionFromOptionalNullOr only when states
really collapse. Use a decoding default only for omission with defined admission default.

**Message / limit:** Good invariant, but message should distinguish transport DTO from normalized
domain model. Preserve distinct omitted/null/undefined meanings until the boundary decides. Tests
cover configured scope, aliases, tuple, and Option exception.

#### `no-direct-process-env`

[Detector](../src/rules/typescript/no-direct-process-env.ts)
[Fixtures](../src/rules/typescript/no-direct-process-env.test.ts)

**Detect:** Flags global process.env and selected global/process aliases in source, except
configured boundary/support/test files. It resolves a limited chain of variable initializers.

**Prescribe:** Read typed config at composition, e.g. Config/ConfigProvider while building a Layer;
validate required values before serving and retain secrets as Redacted until foreign boundary.

**Message / limit:** Improve message with those exact Effect options. Ordinary settings can have
defaults; required secrets normally should not. This rule proves location only, not secure fallback
policy.

#### `no-bivariant-callback`

[Detector](../src/rules/typescript/no-bivariant-callback.ts)
[Fixtures](../src/rules/typescript/no-bivariant-callback.test.ts)

**Detect:** Recognizes exact indexed bivarianceHack method-signature pattern, but skips every .d.ts.

**Prescribe:** Use a function property type, (input: A) => B, so parameter variance is checked. Keep
compatibility exception only at explicit interop owner.

**Message / limit:** Message correctly names unsafe variance. The .d.ts exemption misses the common
published declaration location; lint authored declarations too, with narrow generated/compatibility
exclusion. Tests verify exact method signature and .d.ts skip.

#### `no-raw-try-catch`

[Detector](../src/rules/typescript/no-raw-try-catch.ts)
[Fixtures](../src/rules/typescript/no-raw-try-catch.test.ts)

**Detect:** Any try with catch outside test/support paths; try/finally without catch passes. Applies
to host and adapter code too.

**Prescribe:** At a foreign synchronous throw boundary use Effect.try; for Promise rejection use
Effect.tryPromise, mapping known failures to tagged errors. For a pure recoverable parse boundary
Result.try is available. Keep nonthrowing calculations plain.

**Message / limit:** Stronger than “library code.” If intended, say catches must be centralized at
adapter boundary and retain complete Cause when Effect owns it. Do not wrap all code in Effect.
Tests confirm host/public modules report.

#### `no-swallowed-cleanup-error`

[Detector](../src/rules/typescript/no-swallowed-cleanup-error.ts)
[Fixtures](../src/rules/typescript/no-swallowed-cleanup-error.test.ts)

**Detect:** Test-only and narrow: directly chained catch returning undefined/void 0/empty block
after close/dispose/release/teardown/unsubscribe-style call. No helper alias, Effect cause, or
type-resolution.

**Prescribe:** In tests assert cleanup failure or let test fail. If cleanup may coexist with primary
failure, retain/report both. Effect owner can use acquireRelease and preserve cleanup Cause/Exit.

**Message / limit:** Useful targeted rule and accurate message. Coverage proposal allows only an
optional production-scope extension of this same Promise pattern; it is not general broad-recovery
detection.

#### `no-promise-microtask-barrier`

[Detector](../src/rules/typescript/no-promise-microtask-barrier.ts)
[Fixtures](../src/rules/typescript/no-promise-microtask-barrier.test.ts)

**Detect:** In test paths only, exact statement await of zero-argument global Promise.resolve().

**Prescribe:** Await a readiness receipt such as Deferred.await or an owner Fiber.join; use
TestClock for elapsed time. Use test scheduler signal when scheduler-turn behavior is the test
subject.

**Message / limit:** Message should name readiness instead of generic “deterministic scheduler.”
Effect.yieldNow is not acknowledgment. P27 Effect sibling is deferred.

#### `no-expect-in-if`

[Detector](../src/rules/typescript/no-expect-in-if.ts)
[Fixtures](../src/rules/typescript/no-expect-in-if.test.ts)

**Detect:** Finds common test/it callbacks and expect calls; reports if recognized assertions are
all inside an if. expect.assertions/hasAssertions count as unconditional. Only knows if branches.

**Prescribe:** Assert the test precondition unconditionally, then assert the conditional result. If
using assertion count require a positive exact count.

**Message / limit:** expect.assertions(0) currently incorrectly suppresses because any call counts.
Add positive count check. Not complete over all harness wrappers or paths.

#### `no-module-mocking`

[Detector](../src/rules/typescript/no-module-mocking.ts)
[Fixtures](../src/rules/typescript/no-module-mocking.test.ts)

**Detect:** In test filenames, reports recognized Vitest/Jest mock/doMock/unstable_mockModule
through imported/global test bindings.

**Prescribe:** Pass fake dependency through an existing constructor/function seam. Use
Context.Service and test Layer only for an application capability or lifecycle-owned dependency.

**Message / limit:** “Service layer” as generic alternative overbuilds pure tests. Keep a documented
module-cache isolation case when module loading itself is under test. Tests separate imported
framework symbols from local lookalikes and production.

#### `no-god-service-shape`

[Detector](../src/rules/typescript/no-god-service-shape.ts)
[Fixtures](../src/rules/typescript/no-god-service-shape.test.ts)

**Detect:** Warns if a locally declared name ending Service/Repository/Dependencies/Deps/Port/Client
has more than 16 syntactically counted members; local aliases/inheritance/intersections partly
counted. No cohesion analysis; imported bases missed and overrides may double-count.

**Prescribe:** Split only capabilities with distinct owners/lifetimes/consumers. Use Context.Service
plus Layer for mutable app state/capabilities needing injection/lifetime; use a plain type for
coherent stateless ports. Extend existing owner first.

**Message / limit:** Review severity is right; member count does not prove a dependency bag. Change
“split this” toward “review cohesion and ownership.”

#### `no-inward-module-dependency`

[Detector](../src/rules/typescript/no-inward-module-dependency.ts)
[Fixtures](../src/rules/typescript/no-inward-module-dependency.test.ts)

**Detect:** With explicit nonempty profiles, reports relative import/export/dynamic import into
forbidden roots. No tsconfig aliases, package imports, or transitive call/I/O analysis.

**Prescribe:** Move host/composition outward and pass a narrow port inward. Service only where
injection, mutable state, or lifetime ownership is real; keep pure functions/types plain.

**Message / limit:** Strong configured boundary. Add native restrictions for aliases/bare paths.
Does not prove indirect absence of I/O. Tests cover relative forms, profiles, Windows paths and
required configuration.

#### `no-package-dist-or-self-import-in-src`

[Detector](../src/rules/typescript/no-package-dist-or-self-import-in-src.ts)
[Fixtures](../src/rules/typescript/no-package-dist-or-self-import-in-src.test.ts)

**Detect:** With explicit package profiles, reports bare self package/subpath specifiers and
relative paths with dist segment from source. Literal module syntax only.

**Prescribe:** Import internal source owner directly. Keep package build and public entrypoint
boundary separate.

**Message / limit:** Accurate and scoped. Use native path-alias checks where aliases are used.
Reports missing config rather than claiming coverage.

#### `no-public-entrypoint-export-drift`

[Detector](../src/rules/typescript/no-public-entrypoint-export-drift.ts)
[Fixtures](../src/rules/typescript/no-public-entrypoint-export-drift.test.ts)

**Detect:** In configured entrypoints, flags every star re-export and import/export/dynamic-import
edge to another configured entrypoint. No type-only/intentional facade distinction.

**Prescribe:** Explicitly export intended internal names; keep public entrypoints independently
curated.

**Message / limit:** Good if independence is intended. Explicit star re-export may be deliberate
facade API; allow configured exception. Tests cover star/cross-entry edges and config.

#### `no-local-definite-assignment`

[Detector](../src/rules/typescript/no-local-definite-assignment.ts)
[Fixtures](../src/rules/typescript/no-local-definite-assignment.test.ts)

**Detect:** Flags local variable definite assignment !; not class properties or non-null expression.

**Prescribe:** Initialize at declaration or structure branches so compiler proves assignment. Use
Option only if absence is actual state; application lifecycle mutable state belongs in its owner.

**Message / limit:** Precise. Do not turn local flow correction into a service. Tests preserve
property ! and ordinary uninitialized let.

#### `no-for-each`

[Detector](../src/rules/typescript/no-for-each.ts)
[Fixtures](../src/rules/typescript/no-for-each.test.ts)

**Detect:** Reports any member called forEach except recognized imported Effect.forEach; receiver
may be array, Set, Map or arbitrary custom object.

**Prescribe:** Use for...of when early exit, ordered awaiting, or visible control flow matters. For
pure transforms use map/filterMap or clear loop. Keep forEach when a synchronous visit is naturally
expressed that way.

**Message / limit:** Current “replace every call” is overbroad and can change callback/map
arguments. Do not replace with Effect iteration for plain collections. Suggestion should target
async/exit hazards or remain advisory.

#### `no-excessive-cognitive-complexity`

[Detector](../src/rules/typescript/no-excessive-cognitive-complexity.ts)
[Fixtures](../src/rules/typescript/no-excessive-cognitive-complexity.test.ts)

**Detect:** Adds branch/nesting score for if/loops/switch/catch/ternary/logical expressions; reports
over 15 with at least 3 branches by default. Not a control-flow graph.

**Prescribe:** Extract only a cohesive decision or phase; for real closed cases use
Data.TaggedEnum/Data.taggedEnum and total match. Do not add pass-through helpers to lower score.

**Message / limit:** Diagnostic gives score, but “split” can fragment one workflow. Keep as review
heuristic and preserve transaction/lifecycle boundary. Tests cover nesting, logical chains,
ternaries, configured threshold.

#### `no-nested-conditional-expression`

[Detector](../src/rules/typescript/no-nested-conditional-expression.ts)
[Fixtures](../src/rules/typescript/no-nested-conditional-expression.test.ts)

**Detect:** Flags any conditional expression beneath another conditional subtree, except across
function boundary; even a call argument inside an outer branch counts.

**Prescribe:** Use direct if/switch for sequential logic or name a meaningful intermediate. Use
Option.match/Result.match/tagged match only when handling those actual types.

**Message / limit:** Clear style signal; don’t add Effect/domain model to simplify a small
expression.

#### `no-ternary-iife`

[Detector](../src/rules/typescript/no-ternary-iife.ts)
[Fixtures](../src/rules/typescript/no-ternary-iife.test.ts)

**Detect:** Flags immediately invoked function/arrow in either ternary branch.

**Prescribe:** Move sequential behavior to named local function or statement-level if/switch; use
total match only for actual sum value.

**Message / limit:** Preserve laziness: do not eagerly evaluate both branch computations. Message is
useful.

#### `no-conditional-array-spread`

[Detector](../src/rules/typescript/no-conditional-array-spread.ts)
[Fixtures](../src/rules/typescript/no-conditional-array-spread.test.ts)

**Detect:** Flags any spread of conditional whose two branches are array literals. No domain
contract evidence needed.

**Prescribe:** Build full branch when it represents a real case; use explicit local push when the
list is owned. Keep concise conditional spread when it is just clear composition.

**Message / limit:** Blanket ban often rejects normal list construction. Make it advisory or
constrain to a declared variant boundary. Schema.NonEmptyArray only if emptiness is invalid.

#### `no-conditional-empty-object-spread`

[Detector](../src/rules/typescript/no-conditional-empty-object-spread.ts)
[Fixtures](../src/rules/typescript/no-conditional-empty-object-spread.test.ts)

**Detect:** Flags object spreads of conditional branches that are object literals or undefined in
recognized combinations. No type/schema proof.

**Prescribe:** For actual variants build full object per branch with required case fields. For
meaningful optional data normalize to Option at boundary. For a local options bag, conditional empty
spread can be fine.

**Message / limit:** “Hides a variant/omission” is inferred from syntax, including harmless {} vs
undefined composition. Scope to domain constructors or advisory prompt.

#### `no-staged-object-assign`

[Detector](../src/rules/typescript/no-staged-object-assign.ts)
[Fixtures](../src/rules/typescript/no-staged-object-assign.test.ts)

**Detect:** Tracks local initialized with global Object.assign or {} and reports second
Object.assign into that binding. Direct assignment clears tracking. Lexical/control-flow state only.

**Prescribe:** Compute derived values first and build one object literal; mutate only one fresh
owned accumulator if that is simpler.

**Message / limit:** Literal preserves many cases but Object.assign getter/setter, overwrite order,
or identity may be observable. Don’t mutate caller-owned base to silence. Tests cover
shadowing/reassignment/repeated construction.

#### `no-array-filter-map`

[Detector](../src/rules/typescript/no-array-filter-map.ts)
[Fixtures](../src/rules/typescript/no-array-filter-map.test.ts)

**Detect:** Reports adjacent array filter/map or map/filter when receiver is recognized as array
literal/binding; tests include typed/readonly arrays, aliases, optional calls, brackets and slice.
Unknown/custom/untracked receivers pass.

**Prescribe:** When one pass is needed and semantics allow, use clear loop or one transform.
Otherwise keep passes. Iterator helpers only where supported and
callback/index/sparse-hole/array-argument semantics match.

**Message / limit:** Existing message says preserve semantics, but iterator/flatMap/reducer
alternatives are not equivalent universally. Sparse holes differ under iteration; callbacks can
observe index and array. Treat as suggestion/performance prompt, not proof. No Effect.

#### `no-array-from-then-map`

[Detector](../src/rules/typescript/no-array-from-then-map.ts)
[Fixtures](../src/rules/typescript/no-array-from-then-map.test.ts)

**Detect:** Reports direct global Array.from(iterable).map(callback) with one Array.from argument.
Shadowed Array or separated materialization is allowed.

**Prescribe:** Use Array.from(iterable, callback) only if callback timing/arguments/thisArg/throw
behavior and iterator effects are equivalent. Otherwise retain phases.

**Message / limit:** Current message is unconditional and unsafe as autofix: map runs after full
iterable consumption; Array.from map callback runs during it. map gets completed array as third arg;
each has different thisArg position. Tests do not cover effects.

#### `no-reduce-accumulator-copy`

[Detector](../src/rules/typescript/no-reduce-accumulator-copy.ts)
[Fixtures](../src/rules/typescript/no-reduce-accumulator-copy.test.ts)

**Detect:** Within recognized reduce/reduceRight callbacks reports object spread, Object.assign,
Array.from, concat/slice/to* copy of accumulator and some const aliases. Array recognition partly
depends on literal initial array.

**Prescribe:** For a fresh, local accumulator mutate and return it, or use a one-pass loop/flatMap.
Preserve copies when initial state is shared or persistent identity is contractual.

**Message / limit:** Repeated growing copy can be quadratic, but mutation is correct only for
fresh/unescaped accumulator. Message should state that condition. Spread-specific cases belong to
native no-accumulating-spread as tests note.

#### `no-anonymous-default-export`

[Detector](../src/rules/typescript/no-anonymous-default-export.ts)
[Fixtures](../src/rules/typescript/no-anonymous-default-export.test.ts)

**Detect:** Reports anonymous default function/class/expression in non-test/support files; named
declarations/expressions and identifier defaults pass.

**Prescribe:** Give default declaration a name or export a named binding.

**Message / limit:** Both change consumer import style differently; no autofix. Message presents
both.

#### `no-generic-utility-module`

[Detector](../src/rules/typescript/no-generic-utility-module.ts)
[Fixtures](../src/rules/typescript/no-generic-utility-module.test.ts)

**Detect:** Reports basename in common/generic/helper(s)/manager(s)/misc/util(s), outside
test/support; configurable bannedNames. No behavior analysis.

**Prescribe:** Name after actual domain owner/responsibility.

**Message / limit:** Some terms (manager/common) may be real concepts. Suggestion only; message
direct.

#### `no-shape-in-symbol-names`

[Detector](../src/rules/typescript/no-shape-in-symbol-names.ts)
[Fixtures](../src/rules/typescript/no-shape-in-symbol-names.test.ts)

**Detect:** Flags case-insensitive substring shape on declared JS/TS/private/JSX names; property
keys/parameters/references do not flag. No path scope or allowlist; destructuring not exhaustive.

**Prescribe:** Prefer name for domain role/capability/value. Keep shape if it is the domain term.

**Message / limit:** Substring ban cannot infer generic vs legitimate use (e.g. ShapeError). Make
advisory/configurable with allowlist or exact names; message overclaims.

#### `no-large-production-file`

[Detector](../src/rules/typescript/no-large-production-file.ts)
[Fixtures](../src/rules/typescript/no-large-production-file.test.ts)

**Detect:** Warns >500 production or >1000 test lines; configurable, ignores declarations and most
support files. Counts lines only.

**Prescribe:** Split only at a real owner/module boundary; otherwise document cohesive reason. Keep
one workflow together.

**Message / limit:** Existing diagnostic asks confirm one owner/document choice, better than
arbitrary splitting. Review threshold only.

#### `no-inline-import-type-query`

[Detector](../src/rules/typescript/no-inline-import-type-query.ts)
[Fixtures](../src/rules/typescript/no-inline-import-type-query.test.ts)

**Detect:** Reports every import("...").Type query in ordinary source; declaration/generated
filename patterns exempt.

**Prescribe:** Add named top-level import type.

**Message / limit:** Good style fix. If import changes module dependency ownership/cycle, fix
boundary instead.

#### `no-readonly`

[Detector](../src/rules/typescript/no-readonly.ts)
[Fixtures](../src/rules/typescript/no-readonly.test.ts)

**Detect:** Suggestion for every readonly type operator/property/index/class/parameter/mapped
modifier and every Readonly-prefixed type name. No public/internal distinction.

**Prescribe:** Remove redundant type-only readonly/freeze decoration on private internal records
when no owner contract needs it. Preserve public read capability/snapshot contract. Use
Data.TaggedEnum only for true tagged variants, not as immutability workaround.

**Message / limit:** Advisory, not a blanket ban: current message explicitly says readonly may be
required for observable type. Improve signal to identify owner contract. Data does not implement
transitions, runtime freeze, or deep ownership.

#### `no-object-freeze`

[Detector](../src/rules/typescript/no-object-freeze.ts)
[Fixtures](../src/rules/typescript/no-object-freeze.test.ts)

**Detect:** Suggestion at global Object.freeze member/call, even method reference; shadowed Object
is exempt. No depth/ownership analysis.

**Prescribe:** Remove internal shallow freeze when redundant. Keep freeze at published
snapshot/admission boundary if mutation isolation is observable; capture the right value once.

**Message / limit:** Also advisory, current message explicitly preserves snapshot/admission
exceptions. Say freeze is shallow; it proves no nested ownership. See quality-patterns: owner tests
can require it.

#### `no-redundant-readonly-wrapper`

[Detector](../src/rules/typescript/no-redundant-readonly-wrapper.ts)
[Fixtures](../src/rules/typescript/no-redundant-readonly-wrapper.test.ts)

**Detect:** Flags Readonly<{...}> only when nonempty object has property/index members all already
readonly; ignores methods/aliases.

**Prescribe:** Use one spelling: Readonly<{value:T}> or {readonly value:T}. Remove internal
decoration too only if owner does not need it.

**Message / limit:** Useful local deduplication. May overlap no-readonly reports; configure/message
so public readonly isn’t implied wrong.

#### `require-readable-spacing`

[Detector](../src/rules/typescript/require-readable-spacing.ts)
[Fixtures](../src/rules/typescript/require-readable-spacing.test.ts)

**Detect:** Stylistic blank-line rules around import/top-level groups, declarations, multiline
bindings and selected statements; keeps single-line bindings and overloads grouped.

**Prescribe:** Whitespace-only fix under exact grouping rules.

**Message / limit:** Formatting only; no Effect prescription. Safe autofix family.

#### `no-reflect-apply`

[Detector](../src/rules/typescript/no-reflect-apply.ts)
[Fixtures](../src/rules/typescript/no-reflect-apply.test.ts)

**Detect:** Global Reflect.apply/computed equivalent and globalThis/global. Shadowed lookalikes
pass. Does not distinguish tuple-known dispatch.

**Prescribe:** Call directly when receiver/tuple is statically known; otherwise isolate dynamic
this/argument dispatch behind a typed adapter.

**Message / limit:** Direct call is not always equivalent: Reflect.apply can carry dynamic thisArg
and tuple semantics. Keep deliberate metaprogramming. Current blanket message overstates.

#### `no-reflect-get`

[Detector](../src/rules/typescript/no-reflect-get.ts)
[Fixtures](../src/rules/typescript/no-reflect-get.test.ts)

**Detect:** Global Reflect.get/computed equivalent/global roots; no proof key is unknown.

**Prescribe:** Use target[key] with keyof when trusted and receiver semantics match; Schema-decode
external data. Keep proxy/receiver behavior in an adapter.

**Message / limit:** Reflect.get may intentionally use a distinct receiver/accessor; typed access is
not always drop-in. Message too absolute.

#### `require-safety-comment-for-type-assertion`

[Detector](../src/rules/typescript/require-safety-comment-for-type-assertion.ts)
[Fixtures](../src/rules/typescript/require-safety-comment-for-type-assertion.test.ts)

**Detect:** Requires preceding SAFETY text for every non-const assertion unless target contains
unknown. Comment can attach to assertion/owning statement/export; checks words only.

**Prescribe:** Prefer remove assertion or decode. If needed, name runtime invariant and proof
location adjacent to assertion.

**Message / limit:** Comment is not a proof. Coordinate unknown exception: no-unknown can still
require FLOW_STATE_ALLOW_UNKNOWN. Tests show any nonempty SAFETY explanation passes.

#### `prefer-inferred-return-types`

[Detector](../src/rules/typescript/prefer-inferred-return-types.ts)
[Fixtures](../src/rules/typescript/prefer-inferred-return-types.test.ts)

**Detect:** Reports explicit return annotation on implementations/methods/arrows unless nearby
RETURN_TYPE comment. Covers exported funcs, predicates/assert functions, callbacks; not
declarations/overloads/abstract.

**Prescribe:** Remove annotation when inference preserves the contract. Keep it for stable public
API, recursion, predicate/assertion, intended narrowing/widening or inference limitation, and state
reason.

**Message / limit:** Avoid pushing inference for exported API where explicit public type is
intentional. Comment is lint waiver, not evidence. No casts/inlining just to silence, per message.

#### `use-consistent-type-definitions`

[Detector](../src/rules/typescript/use-consistent-type-definitions.ts)
[Fixtures](../src/rules/typescript/use-consistent-type-definitions.test.ts)

**Detect:** Default type preference reports every nonambient interface without extends; interface
preference reports top-level type literal aliases.

**Prescribe:** Standardize simple local records; retain unions/intersections/heritage and
intentional interface merging.

**Message / limit:** It cannot see project-wide declaration merging. Converting merged public
interface to alias can change behavior. Message should flag merge/API exceptions; tests cover
ambient/extends only.

#### `use-export-type`

[Detector](../src/rules/typescript/use-export-type.ts)
[Fixtures](../src/rules/typescript/use-export-type.test.ts)

**Detect:** Flags local named exports whose specifiers all syntactically resolve to type
declarations/type imports; ignores source re-export ambiguity.

**Prescribe:** Use export type { T }.

**Message / limit:** Clear small repair. Tests cover mixed values and aliases.

#### `use-import-type`

[Detector](../src/rules/typescript/use-import-type.ts)
[Fixtures](../src/rules/typescript/use-import-type.test.ts)

**Detect:** Flags imports where all used bindings are type positions; unused/mixed imports pass;
typeof ImportedValue counts as runtime.

**Prescribe:** Use import type. If module evaluation side effect is required, keep a separate
side-effect import.

**Message / limit:** Conversion can drop runtime evaluation; tests do not exercise side-effect
module. Autofix must preserve import side effects.


### Proposal catalog crosswalk

These are prescriptions for the underlying engineering obligations, not new lint approvals.
The [pattern catalog](patterns.md) and [skill candidate decisions](skill-lint-rules.md) retain
their current dispositions. Earlier SL classifications are historical candidate routes.
The two selected SL13 follow-ups remain proposals; cancellation and generic ingress candidates
are not reopened here. All SR entries remain proposals or review guidance.

#### Patterns P01–P29

Source: [patterns.md](patterns.md).

**P01**

Catalog disposition: ACCEPTED

Prescribe: Bound caller-sized async fanout with Effect.forEach concurrency or a Semaphore sized by
explicit policy.

Evidence / limit: Literal unbounded policy is recognizable; valid bound and memory budget are
workload decisions.

**P02**

Catalog disposition: REJECTED

Prescribe: Distinguish callback absence from callback output; branch on configuration presence and
preserve exact callback result.

Evidence / limit: Narrow nullish callback expression can be detected; whether nullish output is
meaningful is contract-specific.

**P03**

Catalog disposition: REJECTED

Prescribe: Handle zero tail capacity explicitly; use a branch that returns empty instead of
slice(-0).

Evidence / limit: Direct numeric local flow may be detected; arbitrary derived limits and intended
eviction policy are not inferable.

**P04**

Catalog disposition: MERGED to no-direct-process-env

Prescribe: Read required secret/config through the declared configuration owner; no public
credential fallback.

Evidence / limit: Existing placement rule sees direct process.env syntax, not authorization or
secret validity.

**P05**

Catalog disposition: MERGED into P06

Prescribe: Decode the full external representation and validate domain constraints; avoid coercion
as a substitute.

Evidence / limit: Parsers and casts are only boundary clues; grammar, bounds, and omission policy
require contract.

**P06**

Catalog disposition: ACCEPTED, generic ingress idea later deprioritized

Prescribe: At declared untrusted ingress, decode once with the complete schema into the final
trusted model.

Evidence / limit: Rule can catch configured decoder gaps or suspicious predicates, not prove schema
completeness across every ingress.

**P07**

Catalog disposition: MERGED to TypeScript no-unnecessary-type-parameters

Prescribe: Let an input witness determine output type; remove caller-selected generic output or
preserve inferential relationship.

Evidence / limit: Compiler/lint sees some generic signatures; domain correspondence and wrapper
effects are not always visible.

**P08**

Catalog disposition: GUIDANCE

Prescribe: Use schema-derived equivalence only when structural equality matches identity; do not
serialize to invent identity.

Evidence / limit: Cannot prove injectivity, canonicalization, collision freedom, or the identity
contract.

**P09**

Catalog disposition: GUIDANCE

Prescribe: Remove a keyed entry only if the completing token is still the current entry; compare
identity/generation.

Evidence / limit: Requires owner state and race proof; spelling checks cannot prove stale-finalizer
safety.

**P10**

Catalog disposition: DEFERRED

Prescribe: Use an owned Queue/Semaphore admission protocol with explicit capacity, cancellation, and
progress; no yield-only polling.

Evidence / limit: Call-name heuristic would misclassify; owner concurrency proof required.

**P11**

Catalog disposition: DEFERRED

Prescribe: Consume consequential Effect/Result/Exit through an explicit must-use owner policy.

Evidence / limit: Type-aware unused-result diagnostics need typed callback/result context and
false-positive controls.

**P12**

Catalog disposition: GUIDANCE

Prescribe: Preserve full Cause/Exit or deliberately map every relevant failure lane; do not keep
only first typed failure by accident.

Evidence / limit: Conversion call is visible; which lanes matter is contractual.

**P13**

Catalog disposition: DEFERRED

Prescribe: Preserve finite literal-domain relationships in public type projections; avoid widening
via broad index signatures.

Evidence / limit: Needs TypeScript checker and adversarial type fixtures; not a safe textual lint.

**P14**

Catalog disposition: GUIDANCE

Prescribe: Apply depth/node budget before or during expansion, then stop work when exceeded.

Evidence / limit: The location of a budget relative to recursion and actual input growth need
flow/runtime evidence.

**P15**

Catalog disposition: MERGED to no-inward-module-dependency

Prescribe: Keep database I/O in an outward adapter; inward response/projection modules consume data,
not import persistence.

Evidence / limit: Existing rule covers direct configured relative imports, not indirect I/O.

**P16**

Catalog disposition: GUIDANCE

Prescribe: Make callback registration and one-shot completion bookkeeping atomic with
cleanup/removal semantics.

Evidence / limit: Registration race depends on synchronous callback behavior and owner lifecycle.

**P17**

Catalog disposition: GUIDANCE

Prescribe: Put shared bootstrap completion under application/service lifetime, not first caller
scope.

Evidence / limit: Scope wiring is partially visible; actual shared owner and interruption proof are
behavioral.

**P18**

Catalog disposition: GUIDANCE

Prescribe: Validate all fallible routing/targets before irreversible settlement; commit only after
preparation succeeds.

Evidence / limit: Partial settlement and irreversibility are domain/owner facts, not reliably
syntactic.

**P19**

Catalog disposition: GUIDANCE

Prescribe: Put related DB writes in one actual transaction when atomicity is required; keep external
side effects outside.

Evidence / limit: Transaction syntax cannot establish same connection, transaction membership, or
external side effect ordering.

**P20**

Catalog disposition: GUIDANCE

Prescribe: Bound auxiliary retention and release it with the bounded primary owner.

Evidence / limit: Alias/retention lifetime needs heap and owner-level evidence.

**P21**

Catalog disposition: GUIDANCE

Prescribe: Reserve mandatory terminal/cleanup capacity before consuming a local counter or bounded
slot.

Evidence / limit: Capacity invariant and terminal path require state-machine proof.

**P22**

Catalog disposition: MERGED into P06; ingress generic later deprioritized

Prescribe: Framework generic does not validate bytes; decode request payload with complete boundary
schema.

Evidence / limit: Framework typed request can be a clue only; arbitrary framework route coverage
cannot be established by AST.

**P23**

Catalog disposition: GUIDANCE

Prescribe: Preserve a stable identity witness before copying; use original identity for change
detection and owned copy for publication.

Evidence / limit: Correct witness and copy timing need owner semantics.

**P24**

Catalog disposition: GUIDANCE

Prescribe: Use iterative traversal with explicit depth/node budget for untrusted recursive input;
cycle detection alone does not bound stack.

Evidence / limit: Need recursive call/dataflow and budget placement; behavior proof needed for
hostile depth.

**P25**

Catalog disposition: GUIDANCE

Prescribe: Enforce uniqueness at the database write/constraint and map the exact conflict; a
precheck is not reservation.

Evidence / limit: SQL intent, isolation, and driver conflict mapping need integration proof.

**P26**

Catalog disposition: MERGED to no-swallowed-cleanup-error (production extension only)

Prescribe: Recover only the intended conflict at its owning operation; preserve cleanup failures and
unrelated errors.

Evidence / limit: Registered rule is test-focused direct Promise cleanup shape; production extension
is not a general catch ban.

**P27**

Catalog disposition: MERGED to no-promise-microtask-barrier

Prescribe: Synchronize on an explicit semantic checkpoint; a yield is not proof another fiber
reached a point.

Evidence / limit: Existing rule catches test bare await Promise.resolve only; production scheduler
semantics need owner tests.

**P28**

Catalog disposition: MERGED to unicorn/prefer-set-has

Prescribe: Build Set once for repeated membership probes; preserve semantics for
duplicate/order-sensitive cases.

Evidence / limit: Recognizes nested membership pattern; collection size, coercion, order, and
performance threshold remain contextual.

**P29**

Catalog disposition: GUIDANCE

Prescribe: Deep-copy/validate owned payload and publish the captured copy; shallow freeze does not
remove nested aliases.

Evidence / limit: Static immutability syntax cannot trace aliases, getters, proxies, or retained
references.

#### Historical candidates SL01–SL15

Source: [skill-lint-rules.md](skill-lint-rules.md).

**SL01**

Historical route: MERGE: growth/concurrency family, SR048, SR060, SR092–093, SR100–105, SR110–111,
SR113

Prescribe: Reuse no-implicit-effect-concurrency for explicitly unbounded fanout; other capacity,
retention, and progress laws stay owner-specific.

Evidence / limit: Explicit concurrency syntax only; unbounded may be correct for proven finite work.

**SL02**

Historical route: MERGE: admission family, SR008–014, SR017–019, SR033, SR121–124

Prescribe: Reuse boundary/schema checks; one configured boundary owner, complete schema, deliberate
phase order and errors.

Evidence / limit: A decoder call is not proof all ingress paths decode or schema is complete.

**SL03**

Historical route: PROPOSED: must-use outcomes / generated laws, SR041, SR090, SR115, SR157; P11
related

Prescribe: Potential typed rule for discarded consequential values, separately distinguishing
executable work from generated pure laws.

Evidence / limit: Not implemented; without typed callback/effect/result channels, name-based matches
are not reliable.

**SL04**

Historical route: PROPOSED: composition/short-circuit, SR040–042, SR053

Prescribe: Detect effectful continuations accidentally passed to pure map or later effects run after
a failure.

Evidence / limit: Needs real Effect types and flow; similar-looking ordinary callbacks are valid.

**SL05**

Historical route: PROPOSED: failure lanes, SR044, SR054–059; P12 related

Prescribe: Keep broad recovery/lossy Cause conversion at declared boundary; recover intended lane
and preserve ordered cleanup outcomes.

Evidence / limit: Correct failure classification and boundary are semantic; don't blanket-ban
catch/recovery.

**SL06**

Historical route: REUSE: host/resource/runtime/API boundaries, SR033, SR049–051, SR064, SR068–069,
SR077, SR079–085, SR089, SR109–110, SR116, SR123, SR127–130, SR142

Prescribe: Reuse existing owner/path restrictions; preserve exact runner, host adapter, scope,
export, and raw-bypass responsibilities.

Evidence / limit: Direct imports/calls only; actual ownership, disposal, foreign mapping, and
reachability need behavioral or package proof.

**SL07**

Historical route: REUSE: secret flow, SR074, SR076, SR078

Prescribe: Keep secret redaction wrappers until the authorized foreign consumer; separate
logging/observability from domain data.

Evidence / limit: Wrapper use and logging are partly detectable; leaks via
formatting/serialization/indirect APIs are not.

**SL08**

Historical route: REUSE: schema reuse/check preservation, SR012–014

Prescribe: Reuse related field shapes only; reapply relation checks after projection unless proven
valid.

Evidence / limit: Can flag unsafePreserveChecks but cannot decide whether the removed check still
applies.

**SL09**

Historical route: REUSE: shared completion/gate, SR091, SR102

Prescribe: Keep one shared result separate from stored executable work; choose gate based on
one-shot versus reusable completion.

Evidence / limit: Gate and lifetime behavior needs owner-level scheduling proofs.

**SL10**

Historical route: REUSE: dependency and capability direction, SR065–067, SR070–078, SR082, SR118,
SR125–128, SR142

Prescribe: Keep capability dependencies outward, stable/captured, and typed; keep
foreign/transaction boundaries explicit.

Evidence / limit: Direct module edges are partially detectable; dependency semantics and adapter
completeness are not.

**SL11**

Historical route: MERGE: Promise/registration cancellation, SR044–048

Prescribe: The historical MERGE entry is not a current approval for a cancellation detector.
Preserve supported cancellation behavior in the foreign adapter when its contract requires it; do
not add a detector.

Evidence / limit: Syntax may find direct adapters; supported cancellation and callback race
semantics are API-specific.

**SL12**

Historical route: MERGE: semantic test checkpoints, SR102, SR153–160; P10/P27 related

Prescribe: Reuse tests with deterministic capabilities/checkpoints and actual owner behavior; remove
timing guesses.

Evidence / limit: Rule can flag known sleeps/yields, but only test execution proves the claimed
lifecycle law.

**SL13**

Historical route: REUSE plus two selected unimplemented follow-ups: SR004, SR040, SR079–080, SR090,
SR094–096, SR168–170

Prescribe: Existing atomic-state/lazy-construction checks stay narrow. Follow-up A extends
no-stateful-effect-construction to captured built-in collection mutation during Effect construction.
Follow-up B requires mutable application state be allocated under a service Layer.

Evidence / limit: Captured mutation check needs bounded capture/dataflow and built-in method
allowlist. Service-owned state needs config/path and owner semantics; calls through helpers can
escape syntax.

**SL14**

Historical route: REUSE: tagged models, type safety, compiler/lint, SR003, SR006–007, SR015–016,
SR021–032, SR034, SR043, SR046, SR058, SR063, SR131, SR138, SR143–145, SR149–152, SR159

Prescribe: Prefer existing Effect/TypeScript/ESLint rules for narrow syntax and types; retain design
laws as guidance.

Evidence / limit: A lint recognizer enforces spelling/subset only, not correct domain model or
algorithm law.

**SL15**

Historical route: REUSE: canonical errors and export ownership, SR020, SR058, SR127–128, SR130,
SR142, SR159, SR164

Prescribe: Keep one configured source for canonical diagnostics and prove intentional exports from
public entrypoints.

Evidence / limit: Cross-module registry consistency and generated public reachability need
project-specific configured evidence.

#### Skill catalog SR001–SR171

Source: [skill-rules.md](skill-rules.md).

**SR001**

Prescribe: Use Effect only where the module owns an execution, failure, service, resource, or
concurrency responsibility; pure deterministic logic can stay ordinary TypeScript.

Evidence / limit: Meaning and ownership need review; Effect spelling is not correctness.

Related route: Guidance

**SR002**

Prescribe: Give cohesive concepts a real module/type owner with one authority and explicit
invariants.

Evidence / limit: Cohesion and ownership are semantic; import graphs show only direct edges.

Related route: Guidance

**SR003**

Prescribe: Keep composition helpers only where they provide reuse, clarity, or a law-bearing
abstraction; inline a one-use wrapper with no gain.

Evidence / limit: AST can recognize helper/operator spelling, not judge meaningful abstraction.

Related route: SL14 reuse

**SR004**

Prescribe: Return the complete value for each phase so later phases consume explicit facts instead
of rebuilding or dropping them.

Evidence / limit: Local return/object-flow is detectable; completeness needs phase contract.

Related route: SL13 reuse

**SR005**

Prescribe: Stage greenfield construction by declared ownership and contract, defining public seams
before implementation details.

Evidence / limit: Planning/process instruction; no reliable source detector.

Related route: Guidance

**SR006**

Prescribe: Verify the exact Effect API against the consuming package version and installed
declarations before prescribing it.

Evidence / limit: Package version/import is inspectable; behavior still needs API/source tests.

Related route: SL14 reuse

**SR007**

Prescribe: Preserve useful types and intentional local lint exceptions; do not delete type
information just to satisfy a rule.

Evidence / limit: Lint suppressions are visible; whether exception is justified needs review.

Related route: SL14 reuse

**SR008**

Prescribe: Decode unknown external input once with a complete schema into the final trusted model;
derive the domain type from that schema.

Evidence / limit: Can find configured boundary omissions/casts; cannot prove every route/schema
field is covered.

Related route: SL02 merge

**SR009**

Prescribe: Reject/report invalid data at the earliest sound boundary, before it enters trusted
state.

Evidence / limit: Boundary path and decoder call can be checked only when configured; earliest sound
point is a contract decision.

Related route: SL02 merge

**SR010**

Prescribe: Use representation guards only for the fact they check; do not widen one property/record
test into a whole-domain type predicate.

Evidence / limit: Predicate body can be inspected; completeness requires schema/contract comparison.

Related route: SL02 merge

**SR011**

Prescribe: Keep nominal identity separate from runtime validity: validate first, then brand or
nominally distinguish IDs.

Evidence / limit: Cast/brand syntax visible; valid constraints and ID equivalence need domain tests.

Related route: SL02 merge

**SR012**

Prescribe: Put cross-field/relational validation in the admission owner and attach errors to the
responsible field.

Evidence / limit: Schema checks are visible; intended relation and issue location need contract.

Related route: SL08 reuse

**SR013**

Prescribe: Reuse schema field shape only for related contracts; do not infer identical validity from
structural similarity.

Evidence / limit: Shared schema references visible; contract relationship cannot be inferred.

Related route: SL08 reuse

**SR014**

Prescribe: Preserve encoded/decoded channel directions and required decoding or encoding services.

Evidence / limit: Type checker catches some channel mismatch; boundary ownership and service
availability need API/type proof.

Related route: SL02 merge

**SR015**

Prescribe: Represent absence with Option when absence is a meaningful compositional state; preserve
distinctions among absent, null, undefined, empty, zero, and false when required.

Evidence / limit: Nullish syntax detectable; semantic equivalence is a domain decision.

Related route: SL14 reuse

**SR016**

Prescribe: Normalize wire optionality into a required domain field, commonly Option, at one decoder
boundary.

Evidence / limit: Schema optionality/combinator visible; wire encoding semantics require contract.

Related route: SL14 reuse

**SR017**

Prescribe: Use decoding defaults only for missing encoded keys; use constructor defaults only for
internal construction convenience.

Evidence / limit: Specific default API is detectable; which omissions authorize defaults is
contractual.

Related route: SL02 merge

**SR018**

Prescribe: Choose whether independent validation errors accumulate and preserve ordered phases when
later validation depends on earlier results.

Evidence / limit: API call order visible locally; prerequisites, error order, and expected
accumulation need owner tests.

Related route: SL02 merge

**SR019**

Prescribe: Bind context-dependent admission to an explicit stable context/version so validation and
later use refer to the same facts.

Evidence / limit: Context flow across helpers is hard to prove; owner integration test.

Related route: SL02 merge

**SR020**

Prescribe: Keep wire/domain/public representations and cross-module invariants coherent under one
canonical owner.

Evidence / limit: Direct module shape/import checks only; authority requires project configuration
and integration proof.

Related route: SL15 reuse

**SR021**

Prescribe: Choose collection representations that encode needed guarantees such as finite keys or
nonempty input.

Evidence / limit: Schema/type spelling visible; admission and extra-key policy must be
behavior-tested.

Related route: SL14 reuse

**SR022**

Prescribe: Encode nonemptiness when guaranteed, otherwise handle an empty collection or missing
lookup explicitly.

Evidence / limit: NonEmptyArray/lookup shape visible; consumer behavior needs type and behavior
tests.

Related route: SL14 reuse

**SR023**

Prescribe: Use property membership when “key exists” differs from “value is non-undefined”; do not
use value lookup to answer presence.

Evidence / limit: has/in/lookup syntax detectable; inherited-property and nullish policy remain
contract-specific.

Related route: SL14 reuse

**SR024**

Prescribe: Use numeric types/checks that represent required bounds, finiteness, units, and
safe-integer assumptions.

Evidence / limit: Literal range and common parser spellings detectable; valid business range and
units require domain contract.

Related route: SL14 reuse

**SR025**

Prescribe: Use an owned tagged model for closed internal alternatives and a schema tagged union for
external variants.

Evidence / limit: Constructor/tag spelling visible; payload validation and whether union is closed
require admission tests.

Related route: SL14 reuse

**SR026**

Prescribe: Exhaustively handle closed unions; make intentional partial matches explicit with an
absence/failure result.

Evidence / limit: Type-aware exhaustiveness is strong for closed types; runtime extensibility is
contract-defined.

Related route: SL14 reuse

**SR027**

Prescribe: Derive tag/payload helper types from the tagged model owner, avoiding duplicated
handwritten unions.

Evidence / limit: Type declarations can be compared with checker support; semantic drift requires
type fixtures.

Related route: SL14 reuse

**SR028**

Prescribe: Keep success, error, and service-requirement channels honest; do not erase required
failures/services with casts or widening.

Evidence / limit: Type checker can expose explicit erasure; intended channel meaning needs API
contract.

Related route: SL14 reuse

**SR029**

Prescribe: Preserve input-witnessed generic relationships; output type must be determined by input
evidence, not caller-chosen assertion.

Evidence / limit: Generic checker can catch some unconstrained type parameters; wrappers and runtime
relation require type tests.

Related route: SL14 reuse

**SR030**

Prescribe: Prevent secondary options/callback parameters from widening the primary input-derived
type; constrain inference from the primary witness.

Evidence / limit: Compiler diagnostics or NoInfer-like patterns may help; supported syntax/version
must be checked.

Related route: SL14 reuse

**SR031**

Prescribe: Keep declaration reflection within the typed declaration owner; do not reconstruct it
through casts or erased metadata.

Evidence / limit: Reflection/cast spelling visible; valid metadata relationship needs compiler
proof.

Related route: SL14 reuse

**SR032**

Prescribe: Infer concrete implementation return types while exposing the deliberate public contract
at the boundary.

Evidence / limit: Annotation presence detectable; intentional abstraction and compatibility are API
review.

Related route: SL14 reuse

**SR033**

Prescribe: Remove placeholder implementations and never treat assertions/casts as validation.

Evidence / limit: TODO/throw/cast patterns are searchable; a placeholder may be deliberate only
under an explicit stub contract.

Related route: SL02 merge

**SR034**

Prescribe: Establish ownership through copying/encapsulation, not readonly syntax alone; distinguish
deep immutability from type-level readonly.

Evidence / limit: readonly/freeze syntax visible; aliasing and nested mutation require runtime owner
tests.

Related route: SL14 reuse

**SR035**

Prescribe: Capture caller-owned input once at the observable ownership boundary, validate that
captured value, and publish/reuse the same owned value.

Evidence / limit: Local alias path can be inspected; proxies/getters, deep graph aliases, and actual
owner need behavior proof.

Related route: Guidance

**SR036**

Prescribe: Choose equality by the value-versus-identity contract; use structural equivalence only
when its observable distinctions are correct.

Evidence / limit: Equality function visible; lawful domain equality, collisions, and identity
distinction require tests.

Related route: Guidance

**SR037**

Prescribe: Use identity memoization only if referentially stable inputs make cache keys sound;
otherwise choose value keys or no memoization.

Evidence / limit: Memoization syntax detectable; mutation/stability and lifetime are runtime facts.

Related route: Guidance

**SR038**

Prescribe: Keep immutable snapshot/value identity separate from controller/runtime identity.

Evidence / limit: Object identity comparisons can be found; what callers observe needs contract and
owner test.

Related route: Guidance

**SR039**

Prescribe: Derive redundant views and snapshot facts from one authoritative owner instead of
independently mutable duplicates.

Evidence / limit: Duplicated fields are detectable structurally; consistency law needs owner proof.

Related route: Guidance

**SR040**

Prescribe: Distinguish eager value computation, Effect construction, and execution-time action;
defer work with Effect.suspend when construction must be lazy.

Evidence / limit: Direct eager calls inside constructors can be caught narrowly; helper effects and
intended timing need tests.

Related route: SL13 reuse

**SR041**

Prescribe: Keep Effect.map callbacks pure; use flatMap or the exact effectful composition when
continuation returns Effect.

Evidence / limit: Type-aware callback result can identify direct nesting; wrappers and ordinary
values need compiler confirmation.

Related route: SL04 proposed

**SR042**

Prescribe: Use native outcome composition only when it preserves the policy for failure,
optionality, interruption, and recovery.

Evidence / limit: Combinator spelling visible; policy equivalence requires contract tests.

Related route: SL04 proposed

**SR043**

Prescribe: In generators, use terminal branches according to the installed generator semantics and
do not yield a terminal result as a value.

Evidence / limit: Yield/spelling checker possible; exact API version and intended result require
typecheck.

Related route: SL14 reuse

**SR044**

Prescribe: Normalize throwing foreign APIs at one owning adapter into the declared Effect
error/failure model.

Evidence / limit: Adapter calls can be configured; which throws/errors are expected requires foreign
contract.

Related route: SL05 proposed

**SR045**

Prescribe: Forward cancellation/abort signals through Promise adapters whenever the foreign API
supports them.

Evidence / limit: No separate cancellation detector is proposed. Whether the foreign API supports
abort and whether forwarding cancels work require API docs and integration test.

Related route: SL11 merge

**SR046**

Prescribe: Restrict native try/catch to justified host/foreign boundaries; use Effect recovery for
Effect failure lanes.

Evidence / limit: try/catch syntax detectable; boundary and defect policy need review.

Related route: SL14 reuse

**SR047**

Prescribe: Make one-shot callback settlement and registration/removal atomic under synchronous
callback, duplicate callback, and cancellation races.

Evidence / limit: Callback adapter pattern can be identified; race proof belongs to owner tests.

Related route: SL11 merge

**SR048**

Prescribe: Bridge multi-emission callbacks through scoped bounded backpressure with explicit
overflow, shutdown, and cancellation policy.

Evidence / limit: Direct unbounded queue/fanout config detectable; boundedness and liveness require
owner tests.

Related route: SL01 merge

**SR049**

Prescribe: Translate host protocols once at the adapter into domain values/errors; keep
host-specific forms outside domain core.

Evidence / limit: Direct host calls/imports can be configured; indirect translation completeness
requires integration review.

Related route: SL06 reuse

**SR050**

Prescribe: Run Effects only at approved host/runtime edges; keep construction distinct from
execution.

Evidence / limit: run* API calls detectable; approved entrypoint list is project-configured and
effect completion semantics vary.

Related route: SL06 reuse

**SR051**

Prescribe: Choose runner by boundary contract: synchronous, Promise, Exit, or scoped runner must
match completion and disposal needs.

Evidence / limit: Runner name detectable; completion/cause/disposal promises need boundary tests.

Related route: SL06 reuse

**SR052**

Prescribe: Wrap functions in Effect only when lazy execution, typed failure, dependency, or
composition provides a concrete gain.

Evidence / limit: Effect.fn use visible; value of abstraction is review.

Related route: Guidance

**SR053**

Prescribe: Short-circuit a failed phase before later effects execute; sequence dependent phases
rather than eagerly launching all work.

Evidence / limit: Direct sequencing can be analyzed; phase dependency and side effects require test.

Related route: SL04 proposed

**SR054**

Prescribe: Model domain outcomes explicitly and preserve Cause distinctions when defects,
interruption, or multiple failures are observable.

Evidence / limit: Cause conversion visible; which lanes are domain-visible requires owner contract.

Related route: SL05 proposed

**SR055**

Prescribe: Recover from the intended failure lane only; distinguish typed failure from
defect/interruption.

Evidence / limit: catchAll/cause handlers detectable; recovery policy requires contract and
failure-lane tests.

Related route: SL05 proposed

**SR056**

Prescribe: Preserve structured failure evidence across internal boundaries; do not flatten to
strings or first error prematurely.

Evidence / limit: Stringification and conversion calls visible; relevant evidence fields require
contract.

Related route: SL05 proposed

**SR057**

Prescribe: Preserve cleanup ordering and aggregate/retain cleanup outcomes rather than silently
replacing the primary outcome.

Evidence / limit: Finalizer chain may be inspected; ordering/failure algebra requires lifecycle
proof.

Related route: SL05 proposed

**SR058**

Prescribe: Construct canonical failures through their declared owner so tags, fields, and public
errors remain coherent.

Evidence / limit: Constructor/import drift can be project-configured; authority needs registry/type
tests.

Related route: SL15 reuse

**SR059**

Prescribe: Keep expected failure, defect, interruption, and cleanup truth distinct unless the public
contract explicitly collapses them.

Evidence / limit: Typed channels partly visible; semantic lane choices need owner review/tests.

Related route: SL05 proposed

**SR060**

Prescribe: Make retry count, duration, jitter, and deadline bounded explicit policy; ensure retries
are safe for operation semantics.

Evidence / limit: Literal infinity/retry options detectable; bounds, idempotence, and duplicate
remote effects need contract.

Related route: SL01 merge

**SR061**

Prescribe: Define timeout versus absence/failure as domain outcomes; preserve distinction where
callers act differently.

Evidence / limit: Timeout combinator visible; intended result mapping is decision-level.

Related route: Guidance

**SR062**

Prescribe: Choose first success versus first completion according to the required winner law.

Evidence / limit: Race combinator visible; winner semantics and cancellation require adversarial
test.

Related route: Guidance

**SR063**

Prescribe: Parse time safely and retain units, timezone, and calendar semantics through conversion.

Evidence / limit: Common parsing/cast patterns detectable; accepted grammar and calendar behavior
require domain tests.

Related route: SL14 reuse

**SR064**

Prescribe: Expose a small domain policy (e.g. retry/admission choice) instead of leaking raw
mechanism knobs unless consumers own them.

Evidence / limit: Public options surface inspectable; appropriate abstraction is API review.

Related route: SL06 reuse

**SR065**

Prescribe: Inject stable capabilities as services; pass per-operation payload such as IDs/commands
as ordinary arguments.

Evidence / limit: Service tags and signatures visible; capability-versus-payload meaning is domain
ownership.

Related route: SL10 reuse

**SR066**

Prescribe: Keep service requirements cohesive and capture stable dependencies at construction rather
than repeatedly looking up mutable context.

Evidence / limit: Layer/service graph partially visible; lifetime and stability need integration
tests.

Related route: SL10 reuse

**SR067**

Prescribe: Make service requirements honest and optionality deliberate; do not hide required
services behind optional lookup/default.

Evidence / limit: Context access visible; true optionality is contract-specific.

Related route: SL10 reuse

**SR068**

Prescribe: Give unrelated capabilities distinct runtime service identities; do not rely on same-name
structural tags.

Evidence / limit: Tag identities can be inspected; whether concepts are unrelated is domain
modeling.

Related route: SL06 reuse

**SR069**

Prescribe: Use typed Context construction/access rather than unsafe casts or ad-hoc maps for
services.

Evidence / limit: Unsafe access patterns detectable; framework/context version must be verified.

Related route: SL06 reuse

**SR070**

Prescribe: Choose Layer constructor based on acquisition/release semantics: value, effectful
acquisition, and scoped resource differ.

Evidence / limit: Layer API visible; resource semantics require owner test.

Related route: SL10 reuse

**SR071**

Prescribe: Keep implementation Layers private and provide correct scope/lifetime; expose only
intended capability.

Evidence / limit: Export graph/config can help; lifetime and disposal must be tested.

Related route: SL10 reuse

**SR072**

Prescribe: Wire Layer dependencies through provisioning/dependency composition rather than
incorrectly merging dependent siblings.

Evidence / limit: Layer combinators/type errors visible; dependency graph should be typechecked
against installed version.

Related route: SL10 reuse

**SR073**

Prescribe: Make Layer sharing versus per-run isolation explicit; choose memoization/sharing only for
intended lifetime.

Evidence / limit: Sharing combinator visible; lifetime behavior requires integration proof.

Related route: SL10 reuse

**SR074**

Prescribe: Decode and validate configuration during construction; redact secret values at their
source.

Evidence / limit: Config/secret APIs partly visible; secret provenance and invalid-configuration
policy need deployment tests.

Related route: SL10 reuse

**SR075**

Prescribe: Do not replace invalid configuration with a broad success/default fallback; default only
the contractually absent case.

Evidence / limit: Broad catch/default pattern visible; authorized absence versus invalid input is
semantic.

Related route: SL10 reuse

**SR076**

Prescribe: Keep Secret/Redacted values wrapped until the authorized foreign boundary; avoid
logging/stringifying them.

Evidence / limit: Direct unwrap/logging detectable; indirect sinks and serialization require audit.

Related route: SL07 reuse

**SR077**

Prescribe: Keep host I/O behind replaceable services/adapters so tests and runtime boundaries share
the same domain contract.

Evidence / limit: Direct host API sites can be configured; indirect I/O and correct seam need
review.

Related route: SL10 reuse

**SR078**

Prescribe: Keep observability contextual, bounded, and separate from domain values and secret
payloads.

Evidence / limit: Logging/metric calls partly detectable; privacy, cardinality, and data-flow need
review.

Related route: SL10 reuse

**SR079**

Prescribe: Give each resource one reachable acquisition/release owner and a scope that spans every
use.

Evidence / limit: Acquire/release syntax only; reachability and leak behavior require lifecycle
tests.

Related route: SL06 reuse

**SR080**

Prescribe: Bracket single-use acquisition/use/release; distinguish unconditional finalization from
success-only cleanup.

Evidence / limit: Bracket/finalizer calls visible; cleanup condition and failure ordering need
adversarial tests.

Related route: SL06 reuse

**SR081**

Prescribe: Replace refreshed resources under an explicit atomic swap/drain/release contract.

Evidence / limit: Replacement shape visible locally; stale users and release timing require
concurrency proof.

Related route: SL06 reuse

**SR082**

Prescribe: Use one disposed host runtime per intended host lifetime rather than nesting runners or
leaking runtime state.

Evidence / limit: Runtime creation/run calls visible; disposal and host lifetime need integration
test.

Related route: SL06 reuse

**SR083**

Prescribe: Attach child fibers to the actual owner lifetime, not an incidental caller scope.

Evidence / limit: Fork/scope syntax visible; actual owner lifetime requires cancellation test.

Related route: SL06 reuse

**SR084**

Prescribe: Terminate owned child fibers and release retained references promptly on
completion/cancellation.

Evidence / limit: Join/interrupt/cancel paths partly visible; retention and shutdown need tests.

Related route: SL06 reuse

**SR085**

Prescribe: Choose whether to await outcomes or propagate failures; do not confuse joining with
failure policy.

Evidence / limit: Join/await combinators visible; channel behavior needs type and runtime tests.

Related route: SL06 reuse

**SR086**

Prescribe: Define cache key identity, bound/capacity, failure retention, eviction, and resource
release as one policy.

Evidence / limit: Cache config visible; key law, eviction safety, and release need owner tests.

Related route: Guidance

**SR087**

Prescribe: Choose cache versus pool from resource lifetime and failure/retry policy, not only reuse
appearance.

Evidence / limit: API spelling visible; workload/lifetime choice requires design review.

Related route: Guidance

**SR088**

Prescribe: Use reference-counted keyed ownership only when concurrent active-use sharing is
required; delete only current generation on last release.

Evidence / limit: Ref-count/key patterns visible; races and ABA safety require adversarial test.

Related route: Guidance

**SR089**

Prescribe: Tie resource lifetime to actual consumption, such as stream scope, rather than creating a
resource too early.

Evidence / limit: Resource/stream composition visible; consumption and closure need tests.

Related route: SL06 reuse

**SR090**

Prescribe: Claim work inside Effect execution so creating/discarding an Effect does not mutate state
or reserve work.

Evidence / limit: Direct state mutation during construction detectable for narrow shapes; helper
effects require review.

Related route: SL13 reuse

**SR091**

Prescribe: Give shared bootstrap/result one service/application owner lifetime and explicit
cancellation policy.

Evidence / limit: Shared promise/fiber patterns recognizable; all callers and shutdown behavior need
owner test.

Related route: SL09 reuse

**SR092**

Prescribe: Write the required concurrency law first (bound, ordering, cancellation, fairness,
progress), then choose primitive.

Evidence / limit: No general lint can infer law; explicit policy and concurrency tests.

Related route: SL01 merge

**SR093**

Prescribe: Specify collection execution bound, ordering, failure continuation, and cancellation
independently.

Evidence / limit: Collection combinator and concurrency option detectable; desired laws require
contract/tests.

Related route: SL01 merge

**SR094**

Prescribe: Keep related mutable facts private under one atomic mutation authority; use Ref.modify
for pure transition, SynchronizedRef only for suspending serialized transition.

Evidence / limit: Same-Ref read/write pattern detectable narrowly; full transition and reentrancy
need proof.

Related route: SL13 reuse

**SR095**

Prescribe: Put state transitions and mutable-state lifetime under one explicit owner.

Evidence / limit: Allocation and sharing paths often cross helpers; owner review and lifecycle
tests.

Related route: SL13 reuse

**SR096**

Prescribe: Capture or claim coherently under synchronization; execute arbitrary callbacks and
external work outside, then settle that captured attempt. An intentionally serialized external
protocol may hold a permit only with explicit ordering and deadlock analysis.

Evidence / limit: Direct async call inside lock callback may be detectable; helpers and generation
races need tests.

Related route: SL13 reuse

**SR097**

Prescribe: Choose replayed current-state semantics separately from event fanout/multicast semantics.

Evidence / limit: Stream/pubsub constructors visible; replay and delivery contract require tests.

Related route: Guidance

**SR098**

Prescribe: Model temporal values as an owned Stream with scoped consumption and explicit
backpressure.

Evidence / limit: Stream usage visible; subscription lifetime and temporal semantics need proof.

Related route: SL01 merge

**SR099**

Prescribe: Decide whether consumers each receive every event (broadcast) or compete for work
(queue); select primitive accordingly.

Evidence / limit: Constructor spelling visible; intended distribution is contract-level.

Related route: Guidance

**SR100**

Prescribe: Use Queue only for an owned mailbox contract with explicit producer/consumer lifetime.

Evidence / limit: Queue call visible; mailbox versus broadcast semantics need review.

Related route: SL01 merge

**SR101**

Prescribe: Specify queue capacity, overflow, delivery, shutdown, and terminal-item capacity
together.

Evidence / limit: Literal capacity/strategy visible; liveness and terminal capacity require
state-machine tests.

Related route: SL01 merge

**SR102**

Prescribe: Choose one-shot versus reusable gate from completion/reset laws and define who
opens/closes it.

Evidence / limit: Gate API names visible; completion and liveness require schedule-controlled tests.

Related route: SL09 reuse

**SR103**

Prescribe: Separate admission concurrency from resource pooling; a semaphore bounds active work, a
pool governs reusable resources.

Evidence / limit: Primitive names visible; which resource is being bounded is semantic.

Related route: SL01 merge

**SR104**

Prescribe: Bound retained pending work and guarantee progress or cancellation under saturation.

Evidence / limit: Queue/fanout capacity visible; total retention, fairness, and progress require
stress/property tests.

Related route: SL01 merge

**SR105**

Prescribe: Specify how active readers retain values independently of replay/history policy.

Evidence / limit: Reader/stream shape visible; retention duration and slow-consumer behavior need
tests.

Related route: SL01 merge

**SR106**

Prescribe: Callbacks notify an owned coordinator; its fiber captures attempt inputs and settles
publication, no-op, or rejection. Never block a lane on work that only that lane can perform.
Settle full, stale, suspended, and terminal branches under their contract; keep healthy branches
progressing. Do not impose a universal graph-wide commit.

Evidence / limit: Wave graph may be inspectable; dependency correctness and cancellation require
integration tests.

Related route: Guidance

**SR107**

Prescribe: Install compatible ancestor cuts before acknowledgement; retain outstanding per-edge
debt. Drain waits for its captured generation, not all later roots.
Settle debt through publication, no-op, or rejection, and route admission/resume through the same
coherence gate. No-op reconciliation may require no revision or record under current Workflow laws.

Evidence / limit: Generation tokens may be visible; debt accounting and shutdown require owner
proof.

Related route: Guidance

**SR108**

Prescribe: Compare a context ticket's target fence with the current consumer fence.
Compare each provider observation with that provider's current fence independently.
Reject or ignore mismatches exactly as the owner contract declares.

Evidence / limit: Fence fields are visible; their identity, freshness, and stale-ticket behavior
require owner-level interleaving proofs. These are not concurrency limits.

Related route: Guidance

**SR109**

Prescribe: Keep unsafe RPC/execution flags behind an explicit policy boundary and validate all
correlated options together.

Evidence / limit: Literal unsafe option recognizable; policy authorization and bypass paths require
review.

Related route: SL06 reuse

**SR110**

Prescribe: Separate Stream production from consumption and from lower-level callback/queue
protocols; own adapters and shutdown.

Evidence / limit: Direct repeat/collect and bridge APIs visible; source finiteness/termination need
proof.

Related route: SL01 merge

**SR111**

Prescribe: Apply a take/budget before exhausting a lazy or potentially infinite source; do not rely
on a downstream limit after eager materialization.

Evidence / limit: Simple repeat-to-collect idioms detectable; transforms can diverge or materialize
earlier, requiring review/test.

Related route: SL01 merge

**SR112**

Prescribe: Batch only if all member requests share a compatible completion/failure contract and the
owner can settle each exactly once.

Evidence / limit: Batch API visible; compatibility and per-item settlement require tests.

Related route: Guidance

**SR113**

Prescribe: Choose batching by overlap window, key semantics, backend batch limit, and latency/cost
tradeoff.

Evidence / limit: Batch sizes/options visible; workload and backend capability are external facts.

Related route: SL01 merge

**SR114**

Prescribe: Define cache identity and failure policy (cache failures, retry, invalidate) explicitly.

Evidence / limit: Cache call visible; domain key equality and retry law require tests.

Related route: Guidance

**SR115**

Prescribe: Apply computed rate-limit/admission decisions to actual work; a calculated delay alone
does not throttle.

Evidence / limit: Discarded value or absent gate may be detectable in local flow; rate policy and
distributed scope need tests.

Related route: SL03 proposed

**SR116**

Prescribe: Distinguish in-memory retention from durable storage; use persistence/outbox when restart
survival is required.

Evidence / limit: In-memory API detectable; durability requirements and persistence guarantees need
architecture/integration proof.

Related route: SL06 reuse

**SR117**

Prescribe: Define persistence processing state, idempotency, retry, and acknowledgement semantics at
the durable owner.

Evidence / limit: DB write/read sequence visible; crash/retry correctness requires fault-injection
integration tests.

Related route: Guidance

**SR118**

Prescribe: Keep database writes under their transaction owner and distinguish remote effects.
Use an outbox intent in that transaction for required durable delivery.
Best-effort notification may run after successful commit; that sequence is not durable delivery.
Do not prescribe `SqlClient.afterCommit`: it is absent from installed published Effect 4.0.5.

Evidence / limit: Transaction/API placement partly visible; same connection and side-effect order
require DB integration tests.

Related route: SL10 reuse

**SR119**

Prescribe: Treat compensation as a new action, not rollback; preserve partial-success truth and
compensation failure.

Evidence / limit: Compensation function visible; system-wide atomicity cannot be proven from syntax.

Related route: Guidance

**SR120**

Prescribe: Execute migrations in ordered, tracked, restart-safe fashion with explicit version
ownership.

Evidence / limit: Migration framework calls visible; replay and partial failure need database test.

Related route: Guidance

**SR121**

Prescribe: Decode database rows at the adapter and model zero/one/many cardinality explicitly.

Evidence / limit: Driver result APIs visible; nullability/uniqueness/cardinality need schema-backed
integration tests.

Related route: SL02 merge

**SR122**

Prescribe: Share one schema-backed request/response contract across transport and domain adapters
where they represent the same wire form.

Evidence / limit: Schema references visible; versioning and actual wire parity require contract
tests.

Related route: SL02 merge

**SR123**

Prescribe: Keep raw handler/bypass routes explicit and covered by the same security/validation
policy or document intentional bypass.

Evidence / limit: Framework raw route calls may be configured; full route coverage needs integration
tests.

Related route: SL02 merge

**SR124**

Prescribe: Make HTTP status, body decoding, empty response, and error mapping explicit per endpoint
contract.

Evidence / limit: Response branch visible; protocol status semantics require tests against
server/client contract.

Related route: SL02 merge

**SR125**

Prescribe: Scope transport client and retry/policy state to its true lifetime; avoid cross-tenant or
cross-request leakage.

Evidence / limit: Client/service allocation visible; intended isolation and disposal require
integration tests.

Related route: SL10 reuse

**SR126**

Prescribe: Preserve security middleware coverage across every route/adapter and verify ordering.

Evidence / limit: Route registration can be enumerated; middleware order and bypass need framework
integration tests.

Related route: Guidance

**SR127**

Prescribe: Keep dependency direction inward and translate foreign forms only in outward adapters.

Evidence / limit: Direct configured imports are lintable; transitive I/O and mapping completeness
require architecture review.

Related route: SL10 reuse

**SR128**

Prescribe: Hide coordination machinery unless consumers genuinely own its policy or completion.

Evidence / limit: Public export surface visible; consumer policy ownership requires API review.

Related route: SL06 reuse

**SR129**

Prescribe: Keep client and server API requirements aligned and test generated/request/response
contracts together.

Evidence / limit: Type/schema diffs detectable; deployed compatibility and route parity require
contract tests.

Related route: Guidance

**SR130**

Prescribe: Minimize conceptual public surface; expose only stable domain operations and required
types.

Evidence / limit: Export counts/paths visible; conceptual redundancy requires API review.

Related route: SL06 reuse

**SR131**

Prescribe: Use semantic names and domain-appropriate types rather than vague booleans, strings, or
overloaded primitives.

Evidence / limit: Some primitive/boolean patterns detectable; semantics require API review.

Related route: SL14 reuse

**SR132**

Prescribe: Replace ambiguous positional parameters with a named options/domain object when call-site
meaning is unclear.

Evidence / limit: Arity and primitive arguments detectable; ambiguity depends on API consumer.

Related route: Guidance

**SR133**

Prescribe: Give distinct behavior distinct names; do not overload a single verb with materially
different contracts.

Evidence / limit: Declaration overloads visible; semantic distinction needs review.

Related route: Guidance

**SR134**

Prescribe: Follow platform conventions without exposing accidental internals as long-term
compatibility commitments.

Evidence / limit: Names/export paths visible; convention and commitment are policy decisions.

Related route: Guidance

**SR135**

Prescribe: Delegate recurring error-prone boilerplate to the library when its semantics match the
required contract.

Evidence / limit: Repeated code can be found; semantic fit requires API comparison and tests.

Related route: Guidance

**SR136**

Prescribe: Require genuine substitutability before inheritance and specify override/variance
compatibility.

Evidence / limit: Class hierarchy visible; substitutability requires behavioral/API review.

Related route: Guidance

**SR137**

Prescribe: Expose structured machine-readable data alongside human-readable rendering where
consumers need both.

Evidence / limit: Return type visible; consumer needs are product/API decision.

Related route: Guidance

**SR138**

Prescribe: Return ordinary empty collections for zero results; reserve Option/Result for distinct
absence or failure meaning.

Evidence / limit: Return shape visible; zero versus absence meaning is contract-defined.

Related route: SL14 reuse

**SR139**

Prescribe: Preserve compatibility deliberately during API evolution using
deprecation/adapters/versioning as appropriate.

Evidence / limit: API diff visible; compatibility set and migration policy need release review.

Related route: Guidance

**SR140**

Prescribe: Specify defaults and edge semantics (zero, empty, absent, duplicate, invalid) before
choosing implementation.

Evidence / limit: Default literals visible; intended edge behavior requires explicit contract/tests.

Related route: Guidance

**SR141**

Prescribe: Keep examples executable and representative; document exported contracts, caveats, and
versions.

Evidence / limit: Docs/export coverage can be checked; example quality needs review and build.

Related route: Guidance

**SR142**

Prescribe: Curate public exports and prove types/functions are reachable through intended package
entrypoints.

Evidence / limit: Export graph/build can prove direct reachability; intended public status is
configured policy.

Related route: SL15 reuse

**SR143**

Prescribe: Choose algorithms with explicit complexity, capacity, retention, eviction, and tie
semantics.

Evidence / limit: Obvious nested scans/complexity clues detectable; asymptotic and eviction law
require profiling/tests.

Related route: SL14 reuse

**SR144**

Prescribe: Satisfy algorithm preconditions for sort order, graph traversal, cycle handling, and
deterministic tie-breaking.

Evidence / limit: Calls/order code visible; graph semantics and adversarial shapes require property
tests.

Related route: SL14 reuse

**SR145**

Prescribe: Permit efficient implementation when evidence warrants it; avoid speculative optimization
that complicates ownership or correctness.

Evidence / limit: Benchmark/source signals do not prove need; compare representative workloads.

Related route: SL14 reuse

**SR146**

Prescribe: Separate a pure decision/plan from execution when multiple consumers need to inspect,
compare, or execute the same decision.

Evidence / limit: Pure/effect split visible; decision reuse and execution semantics require design
review.

Related route: Guidance

**SR147**

Prescribe: Share mechanics only where semantic rules match; keep independent contracts separate even
if code looks alike.

Evidence / limit: Duplication visible; semantic equivalence cannot be inferred from AST.

Related route: Guidance

**SR148**

Prescribe: Make operations idempotent by domain meaning when retries/replays can duplicate them; add
key/constraint where required.

Evidence / limit: Retry/write patterns visible; true idempotence requires owner/DB/remote
integration tests.

Related route: Guidance

**SR149**

Prescribe: Remove dead or misleading branches that hide defects; preserve explicit fallback only
when reachable and contractual.

Evidence / limit: Constant/unreachable conditions detectable locally; environment-dependent
reachability needs test.

Related route: SL14 reuse

**SR150**

Prescribe: Name a predicate used by multiple consumers; inline a single clear condition when a
helper adds no concept.

Evidence / limit: Reference count and AST shape detectable; conceptual naming is review.

Related route: SL14 reuse

**SR151**

Prescribe: Keep comments about invariants/rationale rather than transient process or task metadata.

Evidence / limit: Comment text is searchable; usefulness and rationale quality need review.

Related route: SL14 reuse

**SR152**

Prescribe: Separate meaningful phases with modest spacing, while keeping one workflow together
instead of fragmenting declarations.

Evidence / limit: Formatter can handle whitespace; phase semantics require human review.

Related route: SL14 reuse

**SR153**

Prescribe: Test through deterministic capabilities and semantic checkpoints, not sleeps or scheduler
timing guesses.

Evidence / limit: Known sleep/yield syntax can be flagged; checkpoint proves only exercised
schedule.

Related route: SL12 merge

**SR154**

Prescribe: Prove construction, freshness, cleanup, and finalization through the real owner,
including replacement and cancellation.

Evidence / limit: Test structure may show owner; runtime behavior needs lifecycle execution.

Related route: SL12 merge

**SR155**

Prescribe: Use Effect-native test harnesses and scoped test services; avoid global mutation when
isolation is required.

Evidence / limit: Harness/import patterns visible; test isolation requires repeated/parallel
execution.

Related route: SL12 merge

**SR156**

Prescribe: Exercise each foreign adapter outcome lane and terminate temporal work in tests.

Evidence / limit: Adapter cases can be enumerated; exhaustive foreign behavior requires contract and
integration evidence.

Related route: SL12 merge

**SR157**

Prescribe: Use generated/property laws for pure deterministic transformations, plus explicit tests
for lifecycle and stateful behavior.

Evidence / limit: Test code shape visible; generator coverage and lifecycle claims require review.

Related route: SL03 proposed

**SR158**

Prescribe: Prove behavior through the actual owner rather than testing a helper in isolation as if
that proves system behavior.

Evidence / limit: Test target is visible; owner integration must be exercised.

Related route: SL12 merge

**SR159**

Prescribe: Test every tagged variant and prove public type reachability through package consumer
entrypoints.

Evidence / limit: Type/entrypoint checks possible; runtime variant behavior needs tests.

Related route: SL14 reuse

**SR160**

Prescribe: Keep proof fixtures isolated and report exactly what the evidence establishes; do not
claim production behavior from a stub.

Evidence / limit: Fixture imports/test scopes visible; evidentiary limits require reviewer judgment.

Related route: SL12 merge

**SR161**

Prescribe: Turn each adopted guarantee into an executable proof at its owning boundary.

Evidence / limit: A test may exist but not prove the law; map contract to assertions and adversarial
cases.

Related route: Guidance

**SR162**

Prescribe: In the historical Flow State recipe, provide `FlowAppOwnership.fromApp(app)` once
at app composition. Owner-aware services consume that capability instead of rebuilding app indexes.
This is project-specific provenance; current Workflow decisions remain authoritative.

Evidence / limit: Allocation/global state syntax visible; true app lifecycle and isolation need
owner tests.

Related route: Guidance

**SR163**

Prescribe: Capture mutable declarations at the declared ownership boundary and retain the exact
captured representation used for later behavior.
In the historical Flow State recipe, capture begins at App construction; preserve allowed edits
before that operation. Current Workflow decisions govern the actual boundary.

Evidence / limit: Local copy patterns visible; alias graph and source mutation need tests.

Related route: Guidance

**SR164**

Prescribe: Preserve exact service-key and acquisition A/E/R relationships and the declared
duplicate-provider failure channel and timing. Do not convert a specified synchronous throw into
`Result` merely to satisfy a generic prescription.

Evidence / limit: Provider registration/canonical error usage partly detectable; duplicate
resolution requires integration test.

Related route: Guidance

**SR165**

Prescribe: Publish the actual committed revision and changed references through one owner.
Finalize required evidence before acknowledgement. Preserve the committed cut on postcommit failure;
never retry the mutation merely because publication or evidence failed.

Evidence / limit: Commit calls visible; concurrency/atomic publication requires owner tests.

Related route: Guidance

**SR166**

Prescribe: Reserve publication and cleanup capacity before mutating state so mandatory completion
paths cannot be starved.
Keep reserved, committed, and accepted positions distinct. Required credits are domain-specific;
no arbitrary generic headroom constant follows from this guidance.

Evidence / limit: Capacity counters visible; terminal/cleanup invariant requires adversarial
state-machine tests.

Related route: Guidance

**SR167**

Prescribe: Reuse unchanged members by identity without exposing mutable aliases.
In the historical Flow State lineage model, inherited ancestry excludes the actor's own fence
and revision; the publication owns those facts. Current Workflow decisions govern application.

Evidence / limit: Object sharing visible locally; lineage identity and immutability require owner
proof.

Related route: Guidance

**SR168**

Prescribe: Initialize scope, revision, cleanup, and snapshot facts together on stable controller
identity. Treat lost required state as an invariant failure; do not fabricate a default scope or
revision. Use lifecycle variants where they make initialized states explicit.

Evidence / limit: Constructor/object shape detectable; requiredness and visibility timing need
contract/test.

Related route: SL13 reuse

**SR169**

Prescribe: Share typed preparation and one owner transition across entrypoints with the same
contract. A non-forgeable owner-bound prepared capability attests admission and rollback ownership
before commit. Keep each entrypoint's waiting/admission differences explicit.

Evidence / limit: Duplicate flow detectable; behavioral equivalence requires conformance tests.

Related route: SL13 reuse

**SR170**

Prescribe: Prepare validation, copying, callbacks, clock reads, and reservations before mutation.
Commit once, publish the actual result, and acknowledge after required evidence finalization.
If postcommit evidence still fails, preserve the committed cut and expose that failure.
Do not claim rollback or assume every postcommit step is infallible.

Evidence / limit: Promise/effect sequencing visible locally; failure and acknowledgement semantics
need fault-injection test.

Related route: SL13 reuse

**SR171**

Prescribe: The hub rejects duplicate and foreign-hub attachment and records its attachment baseline.
Delivery uses that baseline and the captured cutoff, covering only the declared interval.
Use typed owner registration with `Result` admission; scope attachment lifetime if detach is
contractual. Follow the evidence contract's baseline policy.

Evidence / limit: Registration syntax does not prove identity ownership or interval delivery.
Test duplicate and foreign-hub rejection, late attachment, baseline, and cutoff through the owner.

Related route: Guidance

#### SL13 selected follow-ups

**Captured collection mutation:** extend only the existing construction-time policy.
Recognize mutation of captured built-in Map/Set/array values before Effect execution.
Prescribe deferring that mutation with the correct execution constructor or owner operation.
Do not flag mutation of a fresh, unescaped local builder merely because it uses a collection.

**Service-owned mutable application state:** allocate application instances during Layer
construction.
Prescribe an existing cohesive service's operations before adding a new service.
Static lookup tables and short-lived local builders remain valid.
Both follow-ups require implementation fixtures; neither is a shipped general ownership guarantee.

### Quality-guidance crosswalk

Source: [quality-patterns.md](quality-patterns.md). These four entries propose no new lint rule.

**Purposeful abstractions:** identical-looking branches or discarded phase values are review clues.
Remove a layer only after consumer type proofs and owner behavior show its law is redundant.
Use the existing direct operation; no replacement Effect API is mandatory.

**Capture once:** repeated copies are review clues, not a clone-count rule.
Reuse owned unchanged values only when identity, caller isolation, and publication contracts allow
it.
Do not replace a fresh-copy guarantee with Data construction or structural equality.

**Validate the captured publication:** separate validation and copying can observe different
getters.
Capture required values, validate that representation, and publish those same values.
Keep checks for different codec directions or distinct policies; decoder-looking calls can differ.
Stateful-getter, aliasing, and diagnostic-order tests establish the local repair.

**Immutability syntax:** readonly and freeze are signals to inspect the owner contract.
Remove redundant private decoration; preserve required public read surfaces and snapshot behavior.
Shallow freezing and Data construction do not prove deep ownership.
Use configuration or narrow owner exceptions when the syntax intentionally states a public
guarantee.

## Verification and remaining work

This audit read the live implementations, relevant helpers/tests, and all five source proposal
files.
It maps 73 registered custom rules, P01–P29, SL01–SL15 plus both selected follow-ups,
SR001–SR171, and the four quality-guidance entries. Registration does not mean consumer enablement.
The maps consolidate existing ideas; they create no additional implementation backlog.

Effect prescriptions target the inspected installed Effect 4.0.5.
Lint-bomb does not depend on Effect; published rules need consuming-version fixtures.
Older catalog examples and skill references are pattern evidence, not current API authority.

Focused runtime probes confirmed enum/schema matching, absence normalization, finite-key coverage,
nonempty admission, schema projection, decoded views, defaults, equivalence, and Result lifting.
The API namespace confirms `Effect.try` exists through an alias and `Schema.toArbitrary` is absent.
These probes do not prove production behavior or the correctness of every replacement.
No rule implementations or configurations changed; no full lint-bomb test run was needed for prose.
