# General quality patterns from Flow State

Status: review guidance only. This file adds no P/SR/rule IDs and proposes no new lint rule.
It adds Flow State examples to existing boundary, type, ownership, and proof families.

The Flow State examples were checked at `0097b4c13fb0efd452d0f07f40b9f2dd3bac1206`.
The frozen package is evidence only; this file does not authorize edits to it. The internal
`runtime-next` prototype is not the rewrite package's public route.
Rule references describe the current checkout; this file makes no claim about merged coverage.

## Keep abstractions only when a consumer can state their law

**Refines:** [SR002], [SR003], [SR029], and [SR158]. [P07] and [P13] remain separate cases.

Keep a type layer when it changes a consumer-visible relationship or intentionally controls
inference. Keep a phase value when a later phase consumes it or its owner commits an observable
transition. A name, generic parameter, or phase tag does not establish that purpose.

**Flow State evidence.** The frozen package's `StreamValueCarrier<A>` branches both evaluate to
`unknown` ([machine.ts](../../../flow-state/packages/flow-state/src/vnext/machine.ts#L135)).
`A` reaches the exported `StreamSnapshot` only through that carrier. The rewrite's
`Selection<Value>` returns
`Value` from every branch and is used only by `ContextValueOf`
([domain.ts](../../../flow-state/packages/flow-state-rewrite/src/definition/domain.ts#L431)).
Both may still affect deferred conditional evaluation or generic inference. Existing selector tests
do not compare consumer inference with the wrapper removed.

**Before — source shape:**

```ts
type Selection<Value extends DefinitionValue> =
  Value extends Brand.Brand<string> ? Value
    : Value extends DefinitionValue[] ? Value
      : Value extends DefinitionRecord<Value> ? Value
        : Value;
```

**Candidate after — not a drop-in replacement:**

```ts
type Selection<Value extends DefinitionValue> = Value;
```

Use this simplification only after type tests show the same selector provenance, union behavior,
inference, and public `ContextOf` result. Do not simplify `StreamValueCarrier` from identical
evaluated branches alone. The older package's `FlowStreamSnapshot<Value>` uses its value parameter
in the published shape
([snapshot-types.ts](../../../flow-state/packages/flow-state/src/core/api/snapshot-types.ts#L115)).
The rewrite's `StreamValue<V>` does the same
([stream.ts](../../../flow-state/packages/flow-state-rewrite/src/operation/stream.ts#L46)).

The rewrite has a phase wrapper that returns a tagged shallow copy of a baseline.
It discards that copy immediately before actor activation ([context-wave.ts][activate-wrapper],
[runtime.ts][activate-call]). The wrapper's tests check its tag and aliases, not an activation
effect. If no consumer needs the value, the candidate owner path is simply:

```ts
const engine = yield* preparation.prepared.activate();
```

This sketch preserves the actual activation call. Remove the helper, type, and wrapper-only checks
only after checking all internal callers and preserving baseline installation and rollback proofs.
If the tag is intended to represent an activation invariant, pass that value to the owner that
enforces the invariant and prove its effect there.

**Positive comparison.** Effect's `Success<T>` extracts a result from an Effect type
([Effect.ts](../../../flow-state/codebases/effect-v4/packages/effect/src/Effect.ts#L160)).
Snapshot: `3a1128c7684e04d34d9f541f77adaac38a513056`. XState's `SnapshotFrom<T>` selects a
snapshot from an actor, ref, or logic input
([types.ts](../../../flow-state/codebases/xstate/packages/core/src/types.ts#L2373)).
Snapshot: `8a5353105522aaee7a4f7031136372edec327a79`. Solid's `Setter<T>` changes call shape when
`undefined` belongs to `T` ([signal.ts](../../../flow-state/codebases/solid/packages/solid/src/reactive/signal.ts#L189)).
Snapshot: `f47845f9cc16ecbb316aa6560c7161f45af9a3d8`. Each type carries an observable law.

The Effect mirror is an older beta snapshot. The workspace root and rewrite package use
Effect 4.0.5.
The frozen `packages/flow-state` package uses Effect 4.0.0-rc.112. Each package's installed
dependency is authoritative for exact Effect APIs. This proposal prescribes no Effect API.

**Cost, exceptions, and enforcement.** Removing the discarded baseline wrapper removes a shallow
allocation; no end-to-end performance claim was measured. Conditional aliases need consumer type
proofs, especially for generic and union inputs. Keep `RequirementsCarrier` and runtime admission
brands: their owners consume them. AST checks can flag identical conditional branches,
intersections with `unknown`, or discarded pure projections as review prompts. Only type-level
consumer tests and the actual owner behavior proof can establish safe simplification.

## Capture once, then reuse the owned value

**Refines:** [SR035], [SR143], and [SR145]. This is not a clone-count rule.

Copy caller-owned data at its ownership boundary. Inside that owner, reuse an unchanged,
replace-only value when no consumer needs a separate identity. Preserve copies that isolate a
caller, callback, or published snapshot.

**Flow State evidence.** The inspection owner initializes and clears history with frozen empty
arrays, then freezes each appended replacement. Pruning keeps the same frozen array when no event is
removed ([initial state][inspection-init], [clear][inspection-clear],
[inspection-retention.ts][inspection-prune]). The
no-filter snapshot path then copies and freezes the retained history again
([inspection-retention.ts][inspection-snapshot]).

**Before — current generic helper:**

```ts
const selected =
  filter === undefined
    ? Object.freeze([...entries])
    : Object.freeze(entries.filter((event) => matchesInspectionFilter(event, filter)));
```

**Candidate after — inspection owner only:**

```ts
const selected =
  filter === undefined
    ? entries
    : Object.freeze(entries.filter((event) => matchesInspectionFilter(event, filter)));
```

Do not replace the generic `createInspectionSnapshot` branch globally: it accepts any
`ReadonlyArray`, which does not prove runtime immutability. Move this branch into the inspection
owner or otherwise establish the owned-array precondition. Keep the outer snapshot freeze and the
filtered result copy/freeze. Reuse changes `entries` identity across snapshots; keep the copy if
fresh array identity is a contract, and add a proof for the intended identity behavior.

The descriptor copies and freezes caller arrays at construction ([config-copy.ts][invoke-config]).
Later, `normalizeInvokes` recopies its owned array before projection
([flow-paths.ts][invoke-normalization]).
Its candidate local simplification is:

```ts
if (Array.isArray(configured)) {
  return configured;
}
```

The two `flatMap` calls still create their projected outputs. Keep the caller-to-machine capture;
this suggestion depends on `configured` continuing to come from that frozen machine config.

**Positive comparison.** TanStack Query's `replaceEqualDeep` reuses identity for equal JSON-like
values and children ([utils.ts](../../../flow-state/codebases/tanstack-query/packages/query-core/src/utils.ts#L267)).
Snapshot: `b80929716f9ae36104245da9d99e8af3550e6f58`. This supports contract-based identity reuse,
not removing every copy. Its implementation contains unrelated casts and runtime checks. Do not
copy them into a recommendation.

**Cost, exceptions, and enforcement.** The inspection path traverses and allocates another `n` array
slots per unfiltered snapshot; invoke normalization copies `k` references before projection. These
counts follow from source shape; no benchmark or latency claim is established. Preserve the
rewrite's `turn-plan.ts` copies. They separate caller input, callback inputs, and immutable before
state, with owner tests for each boundary ([turn-plan.ts][turn-plan-source],
[turn-plan-owner.test.ts][turn-plan-test]).
No syntax rule can establish ownership, aliasing, escape, or identity contracts. Existing array
rules cover narrower syntax. Review caller/owner paths and test identity stability and mutation
isolation before changing a copy.

## Validate the captured representation that will be published

**Refines:** [P06], [SR008], and [SR035]. It adds a concrete validate-then-copy case.
It does not replace complete boundary validation.

When validation and construction read mutable or reflective input, copy or capture it once, validate
that captured representation, then publish those same values. A readonly input type alone does not
exclude getters or proxies.

**Flow State evidence.** The frozen module factory validates `inventory`, then separately copies it
([module.ts](../../../flow-state/packages/flow-state/src/descriptors/module.ts#L45)). Both paths
enumerate registry entries
([validation.ts](../../../flow-state/packages/flow-state/src/descriptors/validation.ts#L222),
[module.ts](../../../flow-state/packages/flow-state/src/descriptors/module.ts#L26)). A focused probe
used the real module and machine factories. An enumerable getter returned a valid definition on its
first read and `null` on its second. The baseline read it twice and accepted a module with a null
machine entry. An in-memory candidate reorder read it once, then validated and published that same
captured value. This reproduces only that getter case. It does not verify compatibility, diagnostic
precedence, or deep leaf ownership.

**Before — current order:**

```ts
validateModuleInventory(id, inventory, meta);
const copiedMeta = copyModuleMeta(meta);
const copiedInventory = copyInventory(inventory);
```

**Candidate after — local ordering sketch:**

```ts
const copiedMeta = copyModuleMeta(meta);
const copiedInventory = copyInventory(inventory);
validateModuleInventory(id, copiedInventory, copiedMeta);
// Publish these same copied values.
```

Retain invalid section values while copying, then validate and publish the same captured
representation. Existing `registrySectionOf` maps malformed present sections to `undefined`
([validation.ts](../../../flow-state/packages/flow-state/src/descriptors/validation.ts#L205)).
P06's complete-validation gap remains; this reorder does not fix it. It also does not deep-copy or
establish ownership of descriptor leaves, or establish diagnostic precedence. Review those
questions separately. The rewrite's snapshot admission captures enumerable data properties and
validates them ([capture](../../../flow-state/packages/flow-state-rewrite/src/runtime/actor-engine.ts#L589)).
It builds the admitted snapshot from those values
([admission](../../../flow-state/packages/flow-state-rewrite/src/runtime/actor-engine.ts#L1001)).

Do not generalize this to deleting repeated-looking schema operations. In particular,
`Schema.is` may check the type side while `decodeUnknownResult` applies encoded-side decoding and
construction. Review their exact contract before removing either operation.

**Cost, exceptions, and enforcement.** The reproduced case can publish a value different from the
one checked. Preserve legitimate double validation when each pass checks a
different representation or policy. Syntax lint cannot establish getter behavior, proxy behavior,
or complete validation. Keep the owner boundary explicit and use a stateful-getter proof where
single-read capture is part of the contract. Do not copy arbitrary object graphs solely to satisfy
this guidance.

## Treat immutability syntax as a contract signal, not a blanket rule

**Refines:** [SR034] and [SR035]. No readonly or freeze ban is proposed.

`Object.freeze` is shallow, and readonly types do not freeze runtime values or prove deep ownership.
They can still express a required publication boundary, a read capability, or immutable phase
values. Judge each spelling at its owner and public contract.

The inspection owner freezes its retained arrays, filtered results, and published snapshot
([inspection.ts][inspection-publish], [retention.ts][retention-freeze]).
Keep the outer snapshot and filtered-array freezing required by that publication contract. If
`no-object-freeze` reports it, record the narrow owner exception; do not remove the freeze or claim
the rule set is clean.

The private rewrite `runtime-next` shell uses readonly phase values that are replaced atomically.
Its repeated `no-readonly` waiver comments are policy noise, not evidence that the immutable state
contract should be removed ([runtime-shell.ts][runtime-shell]).
Review the exception at the owner or rule-configuration boundary rather than weakening each type.

**Positive comparison.** TanStack Store's `ReadonlyStore` omits `setState` and `actions` from its
read surface ([store.ts][tanstack-readonly],
snapshot `78e3f862196a904d51d6bf484e7bb5ecc65cd8fe`). This is a meaningful capability boundary; it
does not make the stored value deeply immutable.

In the checked-out rules, `no-object-freeze` and `no-readonly` are review signals. The narrower
`no-redundant-readonly-wrapper` checks one duplicate spelling. None proves ownership or determines
whether an observable contract needs immutability. Keep the decision at the owner.
Verify mutation behavior at publication boundaries
([no-object-freeze](../src/rules/typescript/no-object-freeze.ts),
[no-readonly](../src/rules/typescript/no-readonly.ts),
[no-redundant-readonly-wrapper](../src/rules/typescript/no-redundant-readonly-wrapper.ts)).

## Existing proposals this guidance does not duplicate

| Existing item | Its distinct scope |
| --- | --- |
| [P02] / [P07] | Callback results and producer witnesses, not inert type layers. |
| [P08] / [P13] | Equality domains and union widening, not copy or conditional simplification. |
| [P12] | Cause preservation; unrelated to these examples. |
| [P23] / [P29] | Comparison witnesses and payload aliases; neither supports blanket copy removal. |

P06 and [SR008] still own complete boundary validation. [SR035] still owns capture and publication
semantics. [SR002]/[SR003]/[SR029] own purposeful abstraction and type relationships. These examples
extend those families; they do not create a second rule catalog.

[P02]: patterns.md#p02--callback-absence-confused-with-a-nullish-callback-result-rejected
[P06]: patterns.md#p06--a-handwritten-predicate-claims-more-than-it-checks-accepted
[P07]: patterns.md#p07--callers-choose-output-channels-without-an-input-witness-merge--typescriptno-unnecessary-type-parameters
[P08]: patterns.md#p08--serialization-is-used-as-identity-without-an-admitted-domain-guidance
[P12]: patterns.md#p12--cause-conversion-retains-only-the-first-typed-failure-guidance
[P13]: patterns.md#p13--a-type-projection-widens-an-explicitly-authored-finite-domain-deferred
[P23]: patterns.md#p23--copying-destroys-the-identity-used-for-change-detection-guidance
[P29]: patterns.md#p29--a-shallow-frozen-publication-retains-a-mutable-payload-alias-guidance
[SR002]: skill-rules.md#sr002--give-cohesive-concepts-real-boundaries-proposed
[SR003]: skill-rules.md#sr003--use-pure-composition-helpers-only-for-a-concrete-gain-proposed
[SR008]: skill-rules.md#sr008--decode-untrusted-data-once-into-its-final-model-proposed
[SR029]: skill-rules.md#sr029--preserve-input-witnessed-generic-relationships-proposed
[SR034]: skill-rules.md#sr034--use-value-ownership-rather-than-readonly-syntax-as-proof-proposed
[SR035]: skill-rules.md#sr035--capture-ownership-once-at-observable-boundaries-proposed
[SR143]: skill-rules.md#sr143--choose-algorithms-with-explicit-cost-and-eviction-proposed
[SR145]: skill-rules.md#sr145--allow-efficient-implementations-without-speculative-optimization-proposed
[SR158]: skill-rules.md#sr158--prove-behavior-through-the-actual-owner-proposed
[inspection-init]: ../../../flow-state/packages/flow-state/src/core/runtime/services/inspection.ts#L68
[inspection-clear]: ../../../flow-state/packages/flow-state/src/core/runtime/services/inspection.ts#L281
[activate-wrapper]: ../../../flow-state/packages/flow-state-rewrite/src/runtime/context-wave.ts#L774
[activate-call]: ../../../flow-state/packages/flow-state-rewrite/src/runtime/runtime.ts#L2058
[inspection-prune]: ../../../flow-state/packages/flow-state/src/core/inspection/inspection-retention.ts#L77
[inspection-snapshot]: ../../../flow-state/packages/flow-state/src/core/inspection/inspection-retention.ts#L112
[turn-plan-source]: ../../../flow-state/packages/flow-state-rewrite/src/runtime-next/turn-plan.ts#L311
[turn-plan-test]: ../../../flow-state/packages/flow-state-rewrite/src/runtime-next/test/turn-plan-owner.test.ts#L534
[inspection-publish]: ../../../flow-state/packages/flow-state/src/core/runtime/services/inspection.ts#L116
[retention-freeze]: ../../../flow-state/packages/flow-state/src/core/inspection/inspection-retention.ts#L118
[runtime-shell]: ../../../flow-state/packages/flow-state-rewrite/src/runtime-next/runtime-shell.ts#L7
[tanstack-readonly]: ../../../flow-state/codebases/tanstack-store/packages/store/src/store.ts#L59
[invoke-config]: ../../../flow-state/packages/flow-state/src/descriptors/config-copy.ts#L57
[invoke-normalization]: ../../../flow-state/packages/flow-state/src/core/machines/flow-paths.ts#L736
