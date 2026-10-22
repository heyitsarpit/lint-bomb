# Proposed lint rules

**Retained work: three accepted changes, one proposed change, and one needing a decision.**
**Five source recommendations feed these prescriptions; the other 166 are [REJECTED] as additional lint work.**
The three accepted changes are implemented and tested. The proposed and held changes remain unimplemented.
Configuration and shipped rule names are documented in [README.md](../README.md#admission-application-state-and-trusted-models).

Start with the prescription. Add a detector only when its evidence justifies that prescription.
Keep related patterns under one family. Share recognition code where detector cases overlap.
Reject recognizers that require guessing domain intent or add a rule for one narrow API example.

[REJECTED] means no additional lint work from that recommendation. It does not remove existing rules
or reject the underlying engineering advice. Decision-model guidance and behavior proofs remain
useful.
The [source catalog](skill-rules.md) preserves all 171 recommendations and their before/after
sketches.
The older [lint extraction](skill-lint-rules.md) is historical; this file supersedes its selections.

## Retained prescriptions

| Core prescription                                            | Selected changes                                                                   | Status                                      |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------- | ------------------------------------------- |
| Schema owns untrusted admission.                             | SR008/SR010: implemented admission policy in `no-unknown`.                         | [ACCEPTED]                                  |
| Effect describes work that must run.                         | SR040: shared eager-mutation recognition. Add a bounded discarded-Effect detector. | Timing [NEEDS DECISION]; discard [PROPOSED] |
| An owning Service Layer allocates mutable application state. | SR095: implemented `no-module-level-mutable-state`.                                | [ACCEPTED]                                  |
| Declared tagged models own trusted closed variants.          | SR025: implemented configured two-state tagged-model extension.                    | [ACCEPTED]                                  |

Each detector below has a target, correction, message, implementation boundary and acceptance cases.
The discarded-Effect detector remains [PROPOSED]. Captured-mutation expansion is [NEEDS DECISION].
Do not implement either without its remaining decision; existing rule behavior is unchanged.
Messages state the observed violation and prescribe the relevant primitive.
They must not claim schema completeness, lifecycle correctness or atomicity from syntax alone.
Examples target installed Effect 4.0.5.

### Schema owns untrusted admission [ACCEPTED]

Sources: [SR008](skill-rules.md#sr008--decode-untrusted-data-once-into-its-final-model-proposed), [SR010](skill-rules.md#sr010--do-not-confuse-representation-guards-with-complete-validation-proposed).

**Target**

```ts
import { Predicate } from "effect";

type Profile = { username: string; roles: string[] };
const isProfile = (value: unknown): value is Profile =>
  Predicate.isObject(value) && "username" in value;
```

**Corrected**

```ts
import { Schema } from "effect";

const Profile = Schema.Struct({
  username: Schema.String,
  roles: Schema.Array(Schema.String),
});

const decodeProfile = Schema.decodeUnknownResult(Profile);
```

**Message**

This configured admission function manually asserts a domain type from unknown input.
Define the admission contract with Schema and use its decoder.

**Detector and implementation**

1. Apply only to explicitly configured admission files or roots. Do not infer ingress from function
   names.
2. Visit function signatures with a `TSTypePredicate` return and an explicit `unknown` or `any`
   parameter.
3. Resolve the predicate identifier to that same parameter binding. Exclude unrelated parameters and
   `this` predicates.
4. Allow direct `Schema.is(S)(value)` delegation and stable aliases of `Schema.is(S)`.
   Allow a one-statement assertion delegating to `Schema.asserts(S, value)` on the same binding.
   Resolve Schema imports and bindings; accept only supported wrappers without extra admission
   logic.
   Narrowing already admitted values is outside this explicit unknown/any detector.
5. Report the handwritten admission claim. Provide an explicit option to omit `any` predicates when
   `no-explicit-any` already reports them; do not assume access to another rule's configuration.

Implemented in `no-unknown` using `admissionRoots`, `admissionFiles` and
`reportAnyAdmissionPredicates`. The existing `sourceRoots` filter still applies.
No standalone admission rule was added; unconfigured guards preserve their existing behavior.
Use lexical bindings and explicit syntax; inferred input types and cross-file delegation are outside
this slice.

The diagnostic enforces Schema ownership. It cannot prove that a handwritten guard is incomplete.
It also cannot prove complete schemas, relational checks, once-only decoding or coverage of every
ingress.
A complete manual validator still violates this configured policy unless explicitly exempted.
No automatic rewrite: decoder error channels and caller contracts require a deliberate change.

**Required acceptance cases**

- Report same-parameter handwritten claims from explicit `unknown`/`any` in configured admission
  files.
- Allow equivalent code outside that scope, trusted-data narrowing, and Schema-derived guards.
- Check import aliases, shadowing, wrapped predicates and documented delegation forms.
- Avoid duplicate `any` diagnostics; leave inferred and unresolved imported claims outside the
  promised coverage.
- Compile decoder replacements and test invalid nested data through the real admission owner.
  Rule fixtures alone do not prove complete validation.

### Effect describes work that must run

#### Defer captured mutation [NEEDS DECISION]

The user questioned this prescription. The extension is on hold.
Captured mutation may be intentional eager work; syntax cannot choose its timing contract.
The detector and examples below are retained for that decision, not authorized implementation.

Source: [SR040](skill-rules.md#sr040--distinguish-eager-values-execution-time-actions-and-lazy-construction-proposed). SR090's captured-mutation subset reuses this family; its broader law adds no rule.

**Target**

```ts
import { Effect } from "effect";

const makeRegistry = () => {
  const memberIds = new Set<string>();
  const register = (id: string) => {
    memberIds.add(id);
    return Effect.void;
  };

  return { register };
};
```

**Corrected**

```ts
import { Effect } from "effect";

const makeRegistry = () => {
  const memberIds = new Set<string>();

  const register = (id: string) =>
    Effect.sync(() => {
      memberIds.add(id);
    });

  return { register };
};
```

**Message**

This captured collection is mutated while constructing the Effect. Defer the mutation with
Effect.sync.
Use Effect.suspend when execution must select or construct another Effect; keep local builders
local.

**Detector and implementation**

1. Establish an Effect-returning function from an explicit resolved Effect type or an audited table
   of Effect-returning API symbols and call shapes, shared with the discard detector.
   Replace the current blanket namespace-call inference; `Effect.isEffect` and `Effect.runSync`
   must not establish an Effect return. Include one-argument `Effect.succeed(value)` as return evidence
   and recognize constants such as `Effect.void` separately, regardless of discard-diagnostic coverage.
2. Resolve a mutator receiver to a captured binding with a directly evidenced native collection
   initializer.
   Support unshadowed `new Map`, `new Set`, array literals and documented stable local aliases.
3. Match Map `set/delete/clear`, Set `add/delete/clear`, and native array mutators.
   Array mutators include `push/pop/shift/unshift/splice/sort/reverse/fill/copyWithin`.
4. Track actual evaluation positions. Arguments to `Effect.succeed` are eager.
   Supported callbacks of `Effect.sync`, `Effect.suspend` and generator bodies run during execution.
   Do not classify every callback passed to an Effect namespace function as deferred.
5. Share recognition between `no-stateful-effect-construction` and
   `no-eager-stateful-effect-succeed`.
   Give each occurrence one timing diagnostic; retain separate lifetime diagnostics when
   independently justified.

The current plugin exposes AST and lexical scopes, not a TypeScript checker.
Require native receiver evidence; a method named `set` or an annotation alone does not establish
mutation.
Unknown helpers, imported receivers, mutable aliases and custom wrappers remain outside this first
slice.
Check execution position before skipping nested functions; an immediately invoked callback executes
eagerly.
Allow private construction-local builders and explicit exceptions for intentional eager
reservations.
No automatic rewrite: deferral can change return values, exception timing and admission ordering.

**Required acceptance cases**

- Report captured native mutators before an Effect return and inside eager `Effect.succeed`
  arguments. Include mutations before `return Effect.succeed(value)` as an explicit fixture.
- Allow execution-deferred mutation, local builders, immutable/persistent `.set` operations and
  shadowed constructors.
- Cover aliases, nested closures, immediately invoked functions and computed literal method names.
- Check unsupported callbacks do not silently gain a deferred classification; prevent duplicate
  timing diagnostics.
- Prove construction/discard leaves state unchanged, while execution performs the mutation.
  Also verify repeated execution and preserved return/error behavior.

#### Consume known lazy Effects [PROPOSED]

Source: SR040's construction/execution distinction and the narrowed Effect-only case of
[P11](patterns.md#p11--a-consequential-effect-result-or-exit-is-discarded-deferred).
This does not reopen broad must-use checks for arbitrary Effect, Result or Exit values.

**Target**

```ts
import { Effect, Queue } from "effect";

const publish = (queue: Queue.Queue<string>, message: string) =>
  Effect.gen(function* () {
    Queue.offer(queue, message);
  });
```

**Corrected**

```ts
import { Effect, Queue } from "effect";

const publish = (queue: Queue.Queue<string>, message: string) =>
  Effect.gen(function* () {
    yield* Queue.offer(queue, message);
  });
```

**Message**

This recognized lazy Effect is constructed and discarded. Inside an Effect generator, use yield*
to execute it. Otherwise return or compose it into the Effect that will run.
Run it directly only at an approved host boundary.

**Detector and implementation**

1. Apply to configured production source. Exclude test files and explicit construction-probe exceptions.
2. Visit `ExpressionStatement` calls, including calls discarded through unary `void`.
   Resolve namespace-member calls, imported namespace bindings, lexical shadowing and stable namespace aliases.
   Named function imports and extracted method aliases are outside this first slice.
3. Match only a version-checked table of lazy Effect-returning symbols and call forms.
   Begin with Effect `sync/suspend/gen/sleep/fail/log`, Ref `set/update`, Queue `offer`, and Deferred `succeed`.
   Use exact supported data-first arities from the declarations, with explicit variadic exceptions.
   Do not classify `Effect.map(f)` as an Effect or accept arbitrary extra arguments.
4. Allow returned, assigned, yielded, passed and composed descriptors.
   Do not classify calls such as `Effect.runSync`, `Effect.isEffect`, or an arbitrary application `save` by name.
5. Add `no-discarded-effect` with shared import recognition. Do not extend the eager-mutation rule's
   message: deferring work and consuming a lazy computation require different corrections.

AST and lexical binding evidence suffice for the supported direct forms.
There is no inferred-type, cross-file application-call or arbitrary `.pipe` analysis in this slice.
A temporary RuleTester prototype passed ten reported cases and ten allowed counterexamples.
Those fixtures establish recognizer feasibility, not recurring corpus prevalence or full production readiness.
Native unused-expression checks allow call expressions; Promise rules do not establish consumption of cold Effects.
Keep the operation table pinned to the consuming Effect version, including overloads and evaluation semantics.
No automatic fix: inserting `yield*`, returning a value or composing work can change the surrounding API.

**Required acceptance cases**

- Report direct discarded known Effects, including missing `yield*` inside a generator and `void` discards.
- Cover namespace aliases, namespace imports from deep modules, literal computed members and shadowing.
  Named function imports and extracted method aliases remain documented gaps.
- Allow retained Effects-as-data, host runners, non-Effect API results, data-last partial applications and test probes.
- Reject unsupported spread/overload shapes from the detector's claims; do not guess unknown application results.
- Exercise the corrected generator to prove the operation executes, preserving its result and failure behavior.

### An owning Service Layer allocates mutable application state [ACCEPTED]

Source: [SR095](skill-rules.md#sr095--keep-state-transitions-and-lifetimes-under-explicit-owners-proposed).

**Target**

```ts
import { Effect } from "effect";

const memberIds = new Set<string>();
export const register = (id: string) =>
  Effect.sync(() => {
    memberIds.add(id);
  });
```

**Corrected**

```ts
import { Context, Effect, Layer } from "effect";

export class MemberRegistry extends Context.Service<
  MemberRegistry,
  { register: (id: string) => Effect.Effect<void> }
>()("app/MemberRegistry") {
  static layer = Layer.effect(
    MemberRegistry,
    Effect.sync(() => {
      const memberIds = new Set<string>();

      const register = (id: string) =>
        Effect.sync(() => {
          memberIds.add(id);
        });

      return MemberRegistry.of({ register });
    }),
  );
}
```

**Message**

This module-level state is mutated by application operations. Allocate it inside its owning Service Layer
and expose domain operations.

**Detector and implementation**

1. Apply only to configured application source. Host singleton exceptions must be explicit.
2. Collect module-scope `let` bindings and directly evidenced native Map, Set and array allocations.
   Resolve references by lexical binding; exclude shadowed constructors and unrelated persistent
   collections.
3. Report post-initialization assignments or updates from function bodies to module `let` bindings.
   Report post-initialization collection mutators, indexed writes and array `length` writes
   through resolved module bindings. Allow top-level initialization-only table construction.
4. Exclude initialization-only table construction, read-only lookup tables and construction-local
   builders.
   Allow Service identities and lazy Layer descriptions; neither alone is mutable application
   storage.
5. Allocate no global analysis state across files. Share native collection recognition with the
   timing family.
   Helper-created state, opaque escapes, static fields and unresolved aliases remain review
   obligations.

Implemented configuration: `sourceRoots` or exact `applicationFiles` opt in;
`allowedFiles` and `allowedDirectories` exempt host owners. No inclusion means no analysis.
Direct module bindings and stable local aliases are supported; block-scoped storage,
destructuring writes, iteration bindings and helper-created storage remain outside this slice.

The rule proves the binding's module location and supported writes, not the intended sharing policy.
A single process-owned instance can be legitimate at an explicitly configured host boundary.
Allocating inside a Layer still requires sharing, isolation and cleanup proofs.
No automatic rewrite: service identity, operations and provisioning belong to the application
contract.

**Required acceptance cases**

- Report private and exported module bindings mutated by application functions, even inside
  `Effect.sync`.
- Cover scalar updates, Map/Set/array mutators, indexed writes and array `length` writes.
- Allow initialization-only tables, Layer-local allocation, local builders and configured host
  exceptions.
- Check binding aliases and shadowing; document unsupported helper allocations and escapes without
  claiming coverage.
- Prove independent Layer builds isolate state and intended shared consumers share it.
  Test finalization only where the owned state also owns resources or temporal work.

### Declared tagged models own trusted closed variants [ACCEPTED]

Source: [SR025](skill-rules.md#sr025--use-owned-tagged-models-for-closed-internal-and-wire-variants-proposed).
Extend `prefer-effect-native-tagged-types`; do not create a second tagged-union rule.
This is the existing model convention applied consistently, not a claim that handwritten unions are unsafe.

**Target**

```ts
type Connection =
  | { _tag: "Connected"; socketId: string }
  | { _tag: "Disconnected"; reason: string };
```

**Corrected**

```ts
import { Data } from "effect";

type Connection = Data.TaggedEnum<{
  Connected: { socketId: string };
  Disconnected: { reason: string };
}>;

const Connection = Data.taggedEnum<Connection>();
const connected = Connection.Connected({ socketId: "socket-1" });
```

**Message**

`{{name}}` uses a handwritten closed tagged union. Define it with `Data.TaggedEnum` and construct
variants with `Data.taggedEnum` to follow the project's model convention.

**Detector and implementation**

1. Add explicit trusted-model file/root configuration and precise exclusions to the existing rule.
   Keep Schema-owned and external wire models outside that policy scope.
2. Reuse the existing file-local alias, union and literal `_tag` recognizer.
   Apply its distinct-tag threshold of two or more only within configured trusted-model scope.
3. Preserve the existing Result-like classification for success/failure pairs.
   In configured trusted files, bypass the current `isSemanticProjectionAlias` name-based early exit.
   Use explicit exclusions for actual wire types; `Wire`, `Cause` or `Projection` substrings grant no exemption.
   Preserve legacy behavior outside the newly configured scope.
4. Allow the same two-state union outside configured trusted scope.
   Unsupported imported, generic and non-`_tag` variants remain outside this extension.
5. Reuse the existing tagged-model diagnostic family. No automatic rewrite: constructors and consumers
   may need coordinated updates even when the shape stays equivalent.

Implemented configuration: `modelRoots`, exact `modelFiles`, and exact `excludedFiles`.
Exclusions take precedence for the new extension; legacy three-state behavior remains.
The three-state recognizer and lexical type-alias resolution supply the AST mechanism.
The extra work is explicit scope configuration and two-state fixtures, not inferred domain intent.
Schema owns untrusted validation; Data owns this configured trusted construction convention.
Neither selecting Data nor passing this rule proves exhaustive behavior, equality or runtime validation.

**Required acceptance cases**

- Report two distinct literal tags in configured trusted-model files; preserve existing three-state coverage.
- Allow the same pair outside that scope and excluded wire files; preserve Schema-derived types.
- Preserve Result-like pairs, alias shadowing and duplicate-tag handling from the existing recognizer.
- Verify imported and unsupported models are not guessed from their names.
- Compile constructors and real consumers; retain compiler exhaustiveness checks separately.

## Rejected as additional lint work

Every row below is **[REJECTED]**. Existing rules remain in place.
“Reuse” identifies existing narrow enforcement, not proof of the whole recommendation.
SR025 is retained above as a configured policy extension. SR068 remains rejected as a narrow extra rule.
No new finite-concurrency, cancellation-forwarding or production-cleanup rule is selected.
SR041's nested Effects remain rejected: returning work as data does not prove missing execution.

| Source recommendation                                                                                                                                                                     | Status     | Reason                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------ |
| [SR001](skill-rules.md#sr001--choose-effect-for-an-owned-semantic-responsibility-proposed) — Choose Effect for an owned semantic responsibility                                           | [REJECTED] | Architecture chooses when Effect provides a useful execution obligation.                                     |
| [SR002](skill-rules.md#sr002--give-cohesive-concepts-real-boundaries-proposed) — Give cohesive concepts real boundaries                                                                   | [REJECTED] | Cohesion cannot be inferred from helper size or call count.                                                  |
| [SR003](skill-rules.md#sr003--use-pure-composition-helpers-only-for-a-concrete-gain-proposed) — Use pure composition helpers only for a concrete gain                                     | [REJECTED] | One-use composition can be valid; existing simplification checks cover their own forms.                      |
| [SR004](skill-rules.md#sr004--return-complete-phase-values-proposed) — Return complete phase values                                                                                       | [REJECTED] | Complete preparation and rollback ownership require owner-level proofs.                                      |
| [SR005](skill-rules.md#sr005--stage-greenfield-construction-by-ownership-and-contract-proposed) — Stage greenfield construction by ownership and contract                                 | [REJECTED] | Construction phases depend on the module contract.                                                           |
| [SR006](skill-rules.md#sr006--verify-exact-effect-prescriptions-against-the-consuming-version-proposed) — Verify exact Effect prescriptions against the consuming version                 | [REJECTED] | Compiler and version checks own exact API availability; no additional custom lint.                           |
| [SR007](skill-rules.md#sr007--preserve-useful-types-and-local-exceptions-when-applying-lint-proposed) — Preserve useful types and local exceptions when applying lint                     | [REJECTED] | Lint exception quality requires review; passing checks does not prove useful types.                          |
| [SR009](skill-rules.md#sr009--report-invalid-states-at-the-earliest-sound-boundary-proposed) — Report invalid states at the earliest sound boundary                                       | [REJECTED] | Available facts determine the earliest sound rejection point.                                                |
| [SR011](skill-rules.md#sr011--separate-nominal-identity-from-runtime-validity-proposed) — Separate nominal identity from runtime validity                                                 | [REJECTED] | Brand provenance and runtime validity require admission and type proofs.                                     |
| [SR012](skill-rules.md#sr012--keep-relational-validation-in-the-admission-owner-proposed) — Keep relational validation in the admission owner                                             | [REJECTED] | The domain determines which relationships Schema must validate.                                              |
| [SR013](skill-rules.md#sr013--reuse-schema-shape-only-across-related-contracts-proposed) — Reuse schema shape only across related contracts                                               | [REJECTED] | Schema derivation cannot establish that two contracts are semantically related.                              |
| [SR014](skill-rules.md#sr014--preserve-codec-directions-and-required-services-proposed) — Preserve codec directions and required services                                                 | [REJECTED] | Use compiler checks for codec directions and integration proofs for context.                                 |
| [SR015](skill-rules.md#sr015--represent-absence-without-collapsing-meaningful-values-proposed) — Represent absence without collapsing meaningful values                                   | [REJECTED] | Reuse nullish-contract checks; preserving meaningful absent and present values needs tests.                  |
| [SR016](skill-rules.md#sr016--normalize-encoded-optionality-into-required-domain-fields-proposed) — Normalize encoded optionality into required domain fields                             | [REJECTED] | Reuse optional-property checks; wire-to-domain normalization depends on the protocol.                        |
| [SR017](skill-rules.md#sr017--distinguish-decoding-defaults-from-constructor-defaults-proposed) — Distinguish decoding defaults from constructor defaults                                 | [REJECTED] | Default semantics require an explicit construction and decoding contract.                                    |
| [SR018](skill-rules.md#sr018--choose-validation-accumulation-and-phase-order-explicitly-proposed) — Choose validation accumulation and phase order explicitly                             | [REJECTED] | Fail-fast versus accumulation is a validation-policy decision.                                               |
| [SR019](skill-rules.md#sr019--bind-contextual-admission-to-a-stable-explicit-context-proposed) — Bind contextual admission to a stable explicit context                                   | [REJECTED] | Stable admission context requires an owner and temporal proofs.                                              |
| [SR020](skill-rules.md#sr020--keep-representations-and-cross-module-invariants-coherent-proposed) — Keep representations and cross-module invariants coherent                             | [REJECTED] | Similar representations do not establish duplicate authority.                                                |
| [SR021](skill-rules.md#sr021--use-representations-that-establish-collection-guarantees-proposed) — Use representations that establish collection guarantees                               | [REJECTED] | Reuse dictionary/type checks; ordering and uniqueness guarantees need the chosen model.                      |
| [SR022](skill-rules.md#sr022--represent-non-emptiness-or-handle-missing-lookups-proposed) — Represent non-emptiness or handle missing lookups                                             | [REJECTED] | Reuse indexed-access and type checks; required non-emptiness is domain-specific.                             |
| [SR023](skill-rules.md#sr023--use-property-membership-when-presence-differs-from-value-proposed) — Use property membership when presence differs from value                               | [REJECTED] | Membership and value checks express different valid presence contracts.                                      |
| [SR024](skill-rules.md#sr024--choose-numeric-representation-and-bounds-for-the-domain-proposed) — Choose numeric representation and bounds for the domain                                 | [REJECTED] | Valid numeric units, ranges and representations come from domain requirements.                               |
| [SR026](skill-rules.md#sr026--handle-closed-unions-exhaustively-and-partial-matches-explicitly-proposed) — Handle closed unions exhaustively and partial matches explicitly               | [REJECTED] | Reuse existing tagged-model and compiler exhaustiveness checks.                                              |
| [SR027](skill-rules.md#sr027--derive-tagged-variant-helper-types-from-their-owner-proposed) — Derive tagged-variant helper types from their owner                                         | [REJECTED] | Owner-derived helper types are design guidance, not a new syntax restriction.                                |
| [SR028](skill-rules.md#sr028--keep-success-error-and-requirement-channels-honest-proposed) — Keep success, error and requirement channels honest                                          | [REJECTED] | Compiler and consumer proofs own success, error and requirement-channel relationships.                       |
| [SR029](skill-rules.md#sr029--preserve-input-witnessed-generic-relationships-proposed) — Preserve input-witnessed generic relationships                                                   | [REJECTED] | Generic input/output correlation requires type proofs.                                                       |
| [SR030](skill-rules.md#sr030--prevent-secondary-parameters-from-widening-primary-inference-proposed) — Prevent secondary parameters from widening primary inference                       | [REJECTED] | Primary inference authority depends on the API's generic contract.                                           |
| [SR031](skill-rules.md#sr031--keep-declaration-reflection-inside-its-typed-owner-proposed) — Keep declaration reflection inside its typed owner                                           | [REJECTED] | Reflection ownership and generic inference require type-level evidence.                                      |
| [SR032](skill-rules.md#sr032--infer-implementation-returns-without-erasing-public-contracts-proposed) — Infer implementation returns without erasing public contracts                     | [REJECTED] | Reuse inferred-return checks; preserve intentional public contracts.                                         |
| [SR033](skill-rules.md#sr033--do-not-ship-placeholders-or-treat-casts-as-validation-proposed) — Do not ship placeholders or treat casts as validation                                     | [REJECTED] | Reuse assertion checks. A cast does not establish untrusted admission; placeholder bans are separate policy. |
| [SR034](skill-rules.md#sr034--use-value-ownership-rather-than-readonly-syntax-as-proof-proposed) — Use value ownership rather than readonly syntax as proof                               | [REJECTED] | Reuse readonly/freeze policy checks; they cannot prove value ownership.                                      |
| [SR035](skill-rules.md#sr035--capture-ownership-once-at-observable-boundaries-proposed) — Capture ownership once at observable boundaries                                                 | [REJECTED] | Copy depth and the observable ownership boundary require mutation-isolation proofs.                          |
| [SR036](skill-rules.md#sr036--choose-equality-from-the-actual-valueidentity-contract-proposed) — Choose equality from the actual value/identity contract                                  | [REJECTED] | Value versus identity equality is a domain decision.                                                         |
| [SR037](skill-rules.md#sr037--use-identity-memoization-only-with-stable-inputs-proposed) — Use identity memoization only with stable inputs                                               | [REJECTED] | Memoization correctness depends on stable identity and input ownership.                                      |
| [SR038](skill-rules.md#sr038--separate-snapshot-values-from-controller-identity-proposed) — Separate snapshot values from controller identity                                             | [REJECTED] | Snapshot and controller responsibilities require API and lifecycle design.                                   |
| [SR039](skill-rules.md#sr039--derive-redundant-views-and-snapshot-facts-from-one-owner-proposed) — Derive redundant views and snapshot facts from one owner                               | [REJECTED] | Similar views do not prove that one is redundant authority.                                                  |
| [SR041](skill-rules.md#sr041--keep-effect-mapping-pure-and-flatten-effectful-continuation-proposed) — Keep Effect mapping pure and flatten effectful continuation                         | [REJECTED] | Returning Effects as data can be intentional; do not infer executable continuation from nesting.             |
| [SR042](skill-rules.md#sr042--use-native-outcome-composition-without-erasing-policy-proposed) — Use native outcome composition without erasing policy                                     | [REJECTED] | Outcome composition cannot choose which failures the domain should recover.                                  |
| [SR043](skill-rules.md#sr043--use-terminal-generator-branches-correctly-proposed) — Use terminal generator branches correctly                                                             | [REJECTED] | Terminal branches and inferred channels require compiler and execution checks.                               |
| [SR044](skill-rules.md#sr044--normalize-throwing-foreign-apis-at-one-adapter-proposed) — Normalize throwing foreign APIs at one adapter                                                   | [REJECTED] | Throwing behavior and adapter ownership require a foreign API contract.                                      |
| [SR045](skill-rules.md#sr045--forward-cancellation-through-promise-adapters-proposed) — Forward cancellation through Promise adapters                                                     | [REJECTED] | Cancellation-forwarding lint was declined; verify adapter outcome behavior.                                  |
| [SR046](skill-rules.md#sr046--restrict-native-trycatch-to-justified-host-or-foreign-boundaries-proposed) — Restrict native try/catch to justified host or foreign boundaries              | [REJECTED] | Reuse configured raw-try/catch checks; foreign-boundary justification remains review.                        |
| [SR047](skill-rules.md#sr047--own-one-shot-callback-settlement-and-registration-proposed) — Own one-shot callback settlement and registration                                             | [REJECTED] | Callback registration, settlement and cleanup require adversarial adapter tests.                             |
| [SR048](skill-rules.md#sr048--give-multi-emission-callbacks-a-scoped-bounded-bridge-proposed) — Give multi-emission callbacks a scoped bounded bridge                                     | [REJECTED] | A callback's emission and lifetime contract determines its bridge.                                           |
| [SR049](skill-rules.md#sr049--translate-host-protocols-once-at-the-owning-adapter-proposed) — Translate host protocols once at the owning adapter                                         | [REJECTED] | HTTP status, body and interruption policies require host-contract tests.                                     |
| [SR050](skill-rules.md#sr050--execute-effects-only-at-approved-runtime-edges-proposed) — Execute Effects only at approved runtime edges                                                   | [REJECTED] | Reuse configured Effect-runner placement checks.                                                             |
| [SR051](skill-rules.md#sr051--use-a-runner-whose-completion-contract-matches-the-boundary-proposed) — Use a runner whose completion contract matches the boundary                         | [REJECTED] | The host's synchronous or asynchronous completion contract chooses the runner.                               |
| [SR052](skill-rules.md#sr052--make-effect-function-wrappers-purposeful-proposed) — Make Effect function wrappers purposeful                                                               | [REJECTED] | Tracing and operation boundaries determine whether an Effect function wrapper adds value.                    |
| [SR053](skill-rules.md#sr053--short-circuit-phase-failures-before-later-effects-proposed) — Short-circuit phase failures before later effects                                             | [REJECTED] | Phase ordering and failure short-circuiting need execution proofs.                                           |
| [SR054](skill-rules.md#sr054--define-explicit-domain-outcomes-and-preserve-cause-distinctions-proposed) — Define explicit domain outcomes and preserve Cause distinctions                 | [REJECTED] | Domain outcomes determine which distinctions must survive.                                                   |
| [SR055](skill-rules.md#sr055--recover-from-the-intended-failure-lane-proposed) — Recover from the intended failure lane                                                                   | [REJECTED] | Broad recovery can be intentional; reuse scoped tagged-handler checks.                                       |
| [SR056](skill-rules.md#sr056--preserve-structured-failure-evidence-through-internal-boundaries-proposed) — Preserve structured failure evidence through internal boundaries               | [REJECTED] | Required error evidence and permitted rendering depend on the boundary contract.                             |
| [SR057](skill-rules.md#sr057--preserve-ordered-cleanup-outcomes-proposed) — Preserve ordered cleanup outcomes                                                                             | [REJECTED] | Ordered cleanup evidence requires failure-lane and lifecycle proofs.                                         |
| [SR058](skill-rules.md#sr058--own-canonical-failure-construction-proposed) — Own canonical failure construction                                                                           | [REJECTED] | Reuse project-configured diagnostic checks; no portable canonical-error authority can be inferred.           |
| [SR059](skill-rules.md#sr059--separate-expected-failure-defect-interruption-and-cleanup-truth-proposed) — Separate expected failure, defect, interruption and cleanup truth               | [REJECTED] | Reuse defect-shape checks; syntax cannot classify a domain failure as expected.                              |
| [SR060](skill-rules.md#sr060--express-time-and-retries-through-bounded-explicit-policy-proposed) — Express time and retries through bounded explicit policy                               | [REJECTED] | Retry safety, progress and time bounds require policy and owner proofs.                                      |
| [SR061](skill-rules.md#sr061--choose-timeout-and-absence-outcomes-as-domain-contracts-proposed) — Choose timeout and absence outcomes as domain contracts                                 | [REJECTED] | Timeout versus absence is a domain outcome decision.                                                         |
| [SR062](skill-rules.md#sr062--choose-first-success-versus-first-completion-deliberately-proposed) — Choose first success versus first completion deliberately                             | [REJECTED] | First success and first completion are both valid race contracts.                                            |
| [SR063](skill-rules.md#sr063--use-safe-time-parsing-and-preserve-units-and-calendar-semantics-proposed) — Use safe time parsing and preserve units and calendar semantics                 | [REJECTED] | Reuse numeric-duration checks; parsing validity and calendar semantics require tests.                        |
| [SR064](skill-rules.md#sr064--expose-small-domain-policies-rather-than-raw-machinery-proposed) — Expose small domain policies rather than raw machinery                                   | [REJECTED] | Reuse public-infrastructure checks; the smallest sufficient policy API requires review.                      |
| [SR065](skill-rules.md#sr065--inject-capabilities-rather-than-operation-payloads-proposed) — Inject capabilities rather than operation payloads                                           | [REJECTED] | Capability versus operation payload is an architectural boundary decision.                                   |
| [SR066](skill-rules.md#sr066--keep-service-requirements-cohesive-and-stable-dependencies-captured-proposed) — Keep service requirements cohesive and stable dependencies captured         | [REJECTED] | Cohesive service requirements and stable dependency capture require design review.                           |
| [SR067](skill-rules.md#sr067--keep-service-requirements-honest-and-optionality-intentional-proposed) — Keep service requirements honest and optionality intentional                       | [REJECTED] | Whether a service is optional depends on the capability contract.                                            |
| [SR068](skill-rules.md#sr068--give-unrelated-services-distinct-runtime-identities-proposed) — Give unrelated services distinct runtime identities                                         | [REJECTED] | Reject the extra duplicate-key rule for this build; a local literal check is feasible but narrow.            |
| [SR069](skill-rules.md#sr069--do-not-bypass-typed-context-construction-and-access-proposed) — Do not bypass typed Context construction and access                                         | [REJECTED] | Reuse existing Context API checks; they do not prove all typed-access guarantees.                            |
| [SR070](skill-rules.md#sr070--choose-layer-construction-by-actual-acquisition-semantics-proposed) — Choose Layer construction by actual acquisition semantics                             | [REJECTED] | Reuse scope checks; actual Layer acquisition and release semantics require owner tests.                      |
| [SR071](skill-rules.md#sr071--keep-implementation-layers-private-and-lifetime-correct-proposed) — Keep implementation Layers private and lifetime-correct                                 | [REJECTED] | Layer visibility and lifetime correctness require API and cleanup proofs.                                    |
| [SR072](skill-rules.md#sr072--wire-layer-dependencies-with-provisioning-rather-than-sibling-merging-proposed) — Wire Layer dependencies with provisioning rather than sibling merging     | [REJECTED] | Use compiler requirement-channel checks; merge can be valid before outer provisioning.                       |
| [SR073](skill-rules.md#sr073--make-layer-sharing-and-isolation-explicit-proposed) — Make Layer sharing and isolation explicit                                                             | [REJECTED] | Shared and fresh Layers are both valid; the application's sharing contract decides.                          |
| [SR074](skill-rules.md#sr074--decode-configuration-and-redact-secrets-at-construction-proposed) — Decode configuration and redact secrets at construction                                 | [REJECTED] | Reuse configured environment checks; schema completeness and redaction require review.                       |
| [SR075](skill-rules.md#sr075--do-not-hide-invalid-configuration-with-a-broad-fallback-proposed) — Do not hide invalid configuration with a broad fallback                                 | [REJECTED] | A configuration fallback can be contractual; syntax cannot choose its policy.                                |
| [SR076](skill-rules.md#sr076--keep-secrets-redacted-until-the-foreign-boundary-proposed) — Keep secrets redacted until the foreign boundary                                               | [REJECTED] | An unwrap-placement ban does not establish secret-flow safety.                                               |
| [SR077](skill-rules.md#sr077--keep-host-io-behind-replaceable-services-proposed) — Keep host I/O behind replaceable services                                                              | [REJECTED] | Reuse configured environment, runner and import checks; capability replacement needs integration tests.      |
| [SR078](skill-rules.md#sr078--keep-observability-contextual-bounded-and-separate-from-domain-values-proposed) — Keep observability contextual, bounded and separate from domain values    | [REJECTED] | Observability cardinality and evidence separation require application-specific limits and tests.             |
| [SR079](skill-rules.md#sr079--assign-one-reachable-resource-owner-and-release-path-proposed) — Assign one reachable resource owner and release path                                       | [REJECTED] | Reuse scope and runner checks; resource reachability and single ownership need proofs.                       |
| [SR080](skill-rules.md#sr080--bracket-single-use-resources-and-distinguish-unconditional-cleanup-proposed) — Bracket single-use resources and distinguish unconditional cleanup           | [REJECTED] | Reuse acquisition checks; operation-local versus owner-scoped cleanup depends on consumption.                |
| [SR081](skill-rules.md#sr081--refresh-resources-under-an-explicit-replacement-contract-proposed) — Refresh resources under an explicit replacement contract                               | [REJECTED] | Replacement success, failure and cleanup semantics need lifecycle tests.                                     |
| [SR082](skill-rules.md#sr082--use-one-disposed-host-runtime-rather-than-nested-runners-proposed) — Use one disposed host runtime rather than nested runners                               | [REJECTED] | Reuse host-runner restrictions; runtime disposal still needs host proofs.                                    |
| [SR083](skill-rules.md#sr083--attach-fibers-to-the-lifetime-that-actually-owns-them-proposed) — Attach fibers to the lifetime that actually owns them                                     | [REJECTED] | Reuse unsafe-fiber checks; choosing the correct child lifetime needs review.                                 |
| [SR084](skill-rules.md#sr084--terminate-child-ownership-and-retention-promptly-proposed) — Terminate child ownership and retention promptly                                               | [REJECTED] | Reuse narrow fiber checks; prompt termination and retention need temporal proofs.                            |
| [SR085](skill-rules.md#sr085--distinguish-waiting-for-outcomes-from-propagating-failures-proposed) — Distinguish waiting for outcomes from propagating failures                           | [REJECTED] | Waiting for a child outcome and propagating its failure are both valid policies.                             |
| [SR086](skill-rules.md#sr086--own-cache-identity-capacity-error-retention-and-eviction-release-proposed) — Own cache identity, capacity, error retention and eviction release             | [REJECTED] | Cache identity, eviction and release depend on the resource contract.                                        |
| [SR087](skill-rules.md#sr087--choose-caches-and-pools-by-resource-lifetime-and-failure-policy-proposed) — Choose caches and pools by resource lifetime and failure policy                 | [REJECTED] | Cache versus pool is a resource-lifetime decision.                                                           |
| [SR088](skill-rules.md#sr088--use-reference-counted-keyed-ownership-only-for-active-use-sharing-proposed) — Use reference-counted keyed ownership only for active-use sharing             | [REJECTED] | Reference-counted sharing requires active-use ownership proofs.                                              |
| [SR089](skill-rules.md#sr089--attach-resource-lifetime-to-actual-consumption-proposed) — Attach resource lifetime to actual consumption                                                   | [REJECTED] | Reuse scope restrictions; actual resource consumption must remain within its lifetime.                       |
| [SR090](skill-rules.md#sr090--claim-work-only-when-the-effect-executes-proposed) — Claim work only when the Effect executes                                                               | [REJECTED] | Merge only the captured-mutation detector into SR040; claiming work generally needs owner proofs.            |
| [SR091](skill-rules.md#sr091--give-shared-bootstrap-an-owner-lifetime-proposed) — Give shared bootstrap an owner lifetime                                                                 | [REJECTED] | Shared bootstrap ownership and waiter cancellation require temporal proofs.                                  |
| [SR092](skill-rules.md#sr092--make-concurrency-laws-explicit-before-choosing-primitives-proposed) — Make concurrency laws explicit before choosing primitives                             | [REJECTED] | Keep explicit-concurrency checks; finite-concurrency enforcement remains rejected.                           |
| [SR093](skill-rules.md#sr093--state-collection-execution-and-continuation-policy-proposed) — State collection execution and continuation policy                                           | [REJECTED] | Keep explicit-concurrency checks, including valid unbounded policy; no extra finite-budget rule.             |
| [SR094](skill-rules.md#sr094--use-private-atomic-state-with-one-mutation-authority-proposed) — Use private atomic state with one mutation authority                                       | [REJECTED] | Reuse same-binding Ref read/write checks; atomic multi-field invariants need owner proofs.                   |
| [SR096](skill-rules.md#sr096--keep-external-work-outside-synchronization-proposed) — Keep external work outside synchronization                                                           | [REJECTED] | Lock-held external work can be contractual; serialization and reentrancy need a model.                       |
| [SR097](skill-rules.md#sr097--choose-replayed-current-state-separately-from-event-fan-out-proposed) — Choose replayed current state separately from event fan-out                         | [REJECTED] | Current-state replay and event history are different valid observation contracts.                            |
| [SR098](skill-rules.md#sr098--model-temporal-values-as-an-owned-stream-proposed) — Model temporal values as an owned Stream                                                               | [REJECTED] | Stream versus a one-shot value depends on temporal requirements.                                             |
| [SR099](skill-rules.md#sr099--choose-broadcast-versus-competing-consumption-deliberately-proposed) — Choose broadcast versus competing consumption deliberately                           | [REJECTED] | Broadcast and competing consumption are both valid delivery models.                                          |
| [SR100](skill-rules.md#sr100--use-queue-only-for-an-owned-mailbox-contract-proposed) — Use Queue only for an owned mailbox contract                                                       | [REJECTED] | Mailbox ownership and acknowledgement guarantees require protocol tests.                                     |
| [SR101](skill-rules.md#sr101--match-mailbox-capacity-delivery-and-terminal-behavior-to-the-contract-proposed) — Match mailbox capacity, delivery, and terminal behavior to the contract   | [REJECTED] | Capacity, delivery and terminal policies depend on the mailbox contract.                                     |
| [SR102](skill-rules.md#sr102--choose-one-shot-and-reusable-gates-by-their-completion-laws-proposed) — Choose one-shot and reusable gates by their completion laws                         | [REJECTED] | One-shot and reusable gates solve different temporal contracts.                                              |
| [SR103](skill-rules.md#sr103--separate-bounded-admission-from-resource-pooling-proposed) — Separate bounded admission from resource pooling                                               | [REJECTED] | Admission permits and resource pools represent different ownership models.                                   |
| [SR104](skill-rules.md#sr104--bound-retained-work-and-provide-progress-proposed) — Bound retained work and provide progress                                                               | [REJECTED] | Retained-work budgets and progress require explicit workload and liveness requirements.                      |
| [SR105](skill-rules.md#sr105--specify-active-reader-retention-independently-of-replay-proposed) — Specify active-reader retention independently of replay                                 | [REJECTED] | Active-reader retention cannot be inferred from a replay setting alone.                                      |
| [SR106](skill-rules.md#sr106--coordinate-dependencies-through-an-owned-wave-proposed) — Coordinate dependencies through an owned wave                                                     | [REJECTED] | Propagation-wave coherence requires the selected dependency protocol and scheduler proofs.                   |
| [SR107](skill-rules.md#sr107--preserve-coherence-debt-and-captured-generation-drain-proposed) — Preserve coherence debt and captured-generation drain                                     | [REJECTED] | Coherence debt and generation drain are application protocol invariants.                                     |
| [SR108](skill-rules.md#sr108--compare-admission-and-provider-fences-independently-proposed) — Compare admission and provider fences independently                                         | [REJECTED] | Independent admission and provider fences require temporal protocol proofs.                                  |
| [SR109](skill-rules.md#sr109--keep-unsafe-rpc-execution-options-behind-policy-boundaries-proposed) — Keep unsafe RPC execution options behind policy boundaries                           | [REJECTED] | RPC option restrictions require a project policy; no extra API-specific lint selected.                       |
| [SR110](skill-rules.md#sr110--separate-stream-production-consumption-and-lower-level-protocols-proposed) — Separate Stream production, consumption and lower-level protocols              | [REJECTED] | Producer, consumer and lower-level protocol responsibilities depend on the streaming contract.               |
| [SR111](skill-rules.md#sr111--bound-lazy-sequences-before-exhaustive-consumption-proposed) — Bound lazy sequences before exhaustive consumption                                           | [REJECTED] | Reject the extra infinite-materialization detector; general termination requires semantic evidence.          |
| [SR112](skill-rules.md#sr112--batch-requests-only-under-a-matching-completion-contract-proposed) — Batch requests only under a matching completion contract                               | [REJECTED] | Batch completion, cancellation and per-entry outcomes require resolver tests.                                |
| [SR113](skill-rules.md#sr113--choose-batching-by-overlap-keys-and-backend-limits-proposed) — Choose batching by overlap, keys, and backend limits                                         | [REJECTED] | Overlap, keys and backend limits determine whether batching is correct.                                      |
| [SR114](skill-rules.md#sr114--define-cache-identity-and-failure-policy-proposed) — Define cache identity and failure policy                                                               | [REJECTED] | Cache keys, failure retention and invalidation need domain requirements and tests.                           |
| [SR115](skill-rules.md#sr115--apply-rate-limit-decisions-instead-of-merely-calculating-them-proposed) — Apply rate-limit decisions instead of merely calculating them                     | [REJECTED] | Calculating versus enforcing a rate limit requires a protocol contract, not a method-name check.             |
| [SR116](skill-rules.md#sr116--do-not-confuse-in-memory-retention-with-durability-proposed) — Do not confuse in-memory retention with durability                                           | [REJECTED] | Durability requires storage and crash-recovery evidence, not a memory-API prohibition.                       |
| [SR117](skill-rules.md#sr117--model-persistence-processing-and-retry-semantics-proposed) — Model persistence processing and retry semantics                                               | [REJECTED] | Persistence retry and delivery semantics require store-level proofs.                                         |
| [SR118](skill-rules.md#sr118--keep-transaction-ownership-and-external-side-effects-distinct-proposed) — Keep transaction ownership and external side effects distinct                     | [REJECTED] | Transaction and external-effect ownership require failure and crash tests.                                   |
| [SR119](skill-rules.md#sr119--do-not-confuse-compensation-with-atomic-rollback-proposed) — Do not confuse compensation with atomic rollback                                               | [REJECTED] | Compensation is not atomic rollback; verify the actual external protocol.                                    |
| [SR120](skill-rules.md#sr120--give-migrations-ordered-tracked-execution-proposed) — Give migrations ordered, tracked execution                                                            | [REJECTED] | Migration ordering and execution tracking require database integration proofs.                               |
| [SR121](skill-rules.md#sr121--decode-database-rows-and-model-cardinality-deliberately-proposed) — Decode database rows and model cardinality deliberately                                 | [REJECTED] | Database decoding and cardinality depend on the declared query contract.                                     |
| [SR122](skill-rules.md#sr122--share-a-schema-backed-network-contract-proposed) — Share a schema-backed network contract                                                                   | [REJECTED] | Client/server contract compatibility requires schema and integration proofs.                                 |
| [SR123](skill-rules.md#sr123--keep-raw-handler-bypasses-explicit-proposed) — Keep raw handler bypasses explicit                                                                           | [REJECTED] | Use an explicitly configured raw-handler restriction if needed; no new portable custom rule.                 |
| [SR124](skill-rules.md#sr124--make-http-status-and-body-policies-explicit-proposed) — Make HTTP status and body policies explicit                                                         | [REJECTED] | Status and body semantics require endpoint-contract tests.                                                   |
| [SR125](skill-rules.md#sr125--scope-transport-ownership-and-policy-state-proposed) — Scope transport ownership and policy state                                                           | [REJECTED] | Transport and session lifetimes require acquisition and cleanup proofs.                                      |
| [SR126](skill-rules.md#sr126--preserve-middleware-coverage-and-security-policy-proposed) — Preserve middleware coverage and security policy                                               | [REJECTED] | Middleware coverage and credential behavior require security integration tests.                              |
| [SR127](skill-rules.md#sr127--keep-dependency-direction-inward-and-foreign-mapping-explicit-proposed) — Keep dependency direction inward and foreign mapping explicit                     | [REJECTED] | Reuse configured import-direction checks; transitive semantic boundaries remain review.                      |
| [SR128](skill-rules.md#sr128--hide-coordination-unless-consumers-own-its-policy-proposed) — Hide coordination unless consumers own its policy                                             | [REJECTED] | Reuse public-infrastructure checks; consumers may legitimately own coordination policy.                      |
| [SR129](skill-rules.md#sr129--keep-api-requirements-and-clients-aligned-proposed) — Keep API requirements and clients aligned                                                             | [REJECTED] | Client compatibility requires compiler-backed consumer fixtures and behavior proofs.                         |
| [SR130](skill-rules.md#sr130--minimize-conceptual-public-surface-proposed) — Minimize conceptual public surface                                                                           | [REJECTED] | Reuse size and service-shape signals; they cannot select the smallest cohesive API.                          |
| [SR131](skill-rules.md#sr131--use-semantic-names-and-domain-appropriate-types-proposed) — Use semantic names and domain-appropriate types                                                 | [REJECTED] | Reuse naming and duration policies; semantic names and units need domain review.                             |
| [SR132](skill-rules.md#sr132--avoid-ambiguous-positional-parameters-proposed) — Avoid ambiguous positional parameters                                                                     | [REJECTED] | Repeated parameter types and arity do not establish positional ambiguity.                                    |
| [SR133](skill-rules.md#sr133--give-distinct-behavior-distinct-names-proposed) — Give distinct behavior distinct names                                                                     | [REJECTED] | Whether behaviors deserve distinct names depends on their contracts.                                         |
| [SR134](skill-rules.md#sr134--follow-platform-conventions-without-accidental-internal-commitments-proposed) — Follow platform conventions without accidental internal commitments         | [REJECTED] | Platform conventions and stable public commitments require API design review.                                |
| [SR135](skill-rules.md#sr135--let-the-library-own-recurring-error-prone-boilerplate-proposed) — Let the library own recurring error-prone boilerplate                                     | [REJECTED] | Recurring boilerplate does not alone establish a useful library abstraction.                                 |
| [SR136](skill-rules.md#sr136--require-genuine-substitutability-and-explicit-inheritance-contracts-proposed) — Require genuine substitutability and explicit inheritance contracts         | [REJECTED] | Substitutability and inheritance guarantees require behavioral contract proofs.                              |
| [SR137](skill-rules.md#sr137--expose-structured-data-alongside-human-readable-rendering-proposed) — Expose structured data alongside human-readable rendering                             | [REJECTED] | Consumers determine whether structured data and rendering are both required.                                 |
| [SR138](skill-rules.md#sr138--use-ordinary-collection-semantics-for-empty-results-proposed) — Use ordinary collection semantics for empty results                                         | [REJECTED] | Reuse nullish-contract checks; an empty collection is not universally equivalent to absence.                 |
| [SR139](skill-rules.md#sr139--preserve-compatibility-during-api-evolution-proposed) — Preserve compatibility during API evolution                                                         | [REJECTED] | Compatibility requires public type and behavior fixtures.                                                    |
| [SR140](skill-rules.md#sr140--specify-useful-defaults-and-edge-semantics-proposed) — Specify useful defaults and edge semantics                                                           | [REJECTED] | Defaults and edge behavior are product/API decisions.                                                        |
| [SR141](skill-rules.md#sr141--keep-examples-exemplary-and-exported-contracts-documented-proposed) — Keep examples exemplary and exported contracts documented                             | [REJECTED] | Example quality and public documentation need human review and consumer checks.                              |
| [SR142](skill-rules.md#sr142--curate-public-exports-and-prove-outward-reachability-proposed) — Curate public exports and prove outward reachability                                       | [REJECTED] | Reuse configured export checks; actual outward reachability needs packed-consumer proofs.                    |
| [SR143](skill-rules.md#sr143--choose-algorithms-with-explicit-cost-and-eviction-proposed) — Choose algorithms with explicit cost and eviction                                             | [REJECTED] | Reuse reducer-copy checks; workload and eviction policy still need analysis.                                 |
| [SR144](skill-rules.md#sr144--honor-algorithm-preconditions-for-ordering-and-graph-traversal-proposed) — Honor algorithm preconditions for ordering and graph traversal                   | [REJECTED] | Ordering and traversal preconditions require algorithm laws and adversarial tests.                           |
| [SR145](skill-rules.md#sr145--allow-efficient-implementations-without-speculative-optimization-proposed) — Allow efficient implementations without speculative optimization               | [REJECTED] | The workload determines whether optimization is warranted.                                                   |
| [SR146](skill-rules.md#sr146--separate-plans-from-execution-when-multiple-consumers-need-the-decision-proposed) — Separate plans from execution when multiple consumers need the decision | [REJECTED] | Multiple consumers and independent decisions determine whether planning needs a separate phase.              |
| [SR147](skill-rules.md#sr147--share-mechanics-only-when-semantic-rules-match-proposed) — Share mechanics only when semantic rules match                                                   | [REJECTED] | Matching syntax does not establish shared semantic mechanics.                                                |
| [SR148](skill-rules.md#sr148--ensure-operations-must-be-idempotent-by-domain-meaning-proposed) — Ensure operations must be idempotent by domain meaning                                   | [REJECTED] | Idempotency is defined by domain outcomes and requires repeated-execution proofs.                            |
| [SR149](skill-rules.md#sr149--do-not-hide-defects-behind-dead-or-misleading-branches-proposed) — Do not hide defects behind dead or misleading branches                                   | [REJECTED] | Reuse constant-condition and exhaustiveness checks; fallback intent needs review.                            |
| [SR150](skill-rules.md#sr150--name-reusable-predicates-and-inline-one-use-conditions-proposed) — Name reusable predicates and inline one-use conditions                                   | [REJECTED] | Predicate reuse and readability do not follow from a universal extraction threshold.                         |
| [SR151](skill-rules.md#sr151--keep-source-comments-about-reasons-rather-than-process-metadata-proposed) — Keep source comments about reasons rather than process metadata                 | [REJECTED] | Useful rationale cannot be recognized reliably from comment wording.                                         |
| [SR152](skill-rules.md#sr152--use-phase-spacing-without-fragmenting-a-workflow-proposed) — Use phase spacing without fragmenting a workflow                                               | [REJECTED] | Reuse spacing checks; syntax cannot infer semantic workflow phases.                                          |
| [SR153](skill-rules.md#sr153--use-deterministic-capabilities-and-checkpoints-in-tests-proposed) — Use deterministic capabilities and checkpoints in tests                                 | [REJECTED] | Reuse empty-microtask-barrier checks; readiness and elapsed-time laws need semantic checkpoints.             |
| [SR154](skill-rules.md#sr154--prove-construction-freshness-and-finalization-through-owners-proposed) — Prove construction, freshness and finalization through owners                      | [REJECTED] | Construction, freshness and finalization require tests through the real owner.                               |
| [SR155](skill-rules.md#sr155--use-effect-native-test-harnesses-without-global-mutation-proposed) — Use Effect-native test harnesses without global mutation                               | [REJECTED] | Harness choice is project policy; fake completeness and global isolation require tests.                      |
| [SR156](skill-rules.md#sr156--exercise-every-foreign-adapter-outcome-lane-and-close-temporal-work-proposed) — Exercise every foreign adapter outcome lane and close temporal work         | [REJECTED] | Adapter outcome coverage and temporal closure require execution proofs.                                      |
| [SR157](skill-rules.md#sr157--separate-generated-pure-laws-from-explicit-lifecycle-proofs-proposed) — Separate generated pure laws from explicit lifecycle proofs                         | [REJECTED] | Pure generated laws and lifecycle proofs have different test obligations.                                    |
| [SR158](skill-rules.md#sr158--prove-behavior-through-the-actual-owner-proposed) — Prove behavior through the actual owner                                                                 | [REJECTED] | Source structure cannot establish that a test exercises its actual owner.                                    |
| [SR159](skill-rules.md#sr159--prove-variants-and-public-type-reachability-proposed) — Prove variants and public type reachability                                                         | [REJECTED] | Reuse compiler exhaustiveness checks; variant and public-type coverage need consumer proofs.                 |
| [SR160](skill-rules.md#sr160--keep-proof-fixtures-isolated-and-evidence-honest-proposed) — Keep proof fixtures isolated and evidence honest                                               | [REJECTED] | Reuse conditional-assertion and mocking checks; fixture isolation and evidence honesty need review.          |
| [SR161](skill-rules.md#sr161--make-adopted-guarantees-executable-proposed) — Make adopted guarantees executable                                                                           | [REJECTED] | Adopted invariants require executable owner tests, not another source-pattern rule.                          |
| [SR162](skill-rules.md#sr162--keep-flow-state-app-ownership-app-scoped-proposed) — Keep Flow State app ownership app-scoped                                                               | [REJECTED] | Historical Flow State ownership law; current Workflow must establish the required proof.                     |
| [SR163](skill-rules.md#sr163--capture-mutable-declarations-at-the-declared-ownership-boundary-proposed) — Capture mutable declarations at the declared ownership boundary                 | [REJECTED] | Historical declaration-capture law; current Workflow must establish the ownership boundary.                  |
| [SR164](skill-rules.md#sr164--preserve-declared-duplicate-provider-behavior-proposed) — Preserve declared duplicate-provider behavior                                                     | [REJECTED] | Historical duplicate-provider law; current Workflow must establish the required behavior.                    |
| [SR165](skill-rules.md#sr165--give-committed-publication-one-owner-proposed) — Give committed publication one owner                                                                       | [REJECTED] | Historical publication law; current Workflow must establish commit ownership.                                |
| [SR166](skill-rules.md#sr166--reserve-publication-and-cleanup-headroom-before-mutation-proposed) — Reserve publication and cleanup headroom before mutation                               | [REJECTED] | Historical counter-headroom law; current Workflow must establish admission and cleanup proofs.               |
| [SR167](skill-rules.md#sr167--use-structural-sharing-without-duplicate-lineage-identity-proposed) — Use structural sharing without duplicate lineage identity                             | [REJECTED] | Historical lineage law; current Workflow must establish identity and sharing proofs.                         |
| [SR168](skill-rules.md#sr168--initialize-required-lifecycle-facts-together-proposed) — Initialize required lifecycle facts together                                                       | [REJECTED] | Historical lifecycle law; current Workflow must establish initialization invariants.                         |
| [SR169](skill-rules.md#sr169--share-preparation-and-transition-across-entrypoints-proposed) — Share preparation and transition across entrypoints                                         | [REJECTED] | Historical transition law; current Workflow must establish preparation and commit proofs.                    |
| [SR170](skill-rules.md#sr170--keep-fallible-work-outside-the-commit-to-ack-interval-proposed) — Keep fallible work outside the commit-to-ack interval                                     | [REJECTED] | Historical commit-to-ack law; current Workflow must establish failure-lane proofs.                           |
| [SR171](skill-rules.md#sr171--own-sink-attachment-identity-and-baseline-proposed) — Own sink attachment identity and baseline                                                             | [REJECTED] | Historical sink-attachment law; current Workflow must establish baseline and identity proofs.                |
