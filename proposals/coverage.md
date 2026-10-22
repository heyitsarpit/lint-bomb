# Proposal coverage and implementation decisions

Status: analysis, not implementation. The [before/after catalog](patterns.md) covers P01–P29.
No rule IDs, defaults, presets, or production source changed in this pass. Current dispositions
are recorded once in the [catalog headings and decision lines](patterns.md). The mapping below
describes technical options; a possible recognizer is not approved work unless its catalog
status is ACCEPTED or it falls within the stated MERGE scope.

**Current decisions:**

- Bounded-concurrency lint (P01): rejected; keep the existing explicit-concurrency rule.
- Handwritten admission predicates (P06): accepted as `no-handwritten-admission-predicate`;
  detect explicit unknown/any-to-domain type predicates in configured admission source.
  General predicate verification and framework-boundary recognition (P22) remain deferred.
- Production cleanup scope (P26): deferred; keep the existing test-only cleanup rule.

Also accepted: add `no-module-level-mutable-state` and extend `no-stateful-effect-construction`
for captured collection mutation. Scope and exceptions are recorded in the
[SL13 follow-ups](skill-lint-rules.md#sl13--reuse-atomic-state-and-lazy-construction-checks-reuse).
The mapping below records technical possibilities, not an implementation backlog.

## What counts as coverage

A warning about a nearby cast, typeof, optional field or environment read is not proof of the
proposed guarantee. Conversely, an existing native rule should be configured and tested before
adding a duplicate custom rule. Reuse shared AST helpers where useful without claiming the
old rule already owns a different semantic policy.

The current plugin uses syntax and lexical bindings. It cannot generally resolve arbitrary
call return types, evaluate conditional types, prove complete schema validation, or infer
upstream collection bounds. Typed proposals need an actual type-aware implementation path;
do not simulate one by guessing that every function named save returns an Effect.

**Reuse** means current behavior already addresses a relevant part. **Extend** means a small,
backward-compatible option/recognizer preserves the rule's purpose. **Native** means prefer
existing Oxlint/compiler checks. **New** means a separate narrow policy. **Proof** means a
domain invariant/owner and executable adversarial test remain necessary.

## Existing rules: exact scope matters

| Existing rule                                                                           | Current guarantee                                                                             | What it does not establish                                                                                     |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [no-implicit-effect-concurrency](../src/rules/effect/no-implicit-effect-concurrency.ts) | Recognized imported Effect combinators have an explicit concurrency property                  | A finite bound: tests explicitly permit unbounded. An arbitrary property expression is not a validated budget. |
| [no-shallow-json-domain-cast](../src/rules/typescript/no-shallow-json-domain-cast.ts)   | Reports directly recognized JSON.parse admission spellings outside allowed boundaries         | A named decoder is complete, an HTTP generic was validated, or stringify is an injective identity codec        |
| [no-swallowed-cleanup-error](../src/rules/typescript/no-swallowed-cleanup-error.ts)     | In tests, flags directly chained Promise cleanup catches with narrow empty/undefined handlers | Production recovery, arbitrary helper chains, Effect Cause preservation or terminal settlement                 |
| [no-promise-microtask-barrier](../src/rules/typescript/no-promise-microtask-barrier.ts) | In tests, recognizes bare await Promise.resolve() with a global Promise binding               | Effect.yieldNow, bounded retry, or readiness acknowledgments                                                   |
| [no-effect-ref-read-then-write](../src/rules/effect/no-effect-ref-read-then-write.ts)   | Recognized Ref.get then Ref.set on the same lexical ref                                       | Replacement-token ownership, transaction atomicity, cross-request uniqueness, or future capacity reservation   |

Related rules also have deliberately narrower purposes:

| Existing rule                                                                         | Relevance and boundary                                                                                                                                  |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [no-known-value-widening](../src/rules/typescript/no-known-value-widening.ts)         | Value-flow/annotation checks; not evaluation of arbitrary conditional type projections. Tests allow simple literal-to-primitive widening.               |
| [no-direct-process-env](../src/rules/typescript/no-direct-process-env.ts)             | Environment access ownership; moving an insecure fallback into an allowed config module preserves the flaw.                                             |
| [no-inward-module-dependency](../src/rules/typescript/no-inward-module-dependency.ts) | Configured relative import boundaries can keep projections away from repository/adapter modules. It does not trace indirect I/O.                        |
| [no-object-freeze](../src/rules/typescript/no-object-freeze.ts)                       | Advisory review of freezing; snapshots can legitimately require it. It proves neither deep ownership nor permission to expose mutable canonical values. |
| [no-raw-try-catch](../src/rules/typescript/no-raw-try-catch.ts)                       | Restricts raw catch syntax in selected files; it does not make broad Effect recovery semantically correct.                                              |

## Full mapping

### P01–P05

| ID / pattern                    | Existing or native coverage                                                                                                                                        | Decision                                                                                                                                                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P01 dynamic fanout              | Explicit Effect concurrency rule is partial; Promise fanout is not covered                                                                                         | **New:** dynamic Promise.all/allSettled review warning with fixed-tuple/approved bounded helper recognition. Optional Effect policy for explicit unbounded concurrency is distinct. **Proof:** peak work and sibling cancellation. |
| P02 nullable transform fallback | Nullish-contract and optional-property rules may flag declarations, not loss of a valid callback result                                                            | **New typed warning** or configured transform API policy. No generic ban on ??, Option or null. **Proof:** exact null/undefined output and generic witness relationship.                                                           |
| P03 negative tail count         | No current zero-capacity protection                                                                                                                                | **New review warning** for computed negative tail counts, allowing positive-count witnesses/approved helpers. Prescribe Effect Array.takeRight. **Proof:** zero and accepted count boundaries.                                     |
| P04 secret fallback             | Reuse environment ownership rule; secret scanners cover some actual credentials, not public development strings                                                    | **New configured policy** for declared credential sources/fallbacks, including recognized Config fallback combinators. **Proof:** absent/invalid config fails before listening.                                                    |
| P05 coercive parsing/defaults   | Native strict-boolean-expressions can catch numeric truthiness with allowNumber:false; radix only requires radix. prefer-nullish-coalescing overlaps some defaults | **Native first** for truthiness; **new boundary policy** for prefix/coercive parsing and malformed-element repair. Schema full representation/range checks remain necessary. No automatic parseInt→Number or                       |     | →?? repair. |

### P06–P10

| ID / pattern                    | Existing or native coverage                                                                                           | Decision                                                                                                                                                                                                              |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P06 shallow predicates          | typeof/return-annotation/unknown policies flag syntax; TypeScript trusts predicate claims                             | **New configured predicate/decoder policy.** Derive admitted types from Schema; allow identity/brand/already-validated discriminant guards. **Proof:** malformed nested input rejects structurally.                   |
| P07 unwitnessed output generics | Native typescript/no-unnecessary-type-parameters exists; exact reviewed Effect signature detection remains unverified | **Native first + negative API type tests.** Do not duplicate or ban legitimate schema/factory witnesses.                                                                                                              |
| P08 serialization as identity   | Existing JSON rule covers parse admission, not stringify or delimiter key injectivity                                 | **New optional identity-owner restrictions/review diagnostics**, not a global JSON/join ban. **Proof:** round trips, collisions, unsupported values, canonical ordering and guard-observable distinctions.            |
| P09 stale finalizer deletion    | Ref read/write rule is unrelated to Map registration replacement                                                      | **Proof/owner:** removeIfCurrent token API. Restrict bypasses in configured registry modules after establishing that API. Global Map.delete ban is incorrect.                                                         |
| P10 yield-only polling          | Promise test barrier and numeric-duration rules do not recognize capacity polling                                     | **New narrow review diagnostic** on imported yield-only retry shapes. Prescribe Queue.offer or Semaphore; allow bounded yielding after useful work. **Proof:** no polling while blocked and terminal wakeup behavior. |

### P11–P15

| ID / pattern                       | Existing or native coverage                                                                                        | Decision                                                                                                                                                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P11 discarded Effect/Result/Exit   | Native no-floating-promises covers Promise, not these types; no-unused-expressions permits calls                   | **New typed must-use candidate.** A limited import-bound syntax recognizer must advertise its limits. Gather integrated recurrence before defaults. Distinguish lazy work never executed from materialized outcomes ignored. |
| P12 lossy Cause                    | Expected-failure-as-defect/manual-error-tag rules concern construction/spelling; cleanup Promise rule is different | **New optional conversion-owner policy + proof.** Preserve complete Exit/Cause through one reviewed boundary; display summaries with retained evidence are valid.                                                            |
| P13 finite primitive union erasure | no-known-value-widening does not semantically evaluate conditional helpers                                         | **API type laws first.** A primitive-projection recognizer could be a new advisory rule; changing current widening semantics would not be surgical.                                                                          |
| P14 late depth limit               | Complexity/file-size rules cannot establish pre-expansion admission bounds                                         | **Proof/owner.** Gate a bounded traversal before recursive decode; optionally restrict admission to approved helpers. No broad recursive Schema ban.                                                                         |
| P15 hidden I/O in projection       | Existing configured import boundaries and native no-restricted-imports/properties can enforce direct ownership     | **Reuse configuration first.** Specific eager-call recognition can extend construction rules only within their existing construction scope. General purity and N+1 query guarantees need tests/architecture.                 |

### P16–P20

| ID / pattern                       | Existing or native coverage                                                                                        | Decision                                                                                                                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P16 inline registration completion | Unsafe-fiber/scope rules do not establish callback ordering                                                        | **Proof/owner:** approved Effect.callback or scoped subscription adapter; optional restriction on bypass registration calls. Test inline completion and reentrancy.            |
| P17 shared work caller lifetime    | Acquired scopes can still have the wrong owner; runner/fiber restrictions do not prove independence                | **Proof/owner:** owner-scoped fork/Deferred receipt and atomic installation. Test leader/follower cancellation, pre-start disposal and owner shutdown.                         |
| P18 partial settlement             | Native no-misused-promises handles async void callbacks, not synchronous callback throws midway through settlement | **Proof/owner:** stage fallible extension work and implement one total all-exit settlement operation. Generic “callback after mutation” rules are too noisy.                   |
| P19 nonatomic DB mutation          | Ref rule/await-loop policies do not establish real transaction membership                                          | **Adapter-specific owner restriction + rollback proof.** All logical writes use the same actual transaction; sequencing through Effect is insufficient.                        |
| P20 auxiliary collection growth    | File/service-size or concurrency rules do not bound retained bookkeeping                                           | **Proof/owner**, optionally restrict unscoped strong collections outside configured owners. Fixed-domain registries and documented process-static registration are legitimate. |

### P21–P25

| ID / pattern                    | Existing or native coverage                                                                           | Decision                                                                                                                                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P21 terminal capacity reserve   | Safe-integer/source-literal checks do not account for future obligations                              | **Reservation owner + model/boundary proof.** Generic lint cannot infer lifecycle reserve counts. Restrict bypass increments only once owner APIs exist.                                       |
| P22 framework type trust        | Concrete request generics need no assertion; unsafe-any rules cannot detect fabricated concrete types | **New framework-aware boundary policy.** Recognize approved schema/type providers, inherited hooks and wrappers; test actual parser output through routes.                                     |
| P23 copying comparison identity | Freeze/readonly/cast policies do not relate copying to identity-sensitive equality                    | **Owner/model proof.** Separate captured witnesses from owned values; do not ban copying or require deep equality universally.                                                                 |
| P24 recursive ownership copying | Complexity checks do not bound runtime recursion depth                                                | **Stack/work-budget proof** and approved copier owner. Iteration alone does not bound edges/bytes or preserve identities. A blanket recursion ban is wrong.                                    |
| P25 uniqueness precheck         | Transactions alone do not reserve a candidate across concurrent requests                              | **Unique constraint/write owner + concurrency proof.** Centralize exact typed conflict mapping; bounded retry must make progress and respect isolation. No general ban on reads before writes. |

### P26–P29

| ID / pattern                     | Existing or native coverage                                                                                     | Decision                                                                                                                                                                                                               |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P26 broad recovery               | Raw catch already restricted; Promise cleanup swallowing is currently test-only                                 | **Extend** cleanup rule with optional production scope for the same narrow cleanup pattern. General tagged recovery/Cause handling is a **separate policy/proof**, not that small extension.                           |
| P27 yield as test acknowledgment | Existing microtask rule only recognizes Promise.resolve in tests                                                | **New Effect sibling** sharing import/test helpers, with explicit scheduler-test exceptions. Require Deferred handshakes; a yield is valid in tests exercising the scheduler itself.                                   |
| P28 quadratic membership         | Native unicorn/prefer-set-has covers some local arrays but misses tested parameter-based nested filter/includes | **Native first.** Consider a new narrow rule only for demonstrated misses and measurable input size; preserve membership/duplicate/mutation semantics. Existing filter-map/reducer-copy rules have different purposes. |
| P29 shallow evidence alias       | Existing Object.freeze advisory flags the spelling, not retained payload ownership                              | **Integration mutation proof.** Do not add a duplicate freeze rule or call this an integrated bug before proving producer preconditions. Data/readonly/freeze alone do not establish deep ownership.                   |

## Which edits really are small?

### Reuse/configure without changing implementation

1. Use no-inward-module-dependency profiles or native import restrictions for P15 and approved
   owner boundaries. The existing custom rule resolves relative imports; package/path aliases
   need appropriate native restrictions or a separately tested resolver extension.
2. Configure native strict-boolean-expressions for P05, unnecessary-type-parameters for P07,
   and prefer-set-has for P28. Validate real project diagnostics before claiming exact coverage.
3. Keep current JSON.parse, environment ownership and raw catch policies. They provide useful
   partial protection, but do not satisfy P04/P06/P22/P26 by themselves.

### Surgical behavior extension

**Deferred; not selected for implementation.** The earlier candidate was to extend
**no-swallowed-cleanup-error** with an optional production scope
and configurable cleanup method names, preserving the current test-only default and narrow
handler detection. Add a diagnostic variant appropriate to production instead of claiming
the code only affects a test. This catches the same cleanup Promise pattern in more files;
it does not establish selective Effect recovery or full Cause retention.

Specific eager I/O call recognition could extend the existing Effect construction rules only
when the bad call occurs in the scope those rules already inspect. Do not call arbitrary
projection purity a small construction-rule change.

### Surgical message improvements

| Rule                           | More useful Effect prescription                                                                                   | Limit to retain                                                                        |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| no-direct-process-env          | “Read through Config at the configured composition boundary; use required validated Redacted config for secrets.” | Ordinary environment settings can have legitimate defaults.                            |
| no-shallow-json-domain-cast    | “Decode the complete admitted domain with Schema.decodeUnknownEffect or decodeUnknownResult.”                     | Calling Schema on only the version/header is insufficient.                             |
| no-implicit-effect-concurrency | “Use explicit concurrency:1 for ordered work or a finite application budget for independent work.”                | Preserve current acceptance of explicit unbounded unless a separate policy is enabled. |
| no-promise-microtask-barrier   | “Await a Deferred readiness receipt or the test scheduler's explicit signal; use TestClock for time.”             | Do not claim every timing concern is a clock concern.                                  |
| no-swallowed-cleanup-error     | “Assert the cleanup Exit/failure or let it fail the test; production owners must retain/report cleanup Cause.”    | Promise scope expansion does not detect Effect.ignore or arbitrary Cause loss.         |

No message changes have been applied. Recommendations for a general TypeScript preset should
allow equivalent approved tools; an Effect profile can prescribe these exact APIs. Versioned
examples should follow the consumer's selected Effect major, not silently prescribe v4 to v3.

## Current build scope

Improve existing rule messages and pursue the selected service-owned-state and captured-collection
construction proposals from the [SL13 follow-ups](skill-lint-rules.md#sl13--reuse-atomic-state-and-lazy-construction-checks-reuse).
Add the accepted handwritten-admission-predicate rule within P06's explicit scope.
Do not implement bounded-concurrency, production-cleanup expansion, or broader ingress inference.

Typed must-use, nullable-transform, and broader scheduler checks remain deferred.
Other ownership, lifecycle, and transaction findings remain review and behavior-test obligations.

## Evidence and validation

Coverage was checked against the current 73-rule registry, relevant implementations/tests and
installed Oxlint 1.81 metadata. Native membership probing found prefer-set-has diagnostics for
local literal arrays/repeated includes, but not parameter-based nested filter/includes. Native
typed-rule availability is confirmed; exact typed Effect-generic diagnostics were not executed
successfully through standalone Oxlint because its optional tsgolint executable was absent.

The corpus stress profile disabled native correctness defaults to isolate this plugin. Its
silence is not evidence native correctness rules would miss the same code in a configured
application. Flow State already enables strict checking, noUncheckedIndexedAccess and
exactOptionalPropertyTypes; ordinary floating Promises and exhaustive-switch handling also
have existing native tooling. The old rewrite runtime is excluded by the project's lint scope,
so findings there are not proof that enabled rules failed to run correctly.

All 29 after-examples were extracted as independent modules and passed strict TypeScript
checking with noUncheckedIndexedAccess and exactOptionalPropertyTypes against Effect
4.0.0-rc.112. They also passed the current plugin with **all 73 registered rules enabled** in
both source and test-file contexts: 58 extracted modules, zero diagnostics. Architecture rules
received explicit example-package boundaries; the Flow State-only diagnostic policy is outside
these generic snippets' project scope. Before-examples intentionally violate policies.

The initial draft had 40 plugin diagnostics (35 spacing, two unknown contracts, one object
type, one return annotation and one type-only import). Those were repaired without rule
suppressions. The draft's Deferred-based readiness bridge also had a reproduced pre-start
interruption hole; the final owner-scoped Fiber.join example removes that bridge.

Independent focused probes passed for P02 transform absence/output, P03 tail capacity, P14
finite-depth decoding, P17 closed-owner and caller-local cancellation, P18 narrow atomic state
transition, P23 identity/isolation and P29 input/output mutation isolation. SQL examples were
typechecked but not run against a database driver; their transaction/constraint integration
still needs real database tests. Declared external collaborators are not implementations or
proofs of those collaborators. No whole workspace verification is claimed.

## Required regression coverage for a rule change

Each proposed recognizer needs source-derived invalid and corrected cases, shadowed/lookalike
identifiers, supported import aliases, one legitimate exception and tests for configuration
scope. Safe autofixes additionally need second-pass stability and semantic-preservation proof.
For semantic owners, pair static boundary checks with the actual cancellation, failure,
reentrancy, identity or resource-bound test; source-text assertions are not those proofs.
