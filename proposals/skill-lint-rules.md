# Lint candidates derived from the skill catalog

**Current lint selection:** [proposed-rules.md](proposed-rules.md) supersedes the proposal and
decision labels below. Three changes are accepted; one is proposed and one needs a decision.
Other additions from this catalog are rejected as additional lint work.
This file preserves earlier analysis. Rejection applies to additional lint work, not existing rules.

**Current decisions:** Service-owned module state and admission checks remain accepted.
The configured tagged-model extension is now accepted. Captured-mutation expansion needs a decision.
The discarded-Effect detector remains proposed. Implementation remains pending.

P06 also now accepts `no-handwritten-admission-predicate` for explicit unknown/any-to-domain
type predicates in configured admission source. The broader SL02/framework recognizers below
remain historical candidates; they are not part of this approval.

The user rejected the narrow API candidates below as insufficiently general.
A second pass examined type erasure, duplicate authority, ownership bypasses and hidden assumptions.
It found existing enforcement, earlier proposals or semantic obligations requiring stronger evidence.
The later SL13 follow-ups cover construction-time mutation and service-owned state; they do not
reopen the rejected narrow API candidates.

This file extracts enforceable policies from all 171 entries in [skill-rules.md](skill-rules.md).
It keeps semantic obligations beside each recognizer. Passing lint does not establish those
obligations.
The original catalog retains applicability, exceptions and historical source evidence.
The current dispositions here and recorded user decisions govern lint selection.
Application-specific laws still require current project authority.

## Current disposition of the fifteen lint families

These decisions supersede the historical candidate labels below.
The approved build scope remains two new rules and one existing-rule extension.

| Family | Current disposition                                                                                                          |
| ------ | ---------------------------------------------------------------------------------------------------------------------------- |
| SL01   | Finite-concurrency enforcement rejected. New buffer-budget checks unselected. Keep the existing explicit-concurrency rule.   |
| SL02   | Only explicit handwritten unknown/any admission predicates accepted. General ingress/framework detection deferred.           |
| SL03   | Discarded Effect/Result/Exit detection unselected; no new must-use rule approved.                                            |
| SL04   | Effect-returning pure-map callback detection unselected; intentional work-as-data remains valid.                             |
| SL05   | Broad recovery detection unselected. Production cleanup expansion deferred. Keep existing tagged-handler checks.             |
| SL06   | Reuse runner, scope, fiber and infrastructure rules for their listed forms. Extra API restrictions require project adoption. |
| SL07   | Secret-flow guidance; optional Redacted.value placement policy. No new custom rule selected.                                 |
| SL08   | Schema derivation guidance; optional exact unsafe-option restriction. No general check-preservation rule selected.           |
| SL09   | Shared-completion guidance; optional Deferred.completeWith placement restriction. No new custom rule selected.               |
| SL10   | Reuse configured dependency/environment checks; sharing and transaction laws remain integration proofs.                      |
| SL11   | Cancellation-forwarding expansion declined. Keep adapter outcome tests.                                                      |
| SL12   | Readiness-yield detection unselected. Keep existing test checks and TestClock/checkpoint prescriptions.                      |
| SL13   | Captured collection extension and Service-owned module-state rule accepted. Existing Ref race checks remain separate.        |
| SL14   | Reuse type/model/style checks. Two-state domain-union coverage needs a decision; see below.                                  |
| SL15   | Reuse project-specific diagnostic/export checks only where configured. No portable canonical-error rule added.               |

## Two additional patterns

The current consolidation accepts SR025 and rejects SR068 as an additional rule.
The rationale below preserves the earlier candidate analysis; use proposed-rules.md for current scope.

### Extend prefer-effect-native-tagged-types to two-state domain unions [ACCEPTED]

Source: SR025. The current rule explicitly permits this two-state model:

```ts
type Connection =
  | { _tag: "Connected"; socketId: string }
  | { _tag: "Disconnected"; reason: string };
```

For a trusted internal protocol, prescribe the existing primitive:

```ts
import { Data } from "effect";

type Connection = Data.TaggedEnum<{
  Connected: { socketId: string };
  Disconnected: { reason: string };
}>;

const Connection = Data.taggedEnum<Connection>();
```

**Message**

This trusted domain union hand-writes closed alternatives. Define it with Data.TaggedEnum
and construct variants with Data.taggedEnum. Keep externally decoded variants Schema-owned.

**Detection:** Extend the existing distinct `_tag` union recognizer from three variants to two.
Keep the existing Result classification separate. Require configured trusted-model scope;
a wire projection must not be identified from its name alone. No automatic rewrite.
This is a style consistency policy; handwritten unions can already be type-safe.
Other tag spellings, imported models and semantic projection classification remain outside this change.

**Evidence:** A focused RuleTester probe accepts the shown model today.
The existing fixture suite also explicitly permits a two-state DomainChoice.
The companion `examples/style.ts` already demonstrates the prescribed primitive.

### Add no-duplicate-service-key for local declarations [REJECTED]

Source: SR068. Distinct service declarations can accidentally share one runtime slot:

```ts
import { Context } from "effect";

class Users extends Context.Service<Users, { users: string[] }>()("app/Store") {}

class Sessions extends Context.Service<Sessions, { sessions: string[] }>()("app/Store") {}
```

Use distinct keys for distinct capabilities:

```ts
import { Context } from "effect";

class Users extends Context.Service<Users, { users: string[] }>()("app/Users") {}

class Sessions extends Context.Service<Sessions, { sessions: string[] }>()("app/Sessions") {}
```

Alternative implementations of one capability reuse its single Service declaration through Layers.
They do not need separate Service identities with matching strings.

**Message**

This Service key duplicates another declaration in this module. Give distinct services distinct
keys. For alternative implementations, reuse one Service declaration and provide different Layers.

**Detection:** Compare literal keys of distinct, directly declared top-level Context.Service calls.
Resolve actual Effect imports, supported aliases and shadowing. Support direct and class-style forms.
Exclude aliases of one canonical Service and factory calls with runtime-generated keys.
No autofix: selecting or renaming an identity can change composition behavior.
Cross-file declarations, computed keys and Context.Reference collisions remain outside this proposal.

**Evidence:** Installed Effect 4.0.5 Context documentation identifies the string as runtime identity.
A runtime probe created two distinct declarations using `audit/Store` and supplied different values.
After adding the second value, lookup through either declaration returned that second value.
The related no-context-tag rule accepted the duplicate declaration probe; it only checks older APIs.
This demonstrates a real collision, not the completeness of a future detector.

The tagged-union extension continues the existing modeling policy.
The Service-key rule prevents a concrete wiring mistake but is narrower and lower priority.
Neither is accepted build work yet.

## Result of the broader pass

| Failure family             | Existing enforcement or proposal                                | Remaining limitation                                                                               |
| -------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Erasing type relationships | `no-known-value-widening`, `no-widen-then-assert`; P07 and P13  | Generic correlation and intentional abstraction need type proofs.                                  |
| Duplicating authority      | Canonical diagnostic and export rules; SR020 and SR039          | Similar representations may describe different concepts. Syntax cannot establish shared authority. |
| Bypassing ownership        | Import boundaries, runner/scope and public infrastructure rules | Direct routes are enforceable; indirect aliases and actual lifetime semantics remain separate.     |
| Hiding failed assumptions  | Validation, assertion and defect checks; P04, P06, P12 and P26  | A fallback can be contractual. Its correctness depends on the admitted states and failure lanes.   |

The earlier [proposal decisions](patterns.md) remain recorded there.
The earlier broader pass added nothing to their implementation scope.
The reconciliation above identifies two further decisions without approving them.
The SL13 follow-ups below record the subsequently selected proposals.
No rule implementation has changed.
The fifteen entries below preserve the earlier analysis for reference; their labels are historical
candidate classifications, not the current shortlist or approval to implement.

### Status labels

| Label    | Meaning here                                                                  |
| -------- | ----------------------------------------------------------------------------- |
| PROPOSED | A new narrow recognizer is worth investigating; implementation is unapproved. |
| MERGE    | Extend a named existing rule or proposal while preserving its purpose.        |
| REUSE    | Configure existing enforcement; no new custom rule is proposed.               |
| DEFERRED | A prerequisite or detection boundary is unresolved.                           |
| GUIDANCE | Retain the semantic law for review and executable proofs.                     |

Labels describe the earlier candidate analysis. They do not change decisions in other catalogs.
Existing source may cover only the stated syntactic subset of an entry.

### Detection and example boundaries

The current plugin uses AST syntax and lexical bindings. It has no general TypeScript checker.
Native typed Oxlint rules use a separate engine; that does not expose types to this JS plugin.
Do not describe a type-dependent custom proposal as ready to implement using today's helpers.

Every Effect recognizer must resolve imports and shadowing. Support only documented alias forms.
Never infer an Effect from a function name such as `save`, `run`, or `load`.
Use configured production, test and foreign-boundary paths. Directory names do not grant authority.

Examples below isolate the relevant expression. Identifiers such as `save` are supplied by the
surrounding application; they are not proposed new adapter layers. After examples preserve only
the named local obligation. Their remaining lifecycle and integration obligations are stated nearby.
Type annotations in declared test fixtures are not production return-annotation prescriptions.

Effect API spellings were checked against installed **4.0.5** in Flow State.
Lint-bomb does not depend on Effect. Recognizers need consuming-version fixtures before release.
The earlier catalog also contains rc.112 and upstream-commit evidence; keep those versions distinct.
In particular, `SqlClient.afterCommit` is not a published 4.0.5 prescription.

## Earlier priority candidates

### SL01 — Require visible budgets for potentially growing work [MERGE]

**Sources:** SR048, SR060, SR092–SR093, SR100–SR105, SR110–SR111, SR113.
Related: [P01](patterns.md#p01--caller-sized-asynchronous-fanout-rejected).

**Rule:** In configured ingress and execution owners, require an explicit finite work policy.
Recognize traversal concurrency and buffer construction as separate local obligations.

**Before**

```ts
const saveAll = Effect.forEach(items, save, { concurrency: "unbounded" });
```

**After**

```ts
const saveAll = Effect.forEach(items, save, { concurrency: 8 });
```

**Before**

```ts
const inbox = Queue.make<Message>();
```

**After**

```ts
const inbox = Queue.make<Message>({ capacity: 128, strategy: "suspend" });
```

**Existing coverage:**
[no-implicit-effect-concurrency](../src/rules/effect/no-implicit-effect-concurrency.ts)
requires a concurrency property. It deliberately accepts `"unbounded"`; it validates no budget.
P01 already proposes bounded fanout. Do not create another competing traversal rule.

**Detect:** Resolve imported Effect traversal calls and inspect explicit options.
Report `"unbounded"` in configured growing-work paths. Recognize direct
`Promise.all(items.map(...))`
as a review warning, excluding statically fixed tuples. Handle `allSettled` separately in the
message.
A Promise-to-Effect rewrite must preserve its failure-collection contract.

For buffering, recognize version-specific `Queue.make` capacity and `Stream.callback` buffer
options.
Report missing capacity and directly known infinite or invalid numeric literals.
Resolve immutable local numeric constants; accept configured budget providers without claiming to
validate their runtime output. Unknown spreads or computed options require an explicit policy path.

**Diagnostic:** “Declare a finite budget at this work owner. Use Effect.forEach concurrency or
Queue/Stream capacity. Buffer size does not bound parked producers or offered payloads.”

**Allow:** Proven fixed input, sequential work, configured finite helpers, and documented owners
whose contract intentionally permits unbounded retention. Do not impose positive-only capacity
on APIs that support valid zero-capacity handoff.

**Limits:** Eight active operations can still retain a million inputs or waiting producers.
Backpressure, dropping and sliding have different delivery guarantees. A synchronous callback cannot
await backpressure. The second after example establishes buffer configuration only.

**Proofs:** Check active peak, retained inputs, parked producers, overflow, interruption and
shutdown.
Reject shadowed imports and supported alias evasions in recognizer fixtures. No automatic repair.

### SL02 — Require approved validation at declared ingress [MERGE]

**Sources:** SR008–SR014, SR017–SR019, SR033, SR121–SR124.
Related: [P06](patterns.md#p06--a-handwritten-predicate-claims-more-than-it-checks-accepted).

**Rule:** At configured ingress, admit raw input through the declared decoder or type provider.
Do not infer validation from an annotation, predicate name, tag, brand or cast.

**Before**

```ts
const decodeUser = (text: string) => JSON.parse(text) as User;
```

**After**

```ts
const User = Schema.Struct({ id: Schema.String, name: Schema.NonEmptyString });

const decodeUser = Schema.decodeUnknownEffect(Schema.fromJsonString(User));
```

**Existing coverage:**
[no-shallow-json-domain-cast](../src/rules/typescript/no-shallow-json-domain-cast.ts)
reports selected raw JSON admission forms. Assertion, unknown and runtime-typeof rules cover other
syntax. None proves complete validation. Reuse the P06 boundary proposal for new framework adapters.

**Detect:** Configure ingress APIs, approved schema decoders and framework type providers.
Start with direct calls and local bindings. Reject explicit generic/cast admission that bypasses
the configured provider. Do not guess that every function named `decode` is trusted.

**Diagnostic:** “This ingress lacks the configured runtime decoder. Use Schema.decodeUnknownEffect
with the complete boundary schema, or the approved framework schema provider.”

**Allow:** Already decoded provider output and trusted internal tag narrowing.
A schema-backed HTTP client or database adapter may own validation upstream.

**Limits:** Recognizing a decoder cannot establish schema completeness, relational checks, safe
depth,
ownership transfer or validation exactly once. No global ban on predicates or raw HTTP handlers.

**Proofs:** Include malformed nested input, missing fields, refinement loss, diagnostic paths and
negative type calls. The example's two-field shape is its declared contract, not a generic user
model.
No automatic cast-to-decoder repair.

### SL03 — Do not discard executable Effects or declared must-use outcomes [PROPOSED]

**Sources:** SR041, SR090, SR115, SR157. Related: P11.

**Rule:** Execute or return lazy work where an effectful operation is intended.
Treat Result, Exit and domain decisions as separately configured must-use values.

**Before**

```ts
const persist = Effect.gen(function* () {
  save(user);
});
```

**After**

```ts
const persist = Effect.gen(function* () {
  yield* save(user);
});
```

Here `save(user)` returns an Effect. Yielding preserves its error and requirement channels.
Adding `void`, assigning an unused variable, or placing a runner inside the service is not a repair.

**Existing coverage:** Native `typescript/no-floating-promises` addresses Promises, not arbitrary
lazy Effects. `no-unused-expressions` permits calls. Configure native Promise checks first.

**Detect now:** Standalone calls to recognized imported Effect constructors or combinators.
This catches `Effect.succeed(...)` discarded as an expression, but not arbitrary `save(user)`.
Support direct and pipe forms only after establishing their value-flow rules.

**Deferred typed coverage:** The shown application call needs a supported type-aware path or an
explicit configured API symbol. Track actual package symbols, not structural marker names alone.
Discarded `RateLimiter` delay decisions and materialized Exit/Result values need distinct messages.
Consuming an outcome is different from executing an Effect.

**Diagnostic:** “This Effect is constructed and discarded. Yield it inside Effect.gen, return it,
or compose it with flatMap/tap. Execute it only at an approved host boundary.”

**Allow:** Returned/composed Effects and explicitly consumed outcomes.
An intentional observation discard must use an approved operation with documented semantics.

**Proofs:** Cover generators, nested callbacks, aliases, `void`, returned values, non-Effect
lookalikes and legitimate Effect-as-data APIs. Do not claim full coverage from direct-call syntax.
No automatic insertion of `yield*` or runner calls.

### SL04 — Detect effectful callbacks passed to pure mapping [PROPOSED]

**Sources:** SR040–SR042, SR053. Shares SL03's discarded-work analysis.

**Before**

```ts
const saved = Effect.map(loadUser, (user) => save(user));
```

**After**

```ts
const saved = Effect.flatMap(loadUser, (user) => save(user));
```

Both `loadUser` and `save(user)` are Effects. The after form composes the second operation.
When observation should retain `user`, use `Effect.tap` instead.

**Existing coverage:**
[no-constant-effect-flatmap](../src/rules/effect/no-constant-effect-flatmap.ts)
owns a different simplification. It does not report nested Effects from `map`.

**Detect:** Recognize inline callbacks returning direct imported Effect constructors and `async`
callbacks to Effect.map. Arbitrary callback return types require SL03's typed prerequisite.
Extend to Stream.map versus mapEffect only with version-specific fixtures.

**Diagnostic:** “This pure map returns executable work. Use Effect.flatMap to compose it, or
Effect.tap to preserve the original success value. Keep map for plain transformations.”

**Allow:** Deliberate Effect-as-data construction at configured planning owners.
Returning a Promise may be deliberate data too; report within the configured execution policy.

**Limits:** A nested Effect is a valid type. The rule is a project policy, not a universal type
error.
No generic purity claim about arbitrary callback bodies. No autofix: flatMap and tap return
different
values, and changing laziness can change behavior.

**Proofs:** Check data-first/data-last forms, imported aliases, shadowing, pure callbacks, nested
generators and intentional descriptions of future work.

### SL05 — Keep broad recovery and lossy failure conversion at declared boundaries [PROPOSED]

**Sources:** SR044, SR054–SR059. Related: P12.

**Rule:** Require explicit policy for whole-Cause recovery and lossy internal conversion.
Recover from an understood tagged failure where that is the intended contract.

**Before**

```ts
const readText = Effect.catchCause(readFile, () => Effect.succeed(""));
```

**After**

```ts
const readText = Effect.catchTag(readFile, "NotFound", () => Effect.succeed(""));
```

Here absence alone authorizes empty text. Other typed failures, defects and interruption must
survive.
If absence does not authorize a fallback, propagate the failure instead.

**Existing coverage:**
[no-expected-failure-as-defect](../src/rules/effect/no-expected-failure-as-defect.ts)
restricts selected construction patterns.
[no-swallowed-cleanup-error](../src/rules/typescript/no-swallowed-cleanup-error.ts)
recognizes narrow Promise cleanup swallowing in tests. Neither owns general Effect recovery policy.
Do not overload the test cleanup rule with an unrelated production policy.

**Detect:** Resolve configured broad recovery/conversion APIs outside designated failure owners.
Start with imported catchCause whose handler visibly returns success without forwarding its Cause.
For lossy extractors, restrict exact configured symbols at the internal evidence boundary.
Plain catch of E does not itself catch defects; distinguish APIs in the diagnostic.

**Diagnostic:** “This recovery handles the complete Cause. Recover with Effect.catchTag for the
declared error, or preserve Cause/Exit through the configured failure owner.”

**Allow:** Supervision, complete Exit inspection, declared host rendering and intentional all-lane
recovery with retained evidence. Logging before recovery is not proof that full evidence survives.

**Limits:** A dead-letter owner may correctly recover broadly. A display summary is valid when
complete evidence remains available. Syntax cannot prove this data flow or every cleanup exit.

**Proofs:** Test expected failure, defect, interruption, combined cleanup outcomes and approved
summary paths. Do not auto-replace catchCause with catchTag; the correct tag is domain knowledge.

## Configure existing enforcement first

### SL06 — Restrict unsafe and host-only APIs to explicit owners [REUSE]

**Sources:** SR033, SR049–SR051, SR068–SR069, SR077, SR079–SR085, SR109–SR110,
SR116, SR123, SR127–SR130, SR142.

**Before: domain operation executes its own runtime**

```ts
const persist = (user: User) => Effect.runPromise(save(user));
```

**After: domain operation returns work to its caller**

```ts
const persist = (user: User) => save(user);
```

The existing host owns execution and awaited disposal. This expression does not establish that
owner.

**Existing coverage:**
[no-effect-runner-in-domain](../src/rules/effect/no-effect-runner-in-domain.ts),
[no-unsafe-fiber-methods](../src/rules/effect/no-unsafe-fiber-methods.ts),
[no-unmanaged-effect-scope](../src/rules/effect/no-unmanaged-effect-scope.ts),
[no-public-runtime-infrastructure](../src/rules/effect/no-public-runtime-infrastructure.ts)
and configured import boundaries cover their documented forms.

Use native import/property restrictions for exact placeholder, unsafe Context, raw-handler,
Channel or memory-backend APIs when the project has adopted that restriction.
Property restrictions must not report unrelated objects with the same member name.
Destructured imports and aliases need fixtures; use existing import-aware helpers if native
configuration cannot express the symbol boundary. An implementation gap is not a reason for one
new rule per restricted API.

**Diagnostic:** Name the forbidden API, approved owner and actual replacement.
For runtime execution, prescribe returning Effect and executing through the host's ManagedRuntime.
For resource acquisition, prescribe the relevant scoped owner, not a universal acquireRelease
wrapper.

**Limits:** Path placement does not prove disposal, least authority, service identity uniqueness,
durability or correct abstraction choice. Those remain tests and review. No automatic moves.

### SL07 — Keep secrets wrapped until their declared consumer [REUSE]

**Sources:** SR074, SR076, SR078.

**Before**

```ts
const logToken = Effect.log(Redacted.value(token));
```

**After**

```ts
const logToken = Effect.log(token);
```

**Detect:** Restrict imported Redacted.value outside configured credential-consumer adapters.
Use import-aware existing restrictions where available. Do not detect secrets from variable names.
Keep environment admission under
[no-direct-process-env](../src/rules/typescript/no-direct-process-env.ts).

**Diagnostic:** “Keep this credential Redacted. Unwrap with Redacted.value only at the configured
foreign consumer; pass the wrapped value to Effect logging.”

**Allow:** Trusted authentication consumers and deliberate test fixtures under narrow configuration.

**Limits:** Wrapped text can still contain invalid credentials. Scope restrictions do not track
arbitrary aliases after unwrapping or prevent every serialization leak. Add disclosure tests.
No automatic fix for general consumers; removing value extraction changes their argument type.

### SL08 — Review schema check-preservation escape hatches [REUSE]

**Sources:** SR012–SR014.

**Before**

```ts
const PublicRange = Range.mapFields(selectPublicFields, {
  unsafePreserveChecks: true,
});
```

**After, when the same fields and relation remain valid**

```ts
const PublicRange = Range.mapFields(selectPublicFields).check(validPublicRange);
```

`validPublicRange` is the declared relation for the resulting shape. It must be implemented and
tested.
Copying an old predicate whose fields disappeared is not a repair.

**Detect:** Restrict explicit unsafePreserveChecks options in schema-derivation calls, or route
schema derivation through configured admission owners. Start with exact imported APIs and literals.
Use existing restrictions before inventing a schema-law lint rule.

**Diagnostic:** “This option carries checks across a shape change. Reapply the resulting shape's
relation with Schema.check, or justify preservation at the schema owner.”

**Allow:** Verified shape-preserving derivations. Ordinary mapFields can also drop required checks;
the absence of this option is not a validation guarantee.

**Proofs:** Supply valid and invalid relational examples after projection/extension.
Lint cannot derive which whole-object checks should survive. No autofix.

### SL09 — Distinguish shared outcomes from stored executable work [REUSE]

**Sources:** SR091, SR102; upstream refinement attached to shared completion.

**Before, at a declared shared-result owner**

```ts
const publishReady = Deferred.completeWith(ready, bootstrap);
```

**After, for one designated completing producer**

```ts
const publishReady = Deferred.complete(ready, bootstrap);
```

**Detect:** Restrict Deferred.completeWith only at configured shared-outcome owners.
Use exact import-aware restrictions. Do not ban the API globally.

**Diagnostic:** “completeWith stores executable work that awaiters may run. For a shared outcome,
complete with an evaluated Exit or use Deferred.complete under one completing producer.”

**Limits:** Deferred.complete does not elect that producer or give bootstrap the correct lifetime.
Competing complete calls may each evaluate their supplied work. Admission and owner-scoped bootstrap
must prevent that race. Waiter cancellation still needs separate proofs.

**Allow:** Intentionally stored lazy Effects with repeat-per-waiter semantics.
Test evaluation counts, concurrent completion attempts, cancellation and retained failure.
No autofix: eager evaluation and sharing semantics change.

### SL10 — Enforce dependency direction and deterministic capabilities [REUSE]

**Sources:** SR065–SR067, SR070–SR078, SR082, SR118, SR125–SR128, SR142.

**Before: core owns ambient configuration**

```ts
const endpoint = process.env.API_URL;
```

**After: the composition root supplies admitted configuration**

```ts
const makeClient = (config: ClientConfig) => createClient(config.endpoint);
```

The host must actually decode ClientConfig. Moving unchecked ambient text into an argument is not
validation. A stable service dependency may belong in Layer construction instead of each operation.

**Existing coverage:**
[no-inward-module-dependency](../src/rules/typescript/no-inward-module-dependency.ts),
[no-package-dist-or-self-import-in-src](../src/rules/typescript/no-package-dist-or-self-import-in-src.ts),
[no-public-entrypoint-export-drift](../src/rules/typescript/no-public-entrypoint-export-drift.ts)
and environment access restrictions enforce selected direct edges.

Configure allowed imports for domain, adapters, composition roots and tests.
Use exact host API restrictions for clocks, randomness, globals and direct database writes where
those owners exist. Do not infer transaction participation from a directory.

**Diagnostic:** Name the dependency edge and prescribed service: Config/ConfigProvider for admitted
configuration, Clock for time, or the project's declared platform/transaction service.

**Limits:** Existing path checks do not resolve arbitrary tsconfig aliases or transitive effects.
Missing alias support needs explicit implementation before claiming complete enforcement.
Layer sharing, transaction atomicity, tenancy and dependency capture remain integration obligations.

## Extend narrowly or retain existing checks

### SL11 — Forward supported cancellation at Promise adapters [MERGE]

**Sources:** SR044–SR048. Existing: no-unjustified-effect-try-promise.

**Before**

```ts
const request = Effect.tryPromise({
  try: () => fetch(url),
  catch: requestFailure,
});
```

**After**

```ts
// FLOW_STATE_ALLOW_EFFECT_TRY_PROMISE: fetch is this adapter's required host transport.
const request = Effect.tryPromise({
  try: (signal) => fetch(url, { signal }),
  catch: requestFailure,
});
```

**Detect:** Extend the existing adapter rule only for configured signal-capable APIs, initially
unshadowed fetch. Match the try callback's actual signal parameter with the options argument.
Report missing forwarding, not arbitrary unused callback parameters.

**Diagnostic:** “This foreign API supports cancellation. Forward Effect.tryPromise's AbortSignal
to fetch's signal option; retain the canonical rejection mapper.”

**Allow:** Noncancelable APIs, adapter-owned linked signals and foreign operations whose
cancellation
would violate the declared contract. Unknown wrappers require review, not guessed support.

The comment uses the existing rule's current waiver marker. This file proposes no new marker.

**Limits:** Passing signal does not prove the adapter responds correctly, releases resources or
handles late completion. Test cancellation and rejection independently. No autofix through spreads.

### SL12 — Replace test timing guesses with semantic checkpoints [MERGE]

**Sources:** SR102, SR153–SR160. Related: P10, P27.

**Before**

```ts
yield * Effect.yieldNow;
expect(registrations).toBe(1);
```

**After**

```ts
yield * Deferred.await(registered);
expect(registrations).toBe(1);
```

The actual registration owner completes `registered` after installation. Merely creating a Deferred
in the test does not establish the checkpoint.

**Existing coverage:** no-module-mocking, no-promise-microtask-barrier, no-expect-in-if and the
narrow
cleanup rule cover selected test smells. Extend the barrier policy only for explicit configured
readiness probes or recognized polling shapes; do not ban every yieldNow.

**Diagnostic:** “A scheduler yield does not prove readiness. Await the owner's Deferred checkpoint.
For temporal behavior, control time with TestClock instead of a wall-clock delay.”

Use configured restrictions for ambient timers or process-global mutation in deterministic suites.
Preserve `it.live` and host integration tests whose contract requires actual time or globals.

**Allow:** Yields used to explore adversarial schedules or fairly interleave useful work.
A yield immediately before expect is only a warning signal, not proof of a bad test.

**Limits:** Lint cannot establish causal order, owner realism or adversarial coverage.
Test the recognizer against upstream scheduler fixtures and deliberate live tests. No autofix.

### SL13 — Reuse atomic-state and lazy-construction checks [REUSE]

**Sources:** SR004, SR040, SR079–SR080, SR090, SR094–SR096, SR168–SR170.

**Before**

```ts
const increment = Effect.gen(function* () {
  const count = yield* Ref.get(counter);
  yield* Ref.set(counter, count + 1);
});
```

**After**

```ts
const increment = Ref.update(counter, (count) => count + 1);
```

**Existing coverage:**
[no-effect-ref-read-then-write](../src/rules/effect/no-effect-ref-read-then-write.ts),
[no-stateful-effect-construction](../src/rules/effect/no-stateful-effect-construction.ts)
and [no-eager-stateful-effect-succeed](../src/rules/effect/no-eager-stateful-effect-succeed.ts).
Keep their documented local race and eager-construction purposes.

**Diagnostic:** Prescribe Ref.update/modify for a synchronous atomic transition, Effect.sync for
execution-time synchronous actions, and Effect.suspend for deferred Effect construction.
Choose by actual semantics; none substitutes for the others.

**Limits:** Ref.update does not prove safe arithmetic or reserve terminal capacity.
These checks do not prove cross-field commit, interruption safety, reentrant visibility or rollback.
Do not expand them into guessed transaction analysis. Preserve separate owner tests.

#### Follow-up — Captured collection mutation during construction [NEEDS DECISION]

**Current decision:** The user questioned this extension. Keep it on hold pending a decision.
The original proposal below extends the construction-time mutation review signal.
Do not add a separate rule or require one Effect composition style.

**Gap:** The rule recognizes captured assignments, updates and selected unsafe calls, but
misses ordinary mutations of captured built-in collections. Calling an Effect factory can
therefore change shared state even when its returned Effect is never executed.

**Before**

```ts
const registry = new Map<string, Member>();

const register = (member: Member) => {
  registry.set(member.id, member);
  return Effect.void;
};
```

**After**

```ts
const register = (member: Member) =>
  Effect.sync(() => {
    registry.set(member.id, member);
  });
```

**Recognition:** Resolve captured receivers to locally evidenced built-in collections before
checking mutators: Map.set/delete/clear, Set.add/delete/clear, and array operations such as
push/splice/sort. Method names alone do not establish mutation. Preserve import and lexical
binding checks, and keep the diagnostic advisory with no autofix.

**Allow:** Private builders local to the factory; work deferred inside Effect.sync,
Effect.suspend or Effect.gen; and explicitly justified eager owner operations. A mutation
inside the generator body is already deferred. Do not require wrapping it again in sync.
Calling an unrelated callback-taking API does not establish deferred execution.

**Diagnostic:** “This captured collection is mutated while constructing an Effect. If the
mutation belongs to execution, defer it with Effect.sync or place it inside Effect.gen;
use Effect.suspend when lazily constructing another Effect.”

**Verification:** Add fixtures for captured built-in mutators, local-builder and custom-method
exceptions, and deferred sync/gen/suspend bodies. A timing proof should show that constructing
and discarding the Effect leaves the collection unchanged, while executing it performs the
mutation. This proposal establishes neither registry lifetime nor multi-step atomicity.

#### Follow-up — Service-owned mutable application state [ACCEPTED]

**Decision:** Add `no-module-level-mutable-state`. In configured Effect application source,
allocate mutable application state inside
an Effect service's Layer. A private module binding is still shared across consumers; keeping it
unexported does not establish isolation or lifetime. This is separate from the construction-time
mutation check: deferring a global mutation does not give the state an owner.

**Before**

```ts
const members = new Map<string, Member>();

export const register = (member: Member) =>
  Effect.sync(() => {
    members.set(member.id, member);
  });
```

**After**

```ts
import { Context, Effect, Layer } from "effect";

type Member = { id: string };

export const MemberRegistry = Context.Service<{
  register: (member: Member) => Effect.Effect<void>;
}>("MemberRegistry");

export const MemberRegistryLive = Layer.effect(
  MemberRegistry,
  Effect.sync(() => {
    const members = new Map<string, Member>();

    return {
      register: (member: Member) =>
        Effect.sync(() => {
          members.set(member.id, member);
        }),
    };
  }),
);
```

Provide the Layer at the intended runtime boundary. Allocate state when the Layer builds,
expose domain operations rather than its collections, and attach resource finalizers to the
Layer's scope when required. Merely wrapping a preallocated global singleton with Layer.succeed
does not satisfy this prescription. The example owns only an in-memory map, not member resources.

**Recognition:** Review module-level mutable bindings and evidenced mutable collections,
including state hidden behind module-level singleton instances or static fields. Start with
direct declarations and locally resolved mutations or escapes; arbitrary helper-created state
and indirect writes remain review obligations. Do not claim private/export analysis proves
state ownership. This needs an ownership recognizer, not a blanket ban on every Map or Set.

**Allow:** Module-level service identities, lazy Layer descriptions, and static lookup tables
initialized once and never mutated afterward. Const alone does not establish that exception;
check locally visible writes and exposure, and require a reasoned exception when static use
cannot be established. Intentional process-wide mutable state still needs a service owner
provided at the process boundary.

**Diagnostic:** “Move module-level mutable application state into an Effect service's Layer.
Expose domain operations, allocate state during Layer construction, and own resource cleanup
in that scope. Static lookup tables may remain at module scope.”

**Verification:** Cover private and exported bindings, Map/Set/array state, singleton and static
field shapes, static-table exceptions, and allocation inside Layer construction. Separately
prove independent owner builds have isolated state, consumers in one owner share its service,
and resource cleanup runs when the owner's scope closes. Lint alone proves none of those laws.

### SL14 — Reuse tagged-model, type-safety and native compiler checks [REUSE]

**Sources:** SR006–SR007, SR015–SR016, SR021–SR032, SR034, SR046, SR058, SR063,
SR131, SR138, SR143–SR145, SR149–SR152, SR159.

**Before**

```ts
type Phase =
  | { _tag: "Idle" }
  | { _tag: "Running"; jobId: string }
  | { _tag: "Done"; jobId: string };
```

**After**

```ts
type Phase = Data.TaggedEnum<{
  Idle: {};
  Running: { jobId: string };
  Done: { jobId: string };
}>;

const Phase = Data.taggedEnum<Phase>();
```

**Existing coverage:** prefer-effect-native-tagged-types owns recognized enum-like models.
Existing tag, optional-property, assertion, widening, reflection, return-type, readonly, duration,
spacing and local performance rules already address their named syntax policies.
Do not add a second rule requiring the same spelling.

**Native/compiler first:** Enable and test no-floating-promises, switch-exhaustiveness-check,
no-non-null-assertion, no-unnecessary-type-parameters and relevant unsafe-flow rules.
Use strictNullChecks and noUncheckedIndexedAccess for the compiler-owned parts.
These native rule names exist in the installed Oxlint configuration schema; no new preset was run.
Typed rules require their supported engine and integration fixtures.

**Diagnostic:** Prescribe Data.TaggedEnum/Data.taggedEnum for trusted enum protocols, and Schema for
external variants. Use Option/nonempty representations where the actual contract needs them.

**Limits:** The example's empty variant payload is legitimate TaggedEnum syntax.
Data constructors do not decode hostile payloads or provide deep isolation.
No-unnecessary-type-parameters cannot prove all generic witness relationships.
TypeScript exhaustiveness cannot determine whether the chosen variants model the right behavior.

**Policy preservation:** Runtime typeof stays fully banned. Finite-key Record types remain allowed.
Readonly/freeze rules remain project policy signals, not proofs of ownership.

### SL15 — Keep canonical errors and export ownership project-configured [REUSE]

**Sources:** SR020, SR058, SR127–SR128, SR130, SR142, SR159, SR164.

**Before: a feature invents a second diagnostic hierarchy**

```ts
class FeatureFailure extends Data.TaggedError("FeatureFailure")<{
  message: string;
}> {}
```

**After: the feature uses the declared diagnostic projector**

```ts
const failure = diagnosticFromFeatureError(featureError);
```

The existing projector must preserve the required cause and fields; its name alone proves nothing.
This is a Flow State policy example, not a portable ban on tagged application errors.

**Existing coverage:**
[no-parallel-diagnostic-errors](../src/rules/flow-state/no-parallel-diagnostic-errors.ts)
and public export rules already cover selected constructors and routes.
Configure those rules only where the project declares the canonical owner.

**Diagnostic:** Name the canonical error owner/projector or supported public entrypoint.
Do not prescribe inventing a generic Error wrapper to make the warning disappear.

**Limits:** Duplicate provider behavior, error-field fidelity and consumer reachability need actual
type and runtime proofs. No new Flow State-specific rule follows from this entry.

## Deferred recognizers

| Candidate                                        | Sources            | Why defer / prerequisite                                                                        |
| ------------------------------------------------ | ------------------ | ----------------------------------------------------------------------------------------------- |
| General must-use Effect/Result/Exit              | SL03               | No checker in the current JS plugin; specify a supported typed implementation.                  |
| Effect/Promise-returning arbitrary map callbacks | SL04               | Same type prerequisite; direct imported forms are only a subset.                                |
| Broad configuration fallback                     | SR017, SR074–SR075 | Detect API placement, but cannot infer authorized omission versus invalid configuration.        |
| Lock-held external work                          | SR096              | Configure lock and foreign APIs first; generic call-name guesses misclassify pure helpers.      |
| Infinite-source exhaustive consumption           | SR110–SR111        | Direct repeat-to-collect forms are recognizable; transformations can still diverge before take. |

For configuration fallback, require the domain's missing-only policy where appropriate.
Do not mechanically replace broad fallback with another catch that still accepts malformed values.
For infinite sources, a downstream take bounds emitted results, not necessarily upstream work.
Gather recurring examples before creating either specialized rule.

## Guarantees that remain review and proof obligations

| Guarantee family                            | Why lint is insufficient                                           | Required evidence                                                    |
| ------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------- |
| Ownership, aliasing, equality and freshness | Surface types do not establish deep ownership or lawful equality.  | Mutation, identity, collision and law tests.                         |
| Lifecycle, sharing and cleanup              | Scoped syntax does not establish the intended owner or every exit. | Acquisition/release counts and cancellation interleavings.           |
| Admission, ordering and settlement          | Local operations do not define the full state machine.             | Transition laws, reentrancy, headroom and terminal settlement tests. |
| Persistence and external effects            | Transactions and compensation have different failure domains.      | Crash, duplicate, partial-commit and recovery tests.                 |
| API, algorithm and proof sufficiency        | Naming, size and test counts do not establish the contract.        | Real consumer, complexity, negative type and behavioral proofs.      |

Do not propose generic rules proving “one owner”, “exactly once”, “no bugs”, “small API”, “all
exits”,
“correct transaction”, “lawful equality” or “complete invariants”. Enforce explicit boundary
bypasses.
Keep the law and its decisive proof in the original catalog.

## Complete source disposition

Reconciled all **171 source recommendations** against current rule implementations, fixtures,
companion examples and recorded decisions. A related rule does not cover the whole recommendation.
No rule source, configuration or approval changed in this reconciliation.

| Disposition  | Meaning                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------- |
| ACCEPTED     | Contains part of one of the three approved changes; broader semantics still require proofs. |
| EXISTING     | Reuse a named current check for its actual syntax coverage; no new rule selected.           |
| CONFIG       | Possible compiler/native/API policy; not claimed enabled, implemented or approved.          |
| PROOF        | Keep as design guidance and executable obligations; no additional lint selected.            |
| NOT SELECTED | Preserve a declined or deferred recognizer; do not treat it as build work.                  |
| DECISION     | A concrete uncovered pattern merits a new decision; implementation remains unapproved.      |
| PROJECT      | Historical application-specific law; current Workflow determines authority and proof.       |

Counts: **ACCEPTED: 4**, **EXISTING: 42**, **CONFIG: 10**, **PROOF: 90**, **NOT SELECTED: 13**, **DECISION: 2**, **PROJECT: 10**.
These are recommendation dispositions, not counts of rules or fully enforced guarantees.

| Source requirement                                                                                                                                                                        | Disposition  | Actual protection and remaining obligation                                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [SR001](skill-rules.md#sr001--choose-effect-for-an-owned-semantic-responsibility-proposed) — Choose Effect for an owned semantic responsibility                                           | PROOF        | Choose plain functions, Result or Effect by required semantics; no syntax test establishes that choice.                                                                      |
| [SR002](skill-rules.md#sr002--give-cohesive-concepts-real-boundaries-proposed) — Give cohesive concepts real boundaries                                                                   | PROOF        | Size and service-width checks are signals; cohesion and the correct boundary require design review.                                                                          |
| [SR003](skill-rules.md#sr003--use-pure-composition-helpers-only-for-a-concrete-gain-proposed) — Use pure composition helpers only for a concrete gain                                     | PROOF        | Existing local collection rewrites do not decide whether pipe/flow or a helper improves composition.                                                                         |
| [SR004](skill-rules.md#sr004--return-complete-phase-values-proposed) — Return complete phase values                                                                                       | EXISTING     | no-staged-object-assign and conditional-spread checks target partial construction; phase completeness still needs tests.                                                     |
| [SR005](skill-rules.md#sr005--stage-greenfield-construction-by-ownership-and-contract-proposed) — Stage greenfield construction by ownership and contract                                 | PROOF        | Construction order and dependency readiness require an explicit contract and integration proofs.                                                                             |
| [SR006](skill-rules.md#sr006--verify-exact-effect-prescriptions-against-the-consuming-version-proposed) — Verify exact Effect prescriptions against the consuming version                 | PROOF        | no-context-tag catches selected obsolete constructors; installed-version typechecking must validate every prescribed API.                                                    |
| [SR007](skill-rules.md#sr007--preserve-useful-types-and-local-exceptions-when-applying-lint-proposed) — Preserve useful types and local exceptions when applying lint                     | PROOF        | Assertions and widening checks enforce local policies; useful generic relationships and justified exceptions require type proofs.                                            |
| [SR008](skill-rules.md#sr008--decode-untrusted-data-once-into-its-final-model-proposed) — Decode untrusted data once into its final model                                                 | ACCEPTED     | Add no-handwritten-admission-predicate for explicit unknown/any predicates; existing JSON checks cover selected parse forms. Neither proves complete or once-only decoding.  |
| [SR009](skill-rules.md#sr009--report-invalid-states-at-the-earliest-sound-boundary-proposed) — Report invalid states at the earliest sound boundary                                       | PROOF        | The earliest sound failure point depends on available facts; admission placement cannot be inferred from names.                                                              |
| [SR010](skill-rules.md#sr010--do-not-confuse-representation-guards-with-complete-validation-proposed) — Do not confuse representation guards with complete validation                     | ACCEPTED     | The admission-predicate rule removes explicit handwritten unknown/any predicates; schema completeness and trusted narrowing remain separate.                                 |
| [SR011](skill-rules.md#sr011--separate-nominal-identity-from-runtime-validity-proposed) — Separate nominal identity from runtime validity                                                 | EXISTING     | Assertion checks catch selected casts; brands still require validated construction and provenance proofs.                                                                    |
| [SR012](skill-rules.md#sr012--keep-relational-validation-in-the-admission-owner-proposed) — Keep relational validation in the admission owner                                             | PROOF        | Schema.check in routing demonstrates relational admission; no existing rule discovers every required relation.                                                               |
| [SR013](skill-rules.md#sr013--reuse-schema-shape-only-across-related-contracts-proposed) — Reuse schema shape only across related contracts                                               | CONFIG       | An adopted unsafePreserveChecks restriction is possible; check survival and related-contract reuse need invalid-input proofs. No configuration added.                        |
| [SR014](skill-rules.md#sr014--preserve-codec-directions-and-required-services-proposed) — Preserve codec directions and required services                                                 | PROOF        | Schema decode/encode typechecking checks directions; required context and error-lane preservation need integration tests.                                                    |
| [SR015](skill-rules.md#sr015--represent-absence-without-collapsing-meaningful-values-proposed) — Represent absence without collapsing meaningful values                                   | EXISTING     | no-nullish-function-contracts covers explicit contracts; Option normalization must preserve zero, false and empty text by tests.                                             |
| [SR016](skill-rules.md#sr016--normalize-encoded-optionality-into-required-domain-fields-proposed) — Normalize encoded optionality into required domain fields                             | EXISTING     | no-optional-domain-properties covers configured declarations; wire normalization and Keep/Clear/Set semantics remain contract decisions.                                     |
| [SR017](skill-rules.md#sr017--distinguish-decoding-defaults-from-constructor-defaults-proposed) — Distinguish decoding defaults from constructor defaults                                 | PROOF        | Constructor and decoding defaults differ; no reliable syntax policy infers the authorized missing-versus-invalid fallback.                                                   |
| [SR018](skill-rules.md#sr018--choose-validation-accumulation-and-phase-order-explicitly-proposed) — Choose validation accumulation and phase order explicitly                             | PROOF        | Accumulation and ordered validation change observable errors; verify the selected phase contract.                                                                            |
| [SR019](skill-rules.md#sr019--bind-contextual-admission-to-a-stable-explicit-context-proposed) — Bind contextual admission to a stable explicit context                                   | PROOF        | Contextual admission must use one stable context; no local decoder spelling proves that stability.                                                                           |
| [SR020](skill-rules.md#sr020--keep-representations-and-cross-module-invariants-coherent-proposed) — Keep representations and cross-module invariants coherent                             | PROOF        | Canonical error/export checks cover selected routes only; cross-representation equivalence needs shared models and tests.                                                    |
| [SR021](skill-rules.md#sr021--use-representations-that-establish-collection-guarantees-proposed) — Use representations that establish collection guarantees                               | EXISTING     | no-unsafe-dictionary-type rejects unsafe dictionary values, not all dictionaries; finite-key Record remains allowed. Representation guarantees need types and tests.         |
| [SR022](skill-rules.md#sr022--represent-non-emptiness-or-handle-missing-lookups-proposed) — Represent non-emptiness or handle missing lookups                                             | PROOF        | Compiler unchecked-index protection can help when enabled; nonempty contracts and Option lookup handling still require explicit modeling.                                    |
| [SR023](skill-rules.md#sr023--use-property-membership-when-presence-differs-from-value-proposed) — Use property membership when presence differs from value                               | PROOF        | Presence and an undefined value can differ; a universal membership rewrite would change legitimate contracts.                                                                |
| [SR024](skill-rules.md#sr024--choose-numeric-representation-and-bounds-for-the-domain-proposed) — Choose numeric representation and bounds for the domain                                 | PROOF        | no-numeric-duration covers selected duration arguments only; numeric range, overflow and exact arithmetic need domain checks.                                                |
| [SR025](skill-rules.md#sr025--use-owned-tagged-models-for-closed-internal-and-wire-variants-proposed) — Use owned tagged models for closed internal and wire variants                     | DECISION     | Extend prefer-effect-native-tagged-types to two-state trusted domain unions; current rule permits them. Schema-owned wire variants must remain allowed.                      |
| [SR026](skill-rules.md#sr026--handle-closed-unions-exhaustively-and-partial-matches-explicitly-proposed) — Handle closed unions exhaustively and partial matches explicitly               | CONFIG       | Compiler narrowing and optional native exhaustiveness checks cover typed alternatives; they cannot establish that the model includes every required state.                   |
| [SR027](skill-rules.md#sr027--derive-tagged-variant-helper-types-from-their-owner-proposed) — Derive tagged-variant helper types from their owner                                         | PROOF        | Use Data.TaggedEnum.Value/Args when they express the actual owner relationship; equivalent utility types can be correct. No matching check implemented.                      |
| [SR028](skill-rules.md#sr028--keep-success-error-and-requirement-channels-honest-proposed) — Keep success, error and requirement channels honest                                          | EXISTING     | Any/unknown, assertions and widening checks catch selected erasure; preserving Effect A/E/R requires type and consumer proofs.                                               |
| [SR029](skill-rules.md#sr029--preserve-input-witnessed-generic-relationships-proposed) — Preserve input-witnessed generic relationships                                                   | NOT SELECTED | General generic/conditional correlation detection was not selected; retain negative type proofs instead of guessing semantic equivalence.                                    |
| [SR030](skill-rules.md#sr030--prevent-secondary-parameters-from-widening-primary-inference-proposed) — Prevent secondary parameters from widening primary inference                       | PROOF        | NoInfer and witness placement require generic inference examples; a type-parameter count is not a correlation proof.                                                         |
| [SR031](skill-rules.md#sr031--keep-declaration-reflection-inside-its-typed-owner-proposed) — Keep declaration reflection inside its typed owner                                           | EXISTING     | Reflection and object-iteration assertion checks cover direct bypasses; retained key/value correlation still needs type proofs.                                              |
| [SR032](skill-rules.md#sr032--infer-implementation-returns-without-erasing-public-contracts-proposed) — Infer implementation returns without erasing public contracts                     | EXISTING     | prefer-inferred-return-types enforces configured annotation policy; exported contracts and intentional constraints still need typechecking.                                  |
| [SR033](skill-rules.md#sr033--do-not-ship-placeholders-or-treat-casts-as-validation-proposed) — Do not ship placeholders or treat casts as validation                                     | CONFIG       | Existing reflection/assertion checks cover named forms; Function.cast/hole need an explicit import-aware restriction if adopted. Not currently covered as calls.             |
| [SR034](skill-rules.md#sr034--use-value-ownership-rather-than-readonly-syntax-as-proof-proposed) — Use value ownership rather than readonly syntax as proof                               | EXISTING     | Readonly/freeze checks enforce existing style policy; they establish neither deep isolation nor lawful borrowing.                                                            |
| [SR035](skill-rules.md#sr035--capture-ownership-once-at-observable-boundaries-proposed) — Capture ownership once at observable boundaries                                                 | PROOF        | Publication aliasing requires copy/borrow contracts and mutation probes; readonly/freeze style checks do not establish ownership.                                            |
| [SR036](skill-rules.md#sr036--choose-equality-from-the-actual-valueidentity-contract-proposed) — Choose equality from the actual value/identity contract                                  | PROOF        | Data equality and hashing require law and collision tests; constructor spelling cannot establish key semantics.                                                              |
| [SR037](skill-rules.md#sr037--use-identity-memoization-only-with-stable-inputs-proposed) — Use identity memoization only with stable inputs                                               | PROOF        | Memoization requires identity, dependency, retention and concurrency contracts; no additional broad recognizer selected.                                                     |
| [SR038](skill-rules.md#sr038--separate-snapshot-values-from-controller-identity-proposed) — Separate snapshot values from controller identity                                             | PROOF        | Separating snapshots from controllers is an API and ownership decision; public infrastructure checks only catch selected declarations.                                       |
| [SR039](skill-rules.md#sr039--derive-redundant-views-and-snapshot-facts-from-one-owner-proposed) — Derive redundant views and snapshot facts from one owner                               | PROOF        | Duplicated views can be justified projections; consistency and authority need transition tests.                                                                              |
| [SR040](skill-rules.md#sr040--distinguish-eager-values-execution-time-actions-and-lazy-construction-proposed) — Distinguish eager values, execution-time actions and lazy construction    | ACCEPTED     | Extend no-stateful-effect-construction for captured built-in mutators; existing eager-succeed checks cover selected calls. Deferred work and atomicity need separate proofs. |
| [SR041](skill-rules.md#sr041--keep-effect-mapping-pure-and-flatten-effectful-continuation-proposed) — Keep Effect mapping pure and flatten effectful continuation                         | NOT SELECTED | SL04 map-versus-flatMap detection remains unselected; no-constant-effect-flatmap covers only its existing simplification. Intentional Effects-as-data remain valid.          |
| [SR042](skill-rules.md#sr042--use-native-outcome-composition-without-erasing-policy-proposed) — Use native outcome composition without erasing policy                                     | EXISTING     | no-constant-effect-flatmap covers one local simplification; replacing outcome adapters with native composition requires preserving real classification policy.               |
| [SR043](skill-rules.md#sr043--use-terminal-generator-branches-correctly-proposed) — Use terminal generator branches correctly                                                             | PROOF        | Terminal generator branches need control-flow and type review; return-yield style alone does not establish domain correctness.                                               |
| [SR044](skill-rules.md#sr044--normalize-throwing-foreign-apis-at-one-adapter-proposed) — Normalize throwing foreign APIs at one adapter                                                   | EXISTING     | Throw/gen and adapter checks catch selected foreign failure forms; actual throw, rejection and interruption lanes need tests.                                                |
| [SR045](skill-rules.md#sr045--forward-cancellation-through-promise-adapters-proposed) — Forward cancellation through Promise adapters                                                     | NOT SELECTED | SL11 cancellation-forwarding expansion was declined; existing adapter restrictions do not check signal forwarding. Retain cancellation behavior tests.                       |
| [SR046](skill-rules.md#sr046--restrict-native-trycatch-to-justified-host-or-foreign-boundaries-proposed) — Restrict native try/catch to justified host or foreign boundaries              | EXISTING     | no-raw-try-catch restricts configured native exception boundaries; no-throw-in-effect-gen checks selected throws. Error normalization still needs lane tests.                |
| [SR047](skill-rules.md#sr047--own-one-shot-callback-settlement-and-registration-proposed) — Own one-shot callback settlement and registration                                             | PROOF        | Callback registration needs synchronous, duplicate, interrupted and late-settlement tests; constructor restrictions cannot prove single settlement or cleanup ownership.     |
| [SR048](skill-rules.md#sr048--give-multi-emission-callbacks-a-scoped-bounded-bridge-proposed) — Give multi-emission callbacks a scoped bounded bridge                                     | NOT SELECTED | Callback registration, overflow and cancellation remain proofs; no new buffer-capacity rule is selected.                                                                     |
| [SR049](skill-rules.md#sr049--translate-host-protocols-once-at-the-owning-adapter-proposed) — Translate host protocols once at the owning adapter                                         | EXISTING     | Runner/scope checks restrict selected host operations; allocation, retained handles and awaited disposal need lifecycle tests.                                               |
| [SR050](skill-rules.md#sr050--execute-effects-only-at-approved-runtime-edges-proposed) — Execute Effects only at approved runtime edges                                                   | EXISTING     | no-effect-runner-in-domain targets recognized runner forms outside allowed boundaries; transitive host execution remains unproved.                                           |
| [SR051](skill-rules.md#sr051--use-a-runner-whose-completion-contract-matches-the-boundary-proposed) — Use a runner whose completion contract matches the boundary                         | EXISTING     | Runner and Promise checks restrict direct escapes; wrappers do not prove correct ownership or error translation.                                                             |
| [SR052](skill-rules.md#sr052--make-effect-function-wrappers-purposeful-proposed) — Make Effect function wrappers purposeful                                                               | PROOF        | Wrapper usefulness depends on changed semantics or a real boundary; no general naming or line-count test proves value.                                                       |
| [SR053](skill-rules.md#sr053--short-circuit-phase-failures-before-later-effects-proposed) — Short-circuit phase failures before later effects                                             | PROOF        | Phase-specific failures require typed protocols and behavior tests; nested work is not automatically accidental.                                                             |
| [SR054](skill-rules.md#sr054--define-explicit-domain-outcomes-and-preserve-cause-distinctions-proposed) — Define explicit domain outcomes and preserve Cause distinctions                 | EXISTING     | Native-tagged-type checks cover selected Result-like models; choosing Result, Exit or Effect depends on which outcomes must survive.                                         |
| [SR055](skill-rules.md#sr055--recover-from-the-intended-failure-lane-proposed) — Recover from the intended failure lane                                                                   | NOT SELECTED | SL05 broad recovery expansion remains unselected; tagged-handler rules do not prove that every recovery preserves evidence.                                                  |
| [SR056](skill-rules.md#sr056--preserve-structured-failure-evidence-through-internal-boundaries-proposed) — Preserve structured failure evidence through internal boundaries               | PROOF        | Cause/Exit preservation needs all-lane tests; lossy display formatting is legitimate at declared rendering boundaries.                                                       |
| [SR057](skill-rules.md#sr057--preserve-ordered-cleanup-outcomes-proposed) — Preserve ordered cleanup outcomes                                                                             | NOT SELECTED | Production cleanup-swallowing expansion is deferred; the existing cleanup rule only matches selected test Promise shapes.                                                    |
| [SR058](skill-rules.md#sr058--own-canonical-failure-construction-proposed) — Own canonical failure construction                                                                           | EXISTING     | no-parallel-diagnostic-errors is project-configured; it does not establish cause fidelity or forbid portable tagged domain errors.                                           |
| [SR059](skill-rules.md#sr059--separate-expected-failure-defect-interruption-and-cleanup-truth-proposed) — Separate expected failure, defect, interruption and cleanup truth               | EXISTING     | no-expected-failure-as-defect catches selected fail-to-defect spellings; the expected-versus-defect classification needs a contract.                                         |
| [SR060](skill-rules.md#sr060--express-time-and-retries-through-bounded-explicit-policy-proposed) — Express time and retries through bounded explicit policy                               | PROOF        | Retry requires transient classification, replay safety and a deadline; tracking demonstrates policy and deterministic tests.                                                 |
| [SR061](skill-rules.md#sr061--choose-timeout-and-absence-outcomes-as-domain-contracts-proposed) — Choose timeout and absence outcomes as domain contracts                                 | PROOF        | Timeout placement changes cleanup and observable outcomes; verify deadline and interruption through the real owner.                                                          |
| [SR062](skill-rules.md#sr062--choose-first-success-versus-first-completion-deliberately-proposed) — Choose first success versus first completion deliberately                             | PROOF        | First-success and first-completion races are both valid; syntax cannot infer the intended winner policy.                                                                     |
| [SR063](skill-rules.md#sr063--use-safe-time-parsing-and-preserve-units-and-calendar-semantics-proposed) — Use safe time parsing and preserve units and calendar semantics                 | EXISTING     | no-numeric-duration targets recognized bare numeric durations; it does not choose Clock, DateTime or calendar semantics.                                                     |
| [SR064](skill-rules.md#sr064--expose-small-domain-policies-rather-than-raw-machinery-proposed) — Expose small domain policies rather than raw machinery                                   | EXISTING     | Public-infrastructure and service-width checks catch selected API signals; useful normalized domain policies and justified raw controls need review.                         |
| [SR065](skill-rules.md#sr065--inject-capabilities-rather-than-operation-payloads-proposed) — Inject capabilities rather than operation payloads                                           | PROOF        | Choose Service for capabilities or owned state, arguments for ordinary data; no universal dependency-count heuristic is sound.                                               |
| [SR066](skill-rules.md#sr066--keep-service-requirements-cohesive-and-stable-dependencies-captured-proposed) — Keep service requirements cohesive and stable dependencies captured         | PROOF        | Capture stable dependencies during Layer construction; changing per-operation context may be intentional and needs review.                                                   |
| [SR067](skill-rules.md#sr067--keep-service-requirements-honest-and-optionality-intentional-proposed) — Keep service requirements honest and optionality intentional                       | PROOF        | Required and optional dependencies express different contracts; compiler requirements do not justify making a dependency optional.                                           |
| [SR068](skill-rules.md#sr068--give-unrelated-services-distinct-runtime-identities-proposed) — Give unrelated services distinct runtime identities                                         | DECISION     | Consider no-duplicate-service-key for distinct top-level literal Service declarations in one module; cross-file and computed collisions remain outside scope.                |
| [SR069](skill-rules.md#sr069--do-not-bypass-typed-context-construction-and-access-proposed) — Do not bypass typed Context construction and access                                         | EXISTING     | no-empty-context-make-unsafe checks empty-map calls only; populated unsafe Context membership still requires trusted construction.                                           |
| [SR070](skill-rules.md#sr070--choose-layer-construction-by-actual-acquisition-semantics-proposed) — Choose Layer construction by actual acquisition semantics                             | EXISTING     | no-context-tag rejects selected older constructors; correct Layer.effect construction is shown in companions, not enforced generally.                                        |
| [SR071](skill-rules.md#sr071--keep-implementation-layers-private-and-lifetime-correct-proposed) — Keep implementation Layers private and lifetime-correct                                 | PROOF        | Private provide can hide dependencies or correctly close a boundary; path placement alone cannot decide which.                                                               |
| [SR072](skill-rules.md#sr072--wire-layer-dependencies-with-provisioning-rather-than-sibling-merging-proposed) — Wire Layer dependencies with provisioning rather than sibling merging     | PROOF        | Layer.provide and provideMerge feed dependencies; sibling merge does not discharge them. Required-service typechecks and construction tests verify wiring.                   |
| [SR073](skill-rules.md#sr073--make-layer-sharing-and-isolation-explicit-proposed) — Make Layer sharing and isolation explicit                                                             | PROOF        | Layer identity and build scope determine sharing; prove acquisition counts, independent-build isolation and request override lifetimes.                                      |
| [SR074](skill-rules.md#sr074--decode-configuration-and-redact-secrets-at-construction-proposed) — Decode configuration and redact secrets at construction                                 | EXISTING     | no-direct-process-env restricts selected ambient access; Config.schema admission and missing-only fallback still need tests.                                                 |
| [SR075](skill-rules.md#sr075--do-not-hide-invalid-configuration-with-a-broad-fallback-proposed) — Do not hide invalid configuration with a broad fallback                                 | PROOF        | Broad fallback may intentionally tolerate invalid configuration; missing-versus-invalid policy requires a declared contract.                                                 |
| [SR076](skill-rules.md#sr076--keep-secrets-redacted-until-the-foreign-boundary-proposed) — Keep secrets redacted until the foreign boundary                                               | CONFIG       | A Redacted.value owner restriction is possible after adoption; no current general secret-flow rule or new candidate is selected.                                             |
| [SR077](skill-rules.md#sr077--keep-host-io-behind-replaceable-services-proposed) — Keep host I/O behind replaceable services                                                              | EXISTING     | Environment/import/Promise checks cover selected host routes; raw I/O ownership and deterministic capability use remain integration obligations.                             |
| [SR078](skill-rules.md#sr078--keep-observability-contextual-bounded-and-separate-from-domain-values-proposed) — Keep observability contextual, bounded and separate from domain values    | PROOF        | Logging and tracing need disclosure and context-propagation tests; Redacted wrapping does not prove secret safety.                                                           |
| [SR079](skill-rules.md#sr079--assign-one-reachable-resource-owner-and-release-path-proposed) — Assign one reachable resource owner and release path                                       | EXISTING     | Scope and unsafe-fiber checks restrict selected lifetime bypasses; all-exit cleanup requires real resource-owner tests.                                                      |
| [SR080](skill-rules.md#sr080--bracket-single-use-resources-and-distinguish-unconditional-cleanup-proposed) — Bracket single-use resources and distinguish unconditional cleanup           | EXISTING     | Unmanaged-scope and construction checks cover selected forms; acquire/use/release ordering and late failures remain proofs.                                                  |
| [SR081](skill-rules.md#sr081--refresh-resources-under-an-explicit-replacement-contract-proposed) — Refresh resources under an explicit replacement contract                               | PROOF        | Refresh needs replacement and release laws; scoped syntax does not prove resource handover.                                                                                  |
| [SR082](skill-rules.md#sr082--use-one-disposed-host-runtime-rather-than-nested-runners-proposed) — Use one disposed host runtime rather than nested runners                               | EXISTING     | Runner/scope checks cover direct runtime escapes; host disposal and callback lifetime require integration tests.                                                             |
| [SR083](skill-rules.md#sr083--attach-fibers-to-the-lifetime-that-actually-owns-them-proposed) — Attach fibers to the lifetime that actually owns them                                     | EXISTING     | no-unsafe-fiber-methods restricts selected methods; every child still needs an explicit termination owner and tests.                                                         |
| [SR084](skill-rules.md#sr084--terminate-child-ownership-and-retention-promptly-proposed) — Terminate child ownership and retention promptly                                               | EXISTING     | Unsafe-fiber checks restrict selected bypasses; prompt child deregistration and retained cleanup failures need real-owner lifetime tests.                                    |
| [SR085](skill-rules.md#sr085--distinguish-waiting-for-outcomes-from-propagating-failures-proposed) — Distinguish waiting for outcomes from propagating failures                           | PROOF        | Await, join and awaitEmpty have different outcome contracts; tests must establish waiting, propagation and completed interruption.                                           |
| [SR086](skill-rules.md#sr086--own-cache-identity-capacity-error-retention-and-eviction-release-proposed) — Own cache identity, capacity, error retention and eviction release             | PROOF        | Cache key identity, capacity, failed-entry retention and eviction release require domain and concurrency tests; no new cache lint selected.                                  |
| [SR087](skill-rules.md#sr087--choose-caches-and-pools-by-resource-lifetime-and-failure-policy-proposed) — Choose caches and pools by resource lifetime and failure policy                 | PROOF        | Cache, ScopedCache, Pool and RcMap have different retention and release laws; choose by resource semantics and prove failure/eviction behavior.                              |
| [SR088](skill-rules.md#sr088--use-reference-counted-keyed-ownership-only-for-active-use-sharing-proposed) — Use reference-counted keyed ownership only for active-use sharing             | PROOF        | RcMap active-use sharing needs scoped reference, failed-acquisition and idle-release tests; ordinary memoization does not prove the same law.                                |
| [SR089](skill-rules.md#sr089--attach-resource-lifetime-to-actual-consumption-proposed) — Attach resource lifetime to actual consumption                                                   | EXISTING     | no-unmanaged-effect-scope catches selected scope escapes; resource use must remain within its owner through actual lazy consumption.                                         |
| [SR090](skill-rules.md#sr090--claim-work-only-when-the-effect-executes-proposed) — Claim work only when the Effect executes                                                               | EXISTING     | Construction and eager-succeed checks catch selected eager claims; execution-time claim/completion installation still needs interruption-gap and discarded-work tests.       |
| [SR091](skill-rules.md#sr091--give-shared-bootstrap-an-owner-lifetime-proposed) — Give shared bootstrap an owner lifetime                                                                 | PROOF        | Shared bootstrap requires producer ownership and waiter-cancellation tests; Deferred completion spelling alone is insufficient.                                              |
| [SR092](skill-rules.md#sr092--make-concurrency-laws-explicit-before-choosing-primitives-proposed) — Make concurrency laws explicit before choosing primitives                             | NOT SELECTED | Finite-concurrency enforcement was rejected; no-implicit-effect-concurrency still requires explicit options and accepts unbounded.                                           |
| [SR093](skill-rules.md#sr093--state-collection-execution-and-continuation-policy-proposed) — State collection execution and continuation policy                                           | EXISTING     | Existing concurrency rule checks explicit options for listed traversals; it does not bound inputs, waiting producers or memory.                                              |
| [SR094](skill-rules.md#sr094--use-private-atomic-state-with-one-mutation-authority-proposed) — Use private atomic state with one mutation authority                                       | EXISTING     | no-effect-ref-read-then-write catches selected same-binding get/set sequences; atomic multi-field policy still needs owner tests.                                            |
| [SR095](skill-rules.md#sr095--keep-state-transitions-and-lifetimes-under-explicit-owners-proposed) — Keep state transitions and lifetimes under explicit owners                           | ACCEPTED     | Module-state ownership is accepted; Ref/Service encapsulation still needs sharing, isolation and aliasing proofs.                                                            |
| [SR096](skill-rules.md#sr096--keep-external-work-outside-synchronization-proposed) — Keep external work outside synchronization                                                           | NOT SELECTED | Lock-held I/O recognizer remains unselected; atomicity and lock scope need explicit external-work contracts.                                                                 |
| [SR097](skill-rules.md#sr097--choose-replayed-current-state-separately-from-event-fan-out-proposed) — Choose replayed current state separately from event fan-out                         | PROOF        | Snapshot observation and command acknowledgements have different loss policies; tests must establish the selected behavior.                                                  |
| [SR098](skill-rules.md#sr098--model-temporal-values-as-an-owned-stream-proposed) — Model temporal values as an owned Stream                                                               | PROOF        | Temporal Stream protocols need hot/cold, replay, overflow and subscriber-release laws; scope checks cover only selected ownership syntax.                                    |
| [SR099](skill-rules.md#sr099--choose-broadcast-versus-competing-consumption-deliberately-proposed) — Choose broadcast versus competing consumption deliberately                           | PROOF        | Broadcast and competing consumption are both valid; prove which subscribers receive each publication.                                                                        |
| [SR100](skill-rules.md#sr100--use-queue-only-for-an-owned-mailbox-contract-proposed) — Use Queue only for an owned mailbox contract                                                       | PROOF        | Queue is appropriate for an owned mailbox contract; queue use alone does not establish FIFO, settlement or shutdown.                                                         |
| [SR101](skill-rules.md#sr101--match-mailbox-capacity-delivery-and-terminal-behavior-to-the-contract-proposed) — Match mailbox capacity, delivery, and terminal behavior to the contract   | NOT SELECTED | Mailbox-capacity enforcement remains unselected; capacity, delivery and terminal settlement still require explicit laws.                                                     |
| [SR102](skill-rules.md#sr102--choose-one-shot-and-reusable-gates-by-their-completion-laws-proposed) — Choose one-shot and reusable gates by their completion laws                         | CONFIG       | Deferred.completeWith placement can be restricted after adoption; producer election, one-shot sharing and cancellation still need tests.                                     |
| [SR103](skill-rules.md#sr103--separate-bounded-admission-from-resource-pooling-proposed) — Separate bounded admission from resource pooling                                               | PROOF        | Admission bounds and resource pooling constrain different quantities; neither constructor proves end-to-end retention.                                                       |
| [SR104](skill-rules.md#sr104--bound-retained-work-and-provide-progress-proposed) — Bound retained work and provide progress                                                               | NOT SELECTED | Generic retained-work budget enforcement remains unselected; finite capacity alone cannot prove progress or memory bounds.                                                   |
| [SR105](skill-rules.md#sr105--specify-active-reader-retention-independently-of-replay-proposed) — Specify active-reader retention independently of replay                                 | PROOF        | Replay count does not bound slow-reader retention; test subscriber overflow and terminal behavior independently.                                                             |
| [SR106](skill-rules.md#sr106--coordinate-dependencies-through-an-owned-wave-proposed) — Coordinate dependencies through an owned wave                                                     | PROOF        | Dependency-wave coherence requires a declared algorithm and diamond/interleaving tests; no portable local lint rule extracted.                                               |
| [SR107](skill-rules.md#sr107--preserve-coherence-debt-and-captured-generation-drain-proposed) — Preserve coherence debt and captured-generation drain                                     | PROOF        | Coherence debt and captured-generation drain are protocol laws; verify stalled, resumed and terminal interleavings.                                                          |
| [SR108](skill-rules.md#sr108--compare-admission-and-provider-fences-independently-proposed) — Compare admission and provider fences independently                                         | PROOF        | Admission and provider fences protect different stale-work lanes; test each fence independently.                                                                             |
| [SR109](skill-rules.md#sr109--keep-unsafe-rpc-execution-options-behind-policy-boundaries-proposed) — Keep unsafe RPC execution options behind policy boundaries                           | CONFIG       | Unsafe RPC options can use adopted import-aware restrictions; protocol scheduling and security laws remain proofs.                                                           |
| [SR110](skill-rules.md#sr110--separate-stream-production-consumption-and-lower-level-protocols-proposed) — Separate Stream production, consumption and lower-level protocols              | PROOF        | Stream/Sink/Channel selection depends on the actual producer-consumer contract; no blanket low-level API ban selected.                                                       |
| [SR111](skill-rules.md#sr111--bound-lazy-sequences-before-exhaustive-consumption-proposed) — Bound lazy sequences before exhaustive consumption                                           | NOT SELECTED | Infinite-materialization recognition remains unselected; a take operator does not prove upstream progress.                                                                   |
| [SR112](skill-rules.md#sr112--batch-requests-only-under-a-matching-completion-contract-proposed) — Batch requests only under a matching completion contract                               | PROOF        | Batch completion semantics need duplicate, cancellation and partial-failure tests; array shape cannot choose the contract.                                                   |
| [SR113](skill-rules.md#sr113--choose-batching-by-overlap-keys-and-backend-limits-proposed) — Choose batching by overlap, keys, and backend limits                                         | PROOF        | Batch overlap and backend limits need workload and integration evidence; no new bounded-work lint selected.                                                                  |
| [SR114](skill-rules.md#sr114--define-cache-identity-and-failure-policy-proposed) — Define cache identity and failure policy                                                               | PROOF        | Cache keys, failed-entry retention and invalidation need domain laws and concurrency tests.                                                                                  |
| [SR115](skill-rules.md#sr115--apply-rate-limit-decisions-instead-of-merely-calculating-them-proposed) — Apply rate-limit decisions instead of merely calculating them                     | NOT SELECTED | Ignored rate-limit decisions belong to unselected must-use analysis; execution and outcome consumption need distinct recognizers.                                            |
| [SR116](skill-rules.md#sr116--do-not-confuse-in-memory-retention-with-durability-proposed) — Do not confuse in-memory retention with durability                                           | CONFIG       | Adopted import restrictions can keep memory backends out of durable owners; they cannot prove actual persistence.                                                            |
| [SR117](skill-rules.md#sr117--model-persistence-processing-and-retry-semantics-proposed) — Model persistence processing and retry semantics                                               | PROOF        | Durability, acknowledgement and retry semantics require crash/recovery and duplicate-delivery proofs.                                                                        |
| [SR118](skill-rules.md#sr118--keep-transaction-ownership-and-external-side-effects-distinct-proposed) — Keep transaction ownership and external side effects distinct                     | PROOF        | Import boundaries cover direct dependency edges only; transaction participation and external side effects need integration proofs.                                           |
| [SR119](skill-rules.md#sr119--do-not-confuse-compensation-with-atomic-rollback-proposed) — Do not confuse compensation with atomic rollback                                               | PROOF        | Compensation is not atomic rollback; failure-domain and partial-completion tests must establish its contract.                                                                |
| [SR120](skill-rules.md#sr120--give-migrations-ordered-tracked-execution-proposed) — Give migrations ordered, tracked execution                                                            | PROOF        | Migration order and durable tracking require restart and partial-failure tests; no general syntax detector selected.                                                         |
| [SR121](skill-rules.md#sr121--decode-database-rows-and-model-cardinality-deliberately-proposed) — Decode database rows and model cardinality deliberately                                 | PROOF        | Schema-backed rows establish shape, not uniqueness; findOne cardinality and transaction behavior require database proofs.                                                    |
| [SR122](skill-rules.md#sr122--share-a-schema-backed-network-contract-proposed) — Share a schema-backed network contract                                                                   | PROOF        | Schema-backed networking can own admission; shared endpoint models and client/server integration prove compatibility.                                                        |
| [SR123](skill-rules.md#sr123--keep-raw-handler-bypasses-explicit-proposed) — Keep raw handler bypasses explicit                                                                           | CONFIG       | Raw handler/noSerialization APIs can be restricted by adopted policy; broader framework ingress recognition remains deferred.                                                |
| [SR124](skill-rules.md#sr124--make-http-status-and-body-policies-explicit-proposed) — Make HTTP status and body policies explicit                                                         | PROOF        | HTTP status/body handling depends on endpoint policy; a raw response or successful transport is not a domain proof.                                                          |
| [SR125](skill-rules.md#sr125--scope-transport-ownership-and-policy-state-proposed) — Scope transport ownership and policy state                                                           | PROOF        | Transport and policy-state lifetimes need independent client/owner sharing tests; Service placement alone is insufficient.                                                   |
| [SR126](skill-rules.md#sr126--preserve-middleware-coverage-and-security-policy-proposed) — Preserve middleware coverage and security policy                                               | PROOF        | Middleware coverage and security require positive and bypass-path integration tests; wrapper presence proves neither.                                                        |
| [SR127](skill-rules.md#sr127--keep-dependency-direction-inward-and-foreign-mapping-explicit-proposed) — Keep dependency direction inward and foreign mapping explicit                     | EXISTING     | no-inward-module-dependency checks configured direct paths; alias resolution, transitive effects and error mapping need separate verification.                               |
| [SR128](skill-rules.md#sr128--hide-coordination-unless-consumers-own-its-policy-proposed) — Hide coordination unless consumers own its policy                                             | EXISTING     | no-public-runtime-infrastructure checks selected direct exported declarations; re-exports and legitimate policy owners require review.                                       |
| [SR129](skill-rules.md#sr129--keep-api-requirements-and-clients-aligned-proposed) — Keep API requirements and clients aligned                                                             | PROOF        | Required services, clients and endpoint behavior must align through consumer typechecks and integration tests.                                                               |
| [SR130](skill-rules.md#sr130--minimize-conceptual-public-surface-proposed) — Minimize conceptual public surface                                                                           | EXISTING     | Public infrastructure, service-width and file-size checks are signals; minimal conceptual API surface remains a design judgment.                                             |
| [SR131](skill-rules.md#sr131--use-semantic-names-and-domain-appropriate-types-proposed) — Use semantic names and domain-appropriate types                                                 | EXISTING     | Shape-name and numeric-duration checks enforce selected naming/types policies; semantic domain names remain review work.                                                     |
| [SR132](skill-rules.md#sr132--avoid-ambiguous-positional-parameters-proposed) — Avoid ambiguous positional parameters                                                                     | PROOF        | Ambiguous positional arguments need API review; argument count alone cannot choose a better protocol.                                                                        |
| [SR133](skill-rules.md#sr133--give-distinct-behavior-distinct-names-proposed) — Give distinct behavior distinct names                                                                     | PROOF        | Distinct behavior deserves distinct naming; overload syntax does not prove behavior ambiguity.                                                                               |
| [SR134](skill-rules.md#sr134--follow-platform-conventions-without-accidental-internal-commitments-proposed) — Follow platform conventions without accidental internal commitments         | PROOF        | Platform conventions and compatibility need actual consumer requirements; no new generic naming rule selected.                                                               |
| [SR135](skill-rules.md#sr135--let-the-library-own-recurring-error-prone-boilerplate-proposed) — Let the library own recurring error-prone boilerplate                                     | PROOF        | Prefer library-owned mechanics when semantics match; no single API prescription replaces every custom implementation.                                                        |
| [SR136](skill-rules.md#sr136--require-genuine-substitutability-and-explicit-inheritance-contracts-proposed) — Require genuine substitutability and explicit inheritance contracts         | PROOF        | Substitutability and inheritance contracts require consumer laws; inheritance syntax alone cannot establish violations.                                                      |
| [SR137](skill-rules.md#sr137--expose-structured-data-alongside-human-readable-rendering-proposed) — Expose structured data alongside human-readable rendering                             | PROOF        | Structured and rendered outputs serve different consumers; verify both contracts rather than banning strings.                                                                |
| [SR138](skill-rules.md#sr138--use-ordinary-collection-semantics-for-empty-results-proposed) — Use ordinary collection semantics for empty results                                         | EXISTING     | Nullish-contract checks catch selected explicit absence forms; empty-collection semantics still need return-value tests.                                                     |
| [SR139](skill-rules.md#sr139--preserve-compatibility-during-api-evolution-proposed) — Preserve compatibility during API evolution                                                         | PROOF        | Compatibility requires public type, behavior and packed-consumer proofs; no local rule proves safe evolution.                                                                |
| [SR140](skill-rules.md#sr140--specify-useful-defaults-and-edge-semantics-proposed) — Specify useful defaults and edge semantics                                                           | PROOF        | Useful defaults and edge behavior are domain decisions; lint cannot infer missing requirements.                                                                              |
| [SR141](skill-rules.md#sr141--keep-examples-exemplary-and-exported-contracts-documented-proposed) — Keep examples exemplary and exported contracts documented                             | PROOF        | Compile and run complete examples; comment/doc presence does not establish correctness or exemplary quality.                                                                 |
| [SR142](skill-rules.md#sr142--curate-public-exports-and-prove-outward-reachability-proposed) — Curate public exports and prove outward reachability                                       | EXISTING     | Entrypoint export-drift and dist/self-import checks cover configured routes; packaged reachability needs real consumer builds.                                               |
| [SR143](skill-rules.md#sr143--choose-algorithms-with-explicit-cost-and-eviction-proposed) — Choose algorithms with explicit cost and eviction                                             | EXISTING     | no-reduce-accumulator-copy catches one copying pattern; algorithm cost, eviction and scale require explicit analysis and measurements.                                       |
| [SR144](skill-rules.md#sr144--honor-algorithm-preconditions-for-ordering-and-graph-traversal-proposed) — Honor algorithm preconditions for ordering and graph traversal                   | PROOF        | Ordering and graph traversal require comparators, preconditions and law tests; related style rules provide no algorithm proof.                                               |
| [SR145](skill-rules.md#sr145--allow-efficient-implementations-without-speculative-optimization-proposed) — Allow efficient implementations without speculative optimization               | PROOF        | Choose optimization from workload evidence; style checks neither require speculative abstraction nor prove performance.                                                      |
| [SR146](skill-rules.md#sr146--separate-plans-from-execution-when-multiple-consumers-need-the-decision-proposed) — Separate plans from execution when multiple consumers need the decision | PROOF        | An intermediate plan is useful only when real consumers share the decision; no universal plan-object rule selected.                                                          |
| [SR147](skill-rules.md#sr147--share-mechanics-only-when-semantic-rules-match-proposed) — Share mechanics only when semantic rules match                                                   | PROOF        | Shared mechanics require matching semantics; similar syntax is insufficient evidence for extraction.                                                                         |
| [SR148](skill-rules.md#sr148--ensure-operations-must-be-idempotent-by-domain-meaning-proposed) — Ensure operations must be idempotent by domain meaning                                   | PROOF        | Ensure/idempotence depends on stable identity and domain behavior; prove repeat, failure and concurrent calls.                                                               |
| [SR149](skill-rules.md#sr149--do-not-hide-defects-behind-dead-or-misleading-branches-proposed) — Do not hide defects behind dead or misleading branches                                   | CONFIG       | Native unreachable/constant-condition checks can catch direct dead code when enabled; legitimate fallbacks and misleading semantics need review.                             |
| [SR150](skill-rules.md#sr150--name-reusable-predicates-and-inline-one-use-conditions-proposed) — Name reusable predicates and inline one-use conditions                                   | PROOF        | Predicate naming and reuse need call-site context; no generic count-based helper rule selected.                                                                              |
| [SR151](skill-rules.md#sr151--keep-source-comments-about-reasons-rather-than-process-metadata-proposed) — Keep source comments about reasons rather than process metadata                 | PROOF        | Comments should explain laws and reasons; prose quality cannot be established by a forbidden-word or metadata check.                                                         |
| [SR152](skill-rules.md#sr152--use-phase-spacing-without-fragmenting-a-workflow-proposed) — Use phase spacing without fragmenting a workflow                                               | EXISTING     | require-readable-spacing enforces configured declaration spacing; meaningful phase boundaries still require human review.                                                    |
| [SR153](skill-rules.md#sr153--use-deterministic-capabilities-and-checkpoints-in-tests-proposed) — Use deterministic capabilities and checkpoints in tests                                 | NOT SELECTED | Yield/readiness expansion remains unselected; existing microtask/mock checks catch only listed test forms. TestClock and owner checkpoints remain prescriptions.             |
| [SR154](skill-rules.md#sr154--prove-construction-freshness-and-finalization-through-owners-proposed) — Prove construction, freshness and finalization through owners                      | PROOF        | Independent Layer builds and actual finalizers must prove freshness and isolation; construction lint is not a lifecycle proof.                                               |
| [SR155](skill-rules.md#sr155--use-effect-native-test-harnesses-without-global-mutation-proposed) — Use Effect-native test harnesses without global mutation                               | CONFIG       | Adopt @effect/vitest for Effect tests as documented; existing domain-runner rule exempts tests. No test-harness enforcement was added.                                       |
| [SR156](skill-rules.md#sr156--exercise-every-foreign-adapter-outcome-lane-and-close-temporal-work-proposed) — Exercise every foreign adapter outcome lane and close temporal work         | PROOF        | Adapter rejection, defect, interruption, cleanup and late completion require explicit tests; test smell checks do not establish coverage.                                    |
| [SR157](skill-rules.md#sr157--separate-generated-pure-laws-from-explicit-lifecycle-proofs-proposed) — Separate generated pure laws from explicit lifecycle proofs                         | PROOF        | Generated pure laws and lifecycle examples need separate test oracles; historical generator APIs must be checked against installed 4.0.5.                                    |
| [SR158](skill-rules.md#sr158--prove-behavior-through-the-actual-owner-proposed) — Prove behavior through the actual owner                                                                 | PROOF        | Real-owner tests must cross public boundaries; no syntax recognizer proves the test exercises the production transition.                                                     |
| [SR159](skill-rules.md#sr159--prove-variants-and-public-type-reachability-proposed) — Prove variants and public type reachability                                                         | PROOF        | Variant coverage and public generic reachability require independent behavior and negative-type proofs; tagged syntax is not coverage.                                       |
| [SR160](skill-rules.md#sr160--keep-proof-fixtures-isolated-and-evidence-honest-proposed) — Keep proof fixtures isolated and evidence honest                                               | EXISTING     | no-module-mocking and selected cleanup/microtask checks catch known test smells; fixture isolation and honest evidence remain review obligations.                            |
| [SR161](skill-rules.md#sr161--make-adopted-guarantees-executable-proposed) — Make adopted guarantees executable                                                                           | PROOF        | Every adopted guarantee needs an executable obligation; a lint pass or test count does not establish completeness.                                                           |
| [SR162](skill-rules.md#sr162--keep-flow-state-app-ownership-app-scoped-proposed) — Keep Flow State app ownership app-scoped                                                               | PROJECT      | Historical Flow State ownership law; current Workflow records must supply authority. Not a portable lint rule.                                                               |
| [SR163](skill-rules.md#sr163--capture-mutable-declarations-at-the-declared-ownership-boundary-proposed) — Capture mutable declarations at the declared ownership boundary                 | PROJECT      | Historical capture/aliasing law; current Workflow and boundary mutation tests must decide its obligations.                                                                   |
| [SR164](skill-rules.md#sr164--preserve-declared-duplicate-provider-behavior-proposed) — Preserve declared duplicate-provider behavior                                                     | PROJECT      | Historical duplicate-provider law; distinct from Service key collisions. Current Workflow defines duplicate behavior.                                                        |
| [SR165](skill-rules.md#sr165--give-committed-publication-one-owner-proposed) — Give committed publication one owner                                                                       | PROJECT      | Historical committed-publication law; requires owner and observer proofs against current Workflow.                                                                           |
| [SR166](skill-rules.md#sr166--reserve-publication-and-cleanup-headroom-before-mutation-proposed) — Reserve publication and cleanup headroom before mutation                               | PROJECT      | Historical headroom law; verify counter exhaustion and cleanup against current Workflow, not a generic numeric lint.                                                         |
| [SR167](skill-rules.md#sr167--use-structural-sharing-without-duplicate-lineage-identity-proposed) — Use structural sharing without duplicate lineage identity                             | PROJECT      | Historical lineage/structural-sharing law; identity and aliasing proofs belong to the application protocol.                                                                  |
| [SR168](skill-rules.md#sr168--initialize-required-lifecycle-facts-together-proposed) — Initialize required lifecycle facts together                                                       | PROJECT      | Historical lifecycle-initialization law; staged-object syntax checks do not establish required facts or current behavior.                                                    |
| [SR169](skill-rules.md#sr169--share-preparation-and-transition-across-entrypoints-proposed) — Share preparation and transition across entrypoints                                         | PROJECT      | Historical shared-entrypoint law; prove equivalent public transitions against current Workflow.                                                                              |
| [SR170](skill-rules.md#sr170--keep-fallible-work-outside-the-commit-to-ack-interval-proposed) — Keep fallible work outside the commit-to-ack interval                                     | PROJECT      | Historical commit-to-ack law; fallibility and atomicity require protocol proofs, not construction-time lint.                                                                 |
| [SR171](skill-rules.md#sr171--own-sink-attachment-identity-and-baseline-proposed) — Own sink attachment identity and baseline                                                             | PROJECT      | Historical attachment-identity law; baseline, teardown and reattachment require application integration tests.                                                               |

## Implementation gate

1. Select a candidate and its exact configuration contract.
2. Add realistic failing cases and legitimate alternatives before implementing detection.
3. Verify imports, aliases, shadowing, pipe forms, options and version differences where applicable.
4. Run diagnostics against the corpus and both Flow State packages without changing those packages.
5. Review false positives and residual obligations before enabling a default.

All semantic candidates need diagnostic-only rollout first. Avoid fixes that change scheduling,
failure lanes, evaluation timing, overflow or cancellation. No rule implementation changed here.
