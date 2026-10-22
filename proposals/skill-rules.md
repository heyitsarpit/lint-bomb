# Rules derived from the Effect and engineering skills

**Current lint selection:** [proposed-rules.md](proposed-rules.md) supersedes the proposal and
decision labels below. Three changes are accepted; one is proposed and one needs a decision.
Other additions from this catalog are rejected as additional lint work.
This file preserves earlier analysis. Rejection applies to additional lint work, not existing rules.

**Status: proposals for review. No new lint rule, default, or implementation is approved here.**

This catalog converts the two skill suites into individually judgeable recommendations. It includes
semantic rules for decision models, even when Oxc cannot enforce them. The 171 recommendations form
14 policy families. They are not a backlog of 171 lint rules.

Use the family index to find a topic. Each `[PROPOSED]` heading has a stable `SR` identifier.
Decide which guarantees matter before selecting enforcement. Prefer existing checks and configured
boundaries over another rule for each API.

## How to read an entry

- **When / rule:** applicability and the guarantee being requested.
- **Before → after:** source-derived pattern sketches, followed by the conditions that make them valid.
- **Exception / question:** preserve legitimate alternatives and make decisions independently gradeable.
- **Effect / enforcement:** name the relevant feature; separate its usefulness from Oxc feasibility.
- **Sources:** link exact skill lines. Upstream refinements are explicitly identified separately.

The sketches are not compiled replacement programs. Names stand for the application's actual
operations. An Effect wrapper, schema name, or scoped primitive alone does not establish the law.
Do not copy omitted validation, ownership, error handling, or cancellation obligations as empty code.
The existing [P01–P29 catalog](patterns.md) remains unchanged; related IDs identify overlap only.

### Evidence and version boundary

All 123 Markdown files in `skills/suites/effect` and `skills/suites/engineering` were read for
extraction. The extractors produced 245 source recommendations, consolidated below without removing
non-lintable requirements. Procedural and API-descriptive text was accounted for separately.

Upstream research inspected official Effect v4 source, pinned at
[`1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c`](https://github.com/Effect-TS/effect/tree/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c).
The checkout declares version 4.0.5; that does not establish that every commit API shipped in that
release. Its 32 refinements sharpen matching skill recommendations. They are additional source evidence,
not claims that the skills already contained those details. Upstream tests were read, not executed.
Selected rc.112 runtime probes and declaration checks are identified in the research records.

The consuming Flow State package was **4.0.0-rc.112 when these extracts were produced**. A separate
upgrade does not retroactively validate these sketches. Resolve the consuming version before
implementing diagnostics or examples; compile exact replacements against that version.

Stable import paths changed between these snapshots. In rc.112, HTTP, HTTP API, schema Model, and
SQL modules use `effect/unstable/...` paths. Latest v4 uses their promoted public module paths.
`SqlClient.afterCommit` was observed only in the investigated upstream commit. It is absent in
both inspected rc.112 and installed published 4.0.5, so it is not a current replacement prescription.
Property-test
options also changed from `fastCheck` to `arbitrary`. Do not mix those versions in a prescription.

### Existing policy and source conflicts

| Conflict                                                                  | Treatment in this proposal                                                                                                    |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Sources permit contextual runtime `typeof` checks                         | The user's complete runtime `typeof` ban prevails. Type-level `typeof` is a different operator.                               |
| Sources use `readonly`, `Readonly*`, or freezing                          | Keep the required ownership guarantee. Preserve legitimate contract exceptions; those spellings do not prove deep isolation.  |
| API references allow `Effect.promise` for nonrejecting work               | The engineering policy is stricter. Use its approved adapter policy in configured core directories; do not silently relax it. |
| Examples use unbounded concurrency                                        | Preserve fixed, proven bounds and explicit daemon contracts. Caller-sized external fanout needs its own finite budget.        |
| Effect internals use `any`, casts, unsafe mutation, and custom schedulers | Runtime implementation privileges are not application recommendations. Copy the law and proof obligation.                     |

A local nullish branch, exhaustive switch, direct tuple access, native collection method, or borrowed
value can be correct. Apply the entry's exception and configured project policy. Do not replace
those forms with more machinery merely to make code look more Effect-oriented.

### Coverage notation

**Direct** means an existing rule recognizes the stated syntax policy. **Partial** means related
syntax is covered; the full semantic law remains unproved. **None** means no matching check was
verified. A merged entry can contain different coverage levels across its component obligations.

Native typed rules are availability candidates, not claimed active checks. Optional `oxlint-tsgolint`
was absent during mapping. Decision models and behavioral/type proofs remain valid enforcement
choices when AST analysis is insufficient.

## Policy families

| Family                                                                                                 | Recommendations |
| ------------------------------------------------------------------------------------------------------ | --------------- |
| [Choose the smallest useful boundary](#choose-the-smallest-useful-boundary)                            | SR001–SR007     |
| [Admission, codecs, and domain representations](#admission-codecs-and-domain-representations)          | SR008–SR024     |
| [Closed values, types, and identity](#closed-values-types-and-identity)                                | SR025–SR039     |
| [Effect execution and foreign adapters](#effect-execution-and-foreign-adapters)                        | SR040–SR053     |
| [Failure, recovery, and time policy](#failure-recovery-and-time-policy)                                | SR054–SR064     |
| [Services, layers, configuration, and observability](#services-layers-configuration-and-observability) | SR065–SR078     |
| [Resource and child lifetimes](#resource-and-child-lifetimes)                                          | SR079–SR091     |
| [Concurrency, observation, and backpressure](#concurrency-observation-and-backpressure)                | SR092–SR109     |
| [Streaming, batching, caching, and durability](#streaming-batching-caching-and-durability)             | SR110–SR121     |
| [Host and network contracts](#host-and-network-contracts)                                              | SR122–SR128     |
| [API design and compatible evolution](#api-design-and-compatible-evolution)                            | SR129–SR142     |
| [Algorithms, simplification, and laws](#algorithms-simplification-and-laws)                            | SR143–SR152     |
| [Proofs through real owners](#proofs-through-real-owners)                                              | SR153–SR161     |
| [Application-specific owner and commit protocols](#application-specific-owner-and-commit-protocols)    | SR162–SR171     |

## Choose the smallest useful boundary

### SR001 — Choose Effect for an owned semantic responsibility [PROPOSED]

**When:** Choosing how an operation returns or composes work

**Rule:** Keep deterministic work plain. Use Result for recoverable synchronous failure and Effect
for capabilities, time, cancellation, concurrency, resources, or observation that must compose. Lift
Result once at the execution boundary.

**Before — pattern sketch:**

```text
Effect.succeed(normalize(value)) around an otherwise plain transformation
```

**After — pattern sketch:**

```text
const normalize = (value: string) => value.trim(); pure failures return Result; I/O returns Effect.
```

**Exception:** A public contract, lazy computation, or meaningful capability boundary can justify an
Effect around otherwise simple work. Plain functions must not conceal I/O.

**Decision question:** Which caller obligation does Effect remove here?

**Effect prescription:** Result.map/flatMap; Effect.fromResult; Effect.gen for a genuine sequence of
named execution steps.

**Existing coverage:** Partial. Custom: `no-constant-effect-flatmap`,
`no-stateful-effect-construction`, `no-eager-stateful-effect-succeed`. Related catalog: P15.

**Oxc / decision-model boundary:** Existing construction/style checks cover related syntax. Choosing
plain, Result, or Effect requires the operation's obligations; do not ban Effect.gen, succeed, or
fail globally.

**Skill evidence:** [F091:8–12](#f091); [F093:32–65](#f093); [F095:18–19](#f095); [F114:6–12](#f114); [F116:58–69](#f116); [F103:109–114](#f103); [F105:13–21](#f105); [F107:18–49](#f107); [F107:88–105](#f107).

### SR002 — Give cohesive concepts real boundaries [PROPOSED]

**When:** Module/helper/service structure is being designed.

**Rule:** Give each concept a boundary based on responsibility, dependencies, lifetime, or
substitution. Keep cohesive algorithms and single-caller helpers with their owner. Extract a wrapper
only when it reduces conceptual weight or owns a real contract.

**Before — pattern sketch:**

```text
A service for every helper; god service; Utils/Common drawer; splitting to meet arbitrary LOC target.
```

**After — pattern sketch:**

```text
Pure algorithm stays with its owner; promote only with independent contract or meaningful reuse; real service exposes substitutable capability.
```

**Exception:** Compatibility facades and pure planning phases can justify thin boundaries. A name,
file size, or unused export alone does not prove a bad abstraction.

**Decision question:** Does this boundary clarify an actual owner or merely add forwarding plumbing?

**Effect prescription:** Context.Service and Layer for real capability, substitution, or lifetime
seams; plain functions for local pure work.

**Existing coverage:** Partial. Custom: `no-generic-utility-module`, `no-god-service-shape`,
`no-large-production-file`, `no-inward-module-dependency`.

**Oxc / decision-model boundary:** Existing size, utility-module, and god-service checks are review
signals. Semantic cohesion and conceptual weight remain decision-model judgments.

**Skill evidence:** [F103:107–114](#f103); [F115:6–24](#f115); [F115:64–69](#f115); [F115:88–95](#f115); [F110:26–26](#f110); [F099:48–49](#f099).

### SR003 — Use pure composition helpers only for a concrete gain [PROPOSED]

**When:** Reshaping values, records, collections or pipelines

**Rule:** Prefer direct/native operations when clear; use pipe for immediate unary flow, flow for
reuse, Struct/Effect collections for actual type/value laws and Pipeable only for stable repeatedly
composed abstractions.

**Before — pattern sketch:**

```text
Effect wrapper for array mapping; reusable flow used once; collection-module import solely to rename native map
```

**After — pattern sketch:**

```text
Use a loop for early exit/state/allocation control; Struct.pick when typed projection solves a shape problem; implement Pipeable at an abstraction owner only.
```

**Exception:** A reusable generic pipeline or library abstraction may justify helpers despite a
small callsite.

**Decision question:** Which concrete law or repeated consumer work does this helper improve?

**Effect prescription:** Function.pipe/flow/compose; Struct; Array/Record/Tuple/Iterable;
Pipeable.pipeArguments

**Existing coverage:** Partial. Custom: `no-constant-effect-flatmap`.

**Oxc / decision-model boundary:** Constant flatMap is one covered simplification pattern; a
requirement for real semantics and appropriate plain/Effect composition remains a design decision.

**Source conflict:** RECIPES:195 recommends native filter(...).map(...), while lint-bomb
no-array-filter-map may reject it. Resolve allocation policy separately.

**Skill evidence:** [F093:85–91](#f093); [F094:189–196](#f094); [F094:283–311](#f094); [F094:365–380](#f094).

### SR004 — Return complete phase values [PROPOSED]

**When:** A workflow passes results between phases.

**Rule:** Return each phase result directly; attach resource and rollback obligations to acquisition
without an interruption gap.

**Before — pattern sketch:**

```text
let prepared; prepared = yield* prepare(input); let attached; attached = yield* attach(prepared);
```

**After — pattern sketch:**

```text
const prepared = yield* prepare(input); const attached = yield* attach(prepared);
```

**Exception:** Explicit cursors for dense-array capture and growing graph worklists remain valid. Do
not introduce attacker-sized allocation, recursion, wrapper cells, or complete phase-history
nesting.

**Decision question:** Does each phase return its current value and acquired-resource obligations?

**Effect prescription:** Effect.acquireRelease and scoped acquisition can bind cleanup to
acquisition; exact lifecycle policy still belongs to the owner.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P18, P19.

**Oxc / decision-model boundary:** No current rule proves all fallible work precedes mutation or no
interruption gap before rollback ownership.

**Skill evidence:** [F103:5–29](#f103).

### SR005 — Stage greenfield construction by ownership and contract [PROPOSED]

**When:** A genuinely new module is designed.

**Rule:** Define owner/boundary, domain/schema/outcomes, ports/public contracts, pure
policy/projection, live adapters, lifetime/runtime, curated exports, then proofs.

**Before — pattern sketch:**

```text
Start with generic service plumbing before domain or lifetime decisions.
```

**After — pattern sketch:**

```text
Domain-first construction order with explicit host edge and separate behavior/failure/cleanup/order/integration proofs.
```

**Exception:** Do not impose the full greenfield sequence on a surgical existing-code change.

**Decision question:** Are domain guarantees settled before implementation plumbing commits to a
shape?

**Effect prescription:** Schema/Result domain; Context.Service/Layer only at seams; scoped runtime
at host; @effect/vitest proofs.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No existing custom/native recognizer establishes this complete
semantic obligation: Define owner/boundary, domain/schema/outcomes, ports/public contracts, pure
policy/projection, live adapters, lifetime/runtime, curated exports, then proofs.

**Skill evidence:** [F115:155–167](#f115).

### SR006 — Verify exact Effect prescriptions against the consuming version [PROPOSED]

**When:** A diagnostic or code example prescribes an Effect API.

**Rule:** Verify exports, signatures and behavior against installed declarations and the lockfile;
record unresolved disagreements.

**Before — pattern sketch:**

```text
Recommend an API from a different Effect major because a cached reference mentions it.
```

**After — pattern sketch:**

```text
Select the installed version first; typecheck the replacement against its declarations.
```

**Exception:** Design intent may remain portable; exact member names remain version-specific.

**Decision question:** Does the proposed feature exist with these semantics in the consuming
version?

**Effect prescription:** Use the installed Effect package as authority; API references are
corroborating evidence.

**Existing coverage:** Partial. Custom: `no-context-tag`.

**Oxc / decision-model boundary:** The custom rule recognizes selected pre-v4 service constructors
only; it cannot certify every installed API/export/signature. Compiler/import checks are
exact-version partial evidence.

**Skill evidence:** [F001:11–24](#f001).

### SR007 — Preserve useful types and local exceptions when applying lint [PROPOSED]

**When:** A mechanical policy conflicts with a contract-required representation.

**Rule:** Simplify while preserving required behavior, validation, failures, cleanup, security,
accessibility, and public type information. Explain local exceptions by their owner and invariant.
Do not erase evidence to satisfy a lint warning.

**Before — pattern sketch:**

```text
Cast away readonly/unknown/error channel to satisfy broad ban.
```

**After — pattern sketch:**

```text
Retain required public shape and document local contract/inference exception; revisit configured policy conflict explicitly.
```

**Exception:** An approved contract change can alter obligations. Classes, interfaces, aliases,
generics, promises, throws, barrels, and large files require context rather than blanket rejection.

**Decision question:** Does the mechanical fix weaken the observable contract?

**Effect prescription:** Preserve Effect A/E/R and Result channels. Substitute a native capability
only when its laws meet the original contract.

**Existing coverage:** Partial/None. Custom: `no-widen-then-assert`, `no-escape-hatch-assertion`,
`require-safety-comment-for-type-assertion`, `prefer-inferred-return-types`.

**Oxc / decision-model boundary:** Existing style checks recognize forms, not behavior preservation.
Require the original proof obligations and review intentional suppressions.

**Source conflict:** Source permits typeof at appropriate boundaries; user explicitly requires
runtime typeof fully banned. User decision overrides that source permission. Source permits
contract-required readonly and freeze; current bans must not be treated as authority to erase
contract-required types/ownership.

**Skill evidence:** [F115:142–153](#f115); [F112:54–64](#f112); [F114:89–96](#f114); [F110:8–10](#f110); [F111:65–66](#f111); [F111:128–130](#f111).

## Admission, codecs, and domain representations

### SR008 — Decode untrusted data once into its final model [PROPOSED]

**When:** HTTP, CLI, serialized, stored or message data enters trusted code

**Rule:** Admit complete external data through one decoder owner. Derive boundary types from
executable schemas, normalize into the final domain, and capture a stable owned observation before
passing it inward. Preserve decoder services and parse diagnostics.

**Before — pattern sketch:**

```text
A shallow predicate or assertion makes external data a domain object; nested services repeat coercion
```

**After — pattern sketch:**

```text
Schema.decodeUnknownEffect(DomainSchema)(external); pure service-free callers use decodeUnknownResult.
```

**Exception:** A sound existing decoder or proven public-type relationship is valid. A new trust
boundary needs fresh admission. Typed inputs may still need refinement checks; hostile
accessor/proxy stability and diagnostic precedence remain contractual. Preserve identity where
borrowing is permitted.

**Decision question:** Where does trust begin and which malformed cases are rejected?

**Effect prescription:** Schema.decodeUnknownEffect or decodeUnknownResult; nested schemas, brands,
transformations, defaults, and optionality normalization as required. Copying is a separate
ownership obligation.

**Existing coverage:** Partial. Custom: `no-shallow-json-domain-cast`, `no-runtime-typeof`,
`no-unknown`, `require-safety-comment-for-type-assertion`. Native candidates:
`typescript/no-unsafe-assignment`, `typescript/no-unsafe-argument`,
`typescript/no-unsafe-member-access`, `typescript/no-unsafe-return`. Related catalog: P06, P22, P14,
P29.

**Oxc / decision-model boundary:** Existing JSON, assertion, typeof, unknown, and unsafe-flow checks
cover parts. Configured decoder/type-provider boundaries can require approved admission paths; no
AST check proves complete validation or once-only ownership.

**Source conflict:** Current broad no-unknown policy can conflict with legitimate unvalidated
inputs/foreign causes. Scope by admission boundary, do not erase evidence.

**Skill evidence:** [F093:75–81](#f093); [F092:47–66](#f092); [F094:160–166](#f094); [F070:131–163](#f070); [F101:50–74](#f101); [F116:6–28](#f116); [F105:13–21](#f105); [F105:38–43](#f105); [F106:3–11](#f106); [F109:6–18](#f109); [F110:16–16](#f110); [F111:34–34](#f111).

### SR009 — Report invalid states at the earliest sound boundary [PROPOSED]

**When:** An invalid request or defect can be rejected before more work proceeds.

**Rule:** Fail at compile time when possible and otherwise at the earliest boundary that establishes
invalidity.

**Before — pattern sketch:**

```text
Mutate persistent state and only then reject a malformed identifier.
```

**After — pattern sketch:**

```text
Reject the malformed identifier before the mutation starts.
```

**Exception:** Do not reject incomplete intermediate state that an allowed construction phase
legitimately permits.

**Decision question:** Does the implementation fail at compile time when possible and otherwise at
the earliest boundary that establishes invalidity?

**Effect prescription:** Use Schema at external admission and typed errors for expected invalid
requests; fail fast is not a license to die on recoverable input.

**Existing coverage:** Partial. Custom: `no-shallow-json-domain-cast`,
`no-local-definite-assignment`. Native candidates: `typescript/no-unsafe-type-assertion`. Related
catalog: P14.

**Oxc / decision-model boundary:** Some bypasses are reported; earliest sound validation and allowed
intermediate states are semantic.

**Skill evidence:** [F099:73–73](#f099); [F111:34–34](#f111).

### SR010 — Do not confuse representation guards with complete validation [PROPOSED]

**When:** Code uses tag, property, collection-length or wrapper guards.

**Rule:** Trust a guard only for the fact it establishes. Tags, markers, property presence, and
collection length do not validate nested payloads. Test reusable refinements for both runtime truth
and inferred narrowing.

**Before — pattern sketch:**

```text
Data.taggedEnum<State>().$is("Ready")(input); // treated as proof of the entire Ready payload
```

**After — pattern sketch:**

```text
const Ready = Schema.TaggedStruct("Ready", { value: Schema.String });
const decodeReady = Schema.decodeUnknownEffect(Ready);
```

**Exception:** A tag guard over an admitted union, a length guard over typed elements, or a simple
local branch can be sufficient. Reusable Predicate composition does not replace structural decoding.

**Decision question:** Does this guard validate the payload, or only its outer representation?

**Effect prescription:** Schema for full external admission; Predicate, Data.$is, and tuple guards
for their documented narrowing facts.

**Existing coverage:** Partial. Custom: `prefer-inferred-return-types`, `no-runtime-typeof`,
`no-shallow-json-domain-cast`, `no-unknown`, `require-safety-comment-for-type-assertion`. Native
candidates: `typescript/no-unsafe-assignment`, `typescript/no-unsafe-argument`. Related catalog:
P06, P22.

**Oxc / decision-model boundary:** Existing predicate annotation/typeof checks cannot establish
soundness. Approved guard factories and adversarial runtime plus negative type tests provide
stronger evidence.

**Upstream refinement (US01):** An rc.112 probe confirmed $is(Ready) accepts a Ready tag with the
wrong payload type. Schema.brand adds nominal distinction, not extra value checks. Latest brand
metadata differs from rc.112; neither validates payloads. Keep Data constructors/guards for already
admitted variants.

**Upstream evidence:** [F138:516–535](#f138); [F138:633–646](#f138); [F136:2826–2873](#f136); [F154:104–165](#f154); [F171:175–208](#f171).

**Skill evidence:** [F013:142–145](#f013); [F083:31–38](#f083); [F083:181–201](#f083); [F053:72–87](#f053); [F094:357–363](#f094).

### SR011 — Separate nominal identity from runtime validity [PROPOSED]

**When:** Distinct domain identifiers share a primitive representation.

**Rule:** Use nominal distinctions when equal primitive representations describe non-interchangeable
concepts. Decode external validity before trusted construction. Preserve the admission proof through
private trusted operators, brands where necessary, and controlled mutation.

**Before — pattern sketch:**

```text
type UserId = string; type OrderId = string; // interchangeable
// Or cast untrusted input to a brand.
```

**After — pattern sketch:**

```text
const UserId = Schema.String.pipe(Schema.brand("UserId"));
const decodeUserId = Schema.decodeUnknownEffect(UserId);
```

**Exception:** A brand does not add runtime checks or alias isolation. Trusted internal values may
use Brand.nominal. Do not brand open strings without a real domain distinction.

**Decision question:** Is the need type separation, runtime validation, or both?

**Effect prescription:** Schema checks followed by Schema.brand; Brand.nominal for already trusted
identity; an owning Ref/service when admitted state changes.

**Existing coverage:** Partial. Custom: `no-escape-hatch-assertion`,
`require-safety-comment-for-type-assertion`. Native candidates:
`typescript/no-unsafe-type-assertion`. Related catalog: P06, P29.

**Oxc / decision-model boundary:** Assertion checks and native unsafe-type-assertion cover casts.
Nominal necessity, non-forgeable admission, and refinement preservation require decoder tests and
rejected-call type tests.

**Skill evidence:** [F003:5–5](#f003); [F003:23–45](#f003); [F070:282–289](#f070); [F105:15–17](#f105); [F108:70–73](#f108).

### SR012 — Keep relational validation in the admission owner [PROPOSED]

**When:** Valid fields can form an invalid combination, such as a duplicate key or initial state
outside its children.

**Rule:** Compose named domain validators into the schema and attach each failure to its responsible
field.

**Before — pattern sketch:**

```text
const Node = Schema.Struct({ initial: Schema.String, children: Schema.Array(Schema.String) });
// Later execution notices initial is not a child.
```

**After — pattern sketch:**

```text
const NodeFields = Schema.Struct({ initial: Schema.String, children: Schema.Array(Schema.String) });
const Node = NodeFields.check(Schema.makeFilter(node =>
  node.children.includes(node.initial) || { path: ["initial"], issue: "Initial must be a child" }));
```

**Exception:** Domain algorithms should stay named and readable. Schema composes validation and
diagnostics; it need not inline the algorithm.

**Decision question:** Are cross-field rules checked before execution, with diagnostic paths naming
the broken relationship?

**Effect prescription:** Schema.makeFilter and schema checks with path-specific issues.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Validation location and responsible-field diagnostics need
boundary examples and proofs, not mandatory inline algorithm syntax.

**Skill evidence:** [F106:43–71](#f106); [F109:59–65](#f109).

### SR013 — Reuse schema shape only across related contracts [PROPOSED]

**When:** Sharing or translating schema fields

**Rule:** Derive shared fields only for semantically related schemas. After projection or extension,
review every whole-object relation and reapply the checks the resulting shape requires. Use explicit
mapping between unrelated concepts.

**Before — pattern sketch:**

```text
Spreading .fields between unrelated transport and domain records solely because names match
```

**After — pattern sketch:**

```text
Reuse fields for versioned variants; explicitly map transport status into domain lifecycle state.
```

**Exception:** Field checks remain attached to their fields; mapFields drops parent checks by
default. unsafePreserveChecks requires evidence that its predicate domain remains valid. A projected
shape may intentionally need no former relation. Schema.toType describes decoded data, not the
original wire transform.

**Decision question:** Are these fields the same concept or merely the same shape?

**Effect prescription:** Schema fields/mapFields and named Schema.makeFilter checks on the resulting
schema. Verify field-derivation APIs against the installed version.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No existing rule proves semantic schema relationships. A
configured unsafePreserveChecks recognizer can request evidence; targeted relation-preservation
tests remain necessary.

**Upstream refinement (US02):** Both source snapshots drop whole-object mapFields checks unless
unsafePreserveChecks is selected. An rc.112 extension probe accepted a relation the original schema
rejected. Reattach valid checks to the resulting shape; preserve checks unsafely only when their
predicate domain remains intact.

**Upstream evidence:** [F136:1276–1307](#f136); [F143:3519–3552](#f143); [F166:1012–1030](#f166).

**Skill evidence:** [F094:176–183](#f094); [F106:31–41](#f106); [F105:50–51](#f105); [F070:331–361](#f070).

### SR014 — Preserve codec directions and required services [PROPOSED]

**When:** A schema transforms between encoded and decoded representations.

**Rule:** Keep Type, Encoded, DecodingServices and EncodingServices separate; do not erase the
transformation to satisfy a call.

**Before — pattern sketch:**

```text
Treat Schema.toType(codec) as interchangeable with the original wire decoder.
```

**After — pattern sketch:**

```text
const decodeNumber = Schema.decodeUnknownEffect(Schema.NumberFromString);
const encodeNumber = Schema.encodeEffect(Schema.NumberFromString);
```

**Exception:** Use Schema.toType deliberately for whole decoded data, without replaying input
transformations. Use toEncoded deliberately for encoded-side validation.

**Decision question:** Which representation and service direction does this boundary accept?

**Effect prescription:** Schema.Codec.Encoded, DecodingServices and EncodingServices;
Schema.toType/toEncoded only for intentional views.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Codec representation and environment direction cannot be inferred
as a generic AST invariant; retain version-sensitive decision rule and negative type/runtime
round-trip proofs.

**Upstream refinement (US05):** Construct parsers once per stable schema/configuration owner. Use
Effect parsers inside Effect so parse failures and decoding/encoding service channels remain
visible. A throwing sync parser belongs at an intentionally throwing boundary. Dynamic schemas need
scoped/keyed retention, not an unbounded global parser cache.

**Upstream evidence:** [F123:1–43](#f123); [F171:175–181](#f171); [F143:5663–5669](#f143).

**Skill evidence:** [F070:61–109](#f070); [F070:348–361](#f070).

### SR015 — Represent absence without collapsing meaningful values [PROPOSED]

**When:** Optional values cross multiple transforms or an immediate fallback

**Rule:** Normalize equivalent wire absence once. Use Option when absence must compose and tagged
alternatives when missing, null, undefined, empty text, or zero mean different operations. Eliminate
absence through an explicit boundary policy.

**Before — pattern sketch:**

```text
Repeated ad hoc null checks; treating null, omitted, zero and empty text as identical without a contract
```

**After — pattern sketch:**

```text
Option.fromUndefinedOr(value) when null remains meaningful; Option.match at the boundary.
```

**Exception:** A single local branch may remain plain. PATCH omission can mean leave unchanged while
null means clear. Some(undefined) differs from None. Void commands are not optional domain values.

**Decision question:** Are null, undefined, omission, empty text and zero interchangeable here?

**Effect prescription:** Option map/flatMap/match; precise fromUndefinedOr/fromNullOr/fromNullishOr
constructors; Schema.OptionFromOptionalNullOr only for equivalent wire absence.

**Existing coverage:** Partial. Custom: `no-nullish-function-contracts`,
`no-optional-domain-properties`. Related catalog: P02.

**Oxc / decision-model boundary:** Existing nullish and optional-property policies recognize syntax.
They do not establish which absence distinctions the domain permits collapsing. Preserve configured
project restrictions and local exceptions.

**Source conflict:** Local nullable unions and optional chaining are expressly allowed here; broad
existing nullish/domain-optional bans need scoped reconciliation.

**Skill evidence:** [F093:21–26](#f093); [F093:67–72](#f093); [F094:99–117](#f094); [F094:313–339](#f094); [F070:299–329](#f070); [F046:120–133](#f046); [F106:80–107](#f106).

### SR016 — Normalize encoded optionality into required domain fields [PROPOSED]

**When:** A schema admits omitted, undefined or null encoded values

**Rule:** Match optionalKey/optional/nullish representation to the wire contract; decode defaults
before trusted code when the domain requires a value.

**Before — pattern sketch:**

```text
Making trusted domain fields optional to avoid normalizing external input
```

**After — pattern sketch:**

```text
Use Schema.optionalKey for omission-only input, then a schema-owned default yielding a required domain field.
```

**Exception:** Retain optionality if absence itself remains domain information.

**Decision question:** Which distinctions must survive decoding?

**Effect prescription:** Schema.optionalKey; Schema.optional; Schema.Null/Undefined/Nullish
(version-sensitive)

**Existing coverage:** Partial. Custom: `no-nullish-function-contracts`,
`no-optional-domain-properties`. Related catalog: P02.

**Oxc / decision-model boundary:** Raw absence syntax is covered; meaning-preserving normalization,
defaults and legitimate local branches require semantic policy. Stricter existing policy must not
silently override source conditionality.

**Skill evidence:** [F094:168–174](#f094); [F092:47–54](#f092).

### SR017 — Distinguish decoding defaults from constructor defaults [PROPOSED]

**When:** A schema supplies defaults.

**Rule:** Select defaults at the boundary whose omission semantics they implement. Keep decoding-key
defaults distinct from constructor defaults. Reject malformed present values instead of silently
replacing them.

**Before — pattern sketch:**

```text
Use Schema.withConstructorDefault expecting a wire decoder to accept omitted fields.
```

**After — pattern sketch:**

```text
const RetryInput = Schema.Struct({
  attempts: Schema.Int.pipe(Schema.withDecodingDefaultKey(Effect.succeed(3))),
});
```

**Exception:** Use Option when absence remains meaningful. Present undefined need not trigger a
key-omission default. Defaults require domain justification, including numeric bounds.

**Decision question:** Should omission be accepted during decoding, construction, or neither?

**Effect prescription:** Schema.withDecodingDefaultKey for permitted wire omission;
Schema.withConstructorDefault for internal construction only. Verify installed missing-key behavior.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P04, P05.

**Oxc / decision-model boundary:** No generic AST check can infer omission semantics. Decoder and
constructor fixtures must distinguish missing, undefined, invalid, and valid explicit values.

**Skill evidence:** [F070:363–391](#f070); [F106:101–126](#f106).

### SR018 — Choose validation accumulation and phase order explicitly [PROPOSED]

**When:** Validation has independent errors or prerequisite checks.

**Rule:** Choose independent-error accumulation or ordered failure deliberately. Preserve
prerequisite phases, diagnostic paths, and contractual error precedence. Run later validation only
when its inputs are valid.

**Before — pattern sketch:**

```text
Assume { errors: "all" } enforces prerequisites or an algorithm-specific admission order.
```

**After — pattern sketch:**

```text
const Window = Schema.Struct({ start: Schema.Int, end: Schema.Int }).check(
  Schema.makeFilter(({ start, end }) => start <= end || { path: ["end"], issue: "Must follow start" }),
);
const decodeWindow = Schema.decodeUnknownEffect(Window, { errors: "all" });
```

**Exception:** Merging passes or parallelizing checks is valid when observable precedence and
prerequisites remain unchanged. errors:all does not itself establish phase ordering.

**Decision question:** Can later checks run meaningfully after earlier failures?

**Effect prescription:** Result.flatMap for ordered pure phases; Schema.makeFilter and intentional
decoder errors:all; aborting checks only under the installed API's verified semantics.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Explicit concurrency syntax does not prove validation
independence or precedence. Test multiple-invalid-field cases and phase short-circuiting.

**Skill evidence:** [F070:331–346](#f070); [F106:67–71](#f106); [F107:18–22](#f107); [F105:42–43](#f105).

### SR019 — Bind contextual admission to a stable explicit context [PROPOSED]

**When:** Admission depends on a registry, catalog, parent, or registered descriptor.

**Rule:** Pass the context into a schema factory, reuse the decoder per stable context, and validate
exact identity when identifiers do not prove membership.

**Before — pattern sketch:**

```text
Read a global registry during pricing; accept any descriptor whose id matches a registered descriptor.
```

**After — pattern sketch:**

```text
const makeSkuSchema = (skus: Set<string>) =>
  Schema.String.check(Schema.makeFilter(sku => skus.has(sku) || "Unknown SKU"));
// Construct once per owned, stable catalog snapshot.
```

**Exception:** Mutating the captured Set changes admission rules. Identity-based domains require
membership by object identity rather than this string example.

**Decision question:** Is validation tied to an explicit stable context, and does membership use the
domain’s actual identity law?

**Effect prescription:** Schema factory and owned context; service or Ref when the context itself
changes.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P23.

**Oxc / decision-model boundary:** Captured contextual Set lifetime and exact identity membership
are not established by typed schema factory syntax.

**Skill evidence:** [F106:73–78](#f106); [F105:34–43](#f105).

### SR020 — Keep representations and cross-module invariants coherent [PROPOSED]

**When:** Several modules encode or interpret the same state.

**Rule:** Centralize canonical representation and make boundary invariants explicit.

**Before — pattern sketch:**

```text
One module uses null for absent state while another treats null as a published value.
```

**After — pattern sketch:**

```text
A canonical representation and owner API distinguish absence, value, and terminal state.
```

**Exception:** Separate wire and in-memory representations may differ when explicit codecs preserve
the required distinctions.

**Decision question:** Does the implementation centralize canonical representation and make boundary
invariants explicit?

**Effect prescription:** No Effect prescription follows from this principle; select Effect only when
it provides the required guarantee.

**Existing coverage:** Partial. Custom: `no-parallel-diagnostic-errors`.

**Oxc / decision-model boundary:** FlowState-specific rule prevents recognized extra Diagnostic-like
constructors, not every canonical representation divergence.

**Skill evidence:** [F111:60–62](#f111); [F110:14–17](#f110).

### SR021 — Use representations that establish collection guarantees [PROPOSED]

**When:** Every declared finite key must be covered, or a collection must contain at least one
element.

**Rule:** Represent required finite coverage and nonemptiness directly rather than repairing missing
values or asserting non-null entries later.

**Before — pattern sketch:**

```text
const first = targets[0]!;
const enabled: Record<string, boolean> = {};
```

**After — pattern sketch:**

```text
const StateName = Schema.Literals(["idle", "active"]);
const StateTable = Schema.Record(StateName, Schema.Boolean);
const Targets = Schema.NonEmptyArray(StateName);
```

**Exception:** Empty arrays remain correct when emptiness is meaningful. Reject extra keys only when
the contract forbids them; a complete table is not automatically an exact table.

**Decision question:** Can the selected collection type/schema establish the cardinality or coverage
law consumers already require?

**Effect prescription:** Schema.Record with finite key schema; Schema.NonEmptyArray; excess-property
rejection where required.

**Existing coverage:** Partial. Custom: `no-known-value-widening`. Native candidates:
`typescript/no-non-null-assertion`. Related catalog: P13.

**Oxc / decision-model boundary:** Native bang-ban and unchecked indexed access partly protect
lookups; finite coverage/exactness/nonempty guarantees require suitable types.

**Skill evidence:** [F109:20–39](#f109).

### SR022 — Represent non-emptiness or handle missing lookups [PROPOSED]

**When:** Code accesses the first element or a dynamic collection key.

**Rule:** Carry non-empty evidence when guaranteed; otherwise return and handle Option instead of
asserting a value exists.

**Before — pattern sketch:**

```text
const first = values[0]!;
```

**After — pattern sketch:**

```text
const first = Array.head(values);
const label = Option.match(first, { onNone: () => "empty", onSome: (value) => value });
```

**Exception:** Direct known tuple access and access justified by non-empty types are valid. Do not
force Option on total finite records.

**Decision question:** Is presence guaranteed by the type, or must absence be handled?

**Effect prescription:** Array.NonEmptyArray/NonEmptyReadonlyArray; Array.head/get, HashMap.get,
Record.get.

**Existing coverage:** Partial. Custom: `no-local-definite-assignment`. Native candidates:
`typescript/no-non-null-assertion`.

**Oxc / decision-model boundary:** Native non-null assertion ban directly catches values[0]!;
noUncheckedIndexedAccess already enabled in Flow State. Carrying nonempty evidence or Option remains
a modeling choice, not proof from method spelling.

**Skill evidence:** [F002:42–69](#f002); [F002:241–263](#f002); [F027:52–58](#f027); [F058:120–141](#f058).

### SR023 — Use property membership when presence differs from value [PROPOSED]

**When:** Records may contain undefined values or inherit properties.

**Rule:** Check own-key membership when that is the contract; do not infer presence from a value
comparison.

**Before — pattern sketch:**

```text
const present = record[key] !== undefined;
```

**After — pattern sketch:**

```text
const present = Record.has(record, key);
```

**Exception:** Use Predicate.hasProperty only when inherited properties count. Value-based tests
remain valid when the question is specifically whether the value is undefined.

**Decision question:** Is the condition about ownership, membership or the stored value?

**Effect prescription:** Record.has for own membership; Record.get for Option-valued lookup.

**Existing coverage:** None. No matching custom rule verified. Native candidates:
`no-prototype-builtins`.

**Oxc / decision-model boundary:** Native no-prototype-builtins avoids unsafe direct hasOwnProperty
invocation; it does not distinguish presence from undefined value. Own/inherited membership is a
domain decision.

**Skill evidence:** [F058:120–141](#f058); [F053:72–79](#f053).

### SR024 — Choose numeric representation and bounds for the domain [PROPOSED]

**When:** Arithmetic relies on exact monetary, count or integer invariants.

**Rule:** Admit appropriate numeric bounds and prove intermediates/totals remain representable; do
not treat field-level integer schemas as proof of arithmetic safety.

**Before — pattern sketch:**

```text
const total = lines.reduce((sum, line) => sum + line.quantity * line.unitPriceCents, 0); // assumes safe integer totals
```

**After — pattern sketch:**

```text
Use a domain whose admitted quantities/prices and aggregate bounds keep every operation safe, or use an exact numeric representation and validate output bounds.
```

**Exception:** The source quote arithmetic is illustrative and explicitly assumes safe totals. No
universal numeric representation or numeric lint ban follows.

**Decision question:** Are all intermediate and final arithmetic values valid in the chosen numeric
representation?

**Effect prescription:** Schema numeric refinements at admission; domain-specific arithmetic and
output checks.

**Existing coverage:** Partial. No matching custom rule verified. Native candidates:
`no-loss-of-precision`. Related catalog: P21, P05.

**Oxc / decision-model boundary:** Native rule catches imprecise literals only; safe
arithmetic/intermediate bounds require checks/proofs.

**Skill evidence:** [F108:75–77](#f108); [F106:16–27](#f106); [F107:24–40](#f107).

## Closed values, types, and identity

### SR025 — Use owned tagged models for closed internal and wire variants [PROPOSED]

**When:** A closed enum-like protocol needs construction and matching

**Rule:** Represent mutually exclusive states as complete variants. Use Schema for admitted/encoded
variants and Data.TaggedEnum for trusted enum-like protocols. Keep Result for success/failure and
Option for presence/absence instead of rebuilding those meanings.

**Before — pattern sketch:**

```text
Handwritten internal variants with inconsistent constructors; decoder-only open records used as owner state
```

**After — pattern sketch:**

```text
Define Data.TaggedEnum for owner phases; define Schema.TaggedUnion for its persisted protocol.
```

**Exception:** Independent facts need not become variants. Three or more trusted cases are a source
preference, not a universal minimum. Public shapes and open wire discriminators can differ; parallel
Schema/Data models need a conversion owner.

**Decision question:** Is this trusted owner state or an external representation?

**Effect prescription:** Data.TaggedEnum with taggedEnum constructors/$match;
Schema.TaggedStruct/TaggedUnion/toTaggedUnion where supported; Result and Option for their canonical
two-case meanings.

**Existing coverage:** Partial. Custom: `prefer-effect-native-tagged-types`,
`no-manual-tag-comparison`, `no-conditional-empty-object-spread`, `no-conditional-array-spread`,
`no-staged-object-assign`, `no-ternary-iife`, `no-optional-domain-properties`. Native candidates:
`typescript/switch-exhaustiveness-check`.

**Oxc / decision-model boundary:** Existing optional-property, conditional-spread, and
tagged-construction checks cover some symptoms. The valid combinations and internal-versus-wire
model require domain review and variant proofs.

**Source conflict:** Recipe examples use readonly and handwritten tagged types elsewhere; derive the
law from explicit prose rather than endorsing every example.

**Skill evidence:** [F094:176–183](#f094); [F094:341–347](#f094); [F101:19–21](#f101); [F101:76–105](#f101); [F110:15–15](#f110); [F109:6–18](#f109); [F109:42–50](#f109); [F107:51–60](#f107).

### SR026 — Handle closed unions exhaustively and partial matches explicitly [PROPOSED]

**When:** Branching over a closed domain union

**Rule:** Derive constructors, variant selection, and exhaustive dispatch from the authoritative
union. Total operations must reject omitted cases at compile time. Partial operations must represent
non-applicability rather than silently accepting future variants.

**Before — pattern sketch:**

```text
Default branch silently accepts a new union variant; Match.orElseAbsurd presented as a compile-time proof
```

**After — pattern sketch:**

```text
Use Match.typeTags/tagsExhaustive; small one-off switch is allowed if totality is checked; partial operations end with Match.option/result.
```

**Exception:** A checked exhaustive switch is valid. Shared fallback semantics can be intentional.
Matching does not validate unknown input; decode before matching. Runtime absurd fallbacks alone are
not compile-time proof.

**Decision question:** Will adding a new variant break every total consumer?

**Effect prescription:** Data.taggedEnum/$match; Match.typeTags/tagsExhaustive/exhaustive for total
matching, option/result for partial matching; schema-derived matching where available.

**Existing coverage:** Partial. Custom: `prefer-effect-native-tagged-types`,
`no-manual-tag-comparison`. Native candidates: `typescript/switch-exhaustiveness-check`.

**Oxc / decision-model boundary:** Native exhaustive-switch checks and existing tag policies cover
selected syntax. Negative type tests must show that adding a variant forces the intended decision.

**Source conflict:** The API reference describes availability; a mandatory Data-taggedEnum
convention is a suite policy, not implied by every documented union example.

**Skill evidence:** [F092:145–151](#f092); [F094:341–355](#f094); [F013:45–55](#f013); [F013:121–159](#f013); [F042:81–123](#f042); [F108:6–37](#f108); [F107:121–125](#f107).

### SR027 — Derive tagged-variant helper types from their owner [PROPOSED]

**When:** Types extract variants or constructor fields from a Data.TaggedEnum.

**Rule:** Use the enum utility representing the relationship rather than repeatedly reconstructing
tag extraction.

**Before — pattern sketch:**

```text
type Done = Extract<Attempt, { _tag: "Done" }>; type Fields = Omit<Done, "_tag">;
```

**After — pattern sketch:**

```text
type Done = Data.TaggedEnum.Value<Attempt, "Done">; type Fields = Data.TaggedEnum.Args<Attempt, "Done">;
```

**Exception:** Use utility types when they match the actual owning representation; do not force Data
onto every public shape.

**Decision question:** Does this derived type stay coupled to the declared tagged enum?

**Effect prescription:** Data.TaggedEnum.Value, Args, WithGenerics, Kind, and Constructor where
their pinned signatures apply.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No rule requires Data enum utilities versus equivalent custom
relationship extraction; keep only useful type-correctness requirement.

**Skill evidence:** [F101:27–48](#f101).

### SR028 — Keep success, error and requirement channels honest [PROPOSED]

**When:** An API returns an Effect or a higher-order callback

**Rule:** Preserve inferred A/E/R until a boundary handles or provides them; higher-order APIs
preserve callback channels.

**Before — pattern sketch:**

```text
Casting an Effect to Effect<A,never,never>; callback APIs returning a fixed R
```

**After — pattern sketch:**

```text
Return the composed Effect; parameterize callback use as (entity) => Effect<A,E,R>.
```

**Exception:** Public annotations may intentionally constrain the API, without falsely erasing
channels.

**Decision question:** What input, provision or recovery witnesses every removed channel?

**Effect prescription:** Effect; Context.Service; callback-preserving combinators

**Existing coverage:** Partial. Custom: `no-known-value-widening`, `no-unknown`,
`no-service-shape-parameter-extraction`. Native candidates:
`typescript/no-unnecessary-type-parameters`. Related catalog: P07, P13.

**Oxc / decision-model boundary:** Existing token/value-flow and generic signals cannot prove all
callback A/E/R relationships or capability/payload separation.

**Skill evidence:** [F091:44–51](#f091); [F092:102–108](#f092); [F092:324–331](#f092); [F092:393–401](#f092).

### SR029 — Preserve input-witnessed generic relationships [PROPOSED]

**When:** Definitions, adapters, keys, providers, or registry lookups carry related generic types.

**Rule:** Preserve descriptor, input, result, error, and environment relationships from construction
through invocation. Restore hidden heterogeneous types only through a trusted witness or
owner-specific capability. Expose only the authority the caller needs.

**Before — pattern sketch:**

```text
actors.get(key) as ActorInstance<D>; WeakMap<object, unknown> followed by as AppPlan<Modules>.
```

**After — pattern sketch:**

```text
Construct a typed capability pairing descriptor and invoke(input), or a closure retaining its concrete module relationship.
```

**Exception:** Constructors and complete decoders can introduce legitimate type parameters.
Heterogeneous storage can hide concrete types but cannot recover them from an arbitrary
caller-selected argument.

**Decision question:** What runtime/typed input proves every generic promised by lookup?

**Effect prescription:** Carry Effect A/E/R in typed input capabilities; use correlated closures or
narrow existential owners rather than exposing the complete runtime.

**Existing coverage:** Partial. Custom: `no-known-value-widening`, `no-widen-then-assert`,
`no-escape-hatch-assertion`, `no-public-runtime-infrastructure`. Native candidates:
`typescript/no-unnecessary-type-parameters`, `typescript/no-unsafe-type-assertion`,
`typescript/no-unsafe-argument`. Related catalog: P07, P13.

**Oxc / decision-model boundary:** Existing widening/assertion checks and native
unnecessary-type-parameters are partial. Rejected-call proofs must cover incompatible descriptors
and false never error/environment channels.

**Skill evidence:** [F101:23–36](#f101); [F101:108–174](#f101); [F101:189–201](#f101); [F114:8–12](#f114); [F110:17–17](#f110); [F099:54–54](#f099); [F099:57–57](#f099).

### SR030 — Prevent secondary parameters from widening primary inference [PROPOSED]

**When:** A generic callback or fallback must be compatible with the primary input domain.

**Rule:** Control inference direction rather than allowing a fallback to expand the accepted domain
accidentally.

**Before — pattern sketch:**

```text
declare const withDefault: <A>(value: A, fallback: A) => A;
```

**After — pattern sketch:**

```text
declare const withDefault: <A>(value: A, fallback: Types.NoInfer<A>) => A;
```

**Exception:** Union-building combinators may intentionally infer from both arguments. Test the
intended accepted and rejected calls.

**Decision question:** Should this parameter infer the domain, or only conform to it?

**Effect prescription:** Types.NoInfer and negative type tests.

**Existing coverage:** None. Custom: `no-known-value-widening`. Native candidates:
`typescript/no-unnecessary-type-parameters`. Related catalog: P07, P13.

**Oxc / decision-model boundary:** These rules do not establish intended primary inference
direction; use accepted/rejected generic call tests and deliberate NoInfer. Do not repurpose object
value widening into arbitrary type inference verification.

**Upstream refinement (US06):** Use Types.NoInfer only when a secondary argument must fit the domain
selected by a primary argument. Union-building APIs may infer from both. Rejected-call tests must
verify that fallback arguments cannot widen the domain; NoInfer alone does not establish capability
correlation.

**Upstream evidence:** [F145:565–596](#f145); [F143:5663–5669](#f143); [F171:175–208](#f171).

**Skill evidence:** [F084:76–85](#f084).

### SR031 — Keep declaration reflection inside its typed owner [PROPOSED]

**When:** Object.entries/Object.values results must retain a declaration relationship.

**Rule:** Have an owning compiler helper preserve and justify reflection narrowing; do not cast
arbitrary values to caller-chosen declaration-specific arrays.

**Before — pattern sketch:**

```text
Object.values(definition.E) as Timer<Definition>["target"][];
```

**After — pattern sketch:**

```text
Owner compiler returns the typed event collection whose source declaration it already owns.
```

**Exception:** A narrow, justified owner-specific narrowing after reflection can remain valid.

**Decision question:** Can this reflected event be assigned to a different machine definition?

**Effect prescription:** No Effect primitive replaces this type proof; use negative
heterogeneous-definition compile tests.

**Existing coverage:** Partial. Custom: `no-object-iteration-result-cast`, `no-reflect-get`,
`no-reflect-apply`, `require-safety-comment-for-type-assertion`.

**Oxc / decision-model boundary:** Specific reflection/cast operations and SAFETY text are
recognized; declaring a safety reason does not prove dependent declaration-specific arrays.

**Skill evidence:** [F101:176–187](#f101).

### SR032 — Infer implementation returns without erasing public contracts [PROPOSED]

**When:** Implementation functions carry redundant return annotations.

**Rule:** Infer by default, but preserve annotations establishing public abstraction, readonly
publication, recursion, predicates, overloads, or compile proofs.

**Before — pattern sketch:**

```text
Delete annotation and replace with cast/local to silence lint; excuse nested callback with outer comment.
```

**After — pattern sketch:**

```text
Infer ordinary implementation; keep justified local RETURN_TYPE reason naming actual contract or inference limit in Flow State rewrite.
```

**Exception:** Readonly/public/predicate/tuple/literal/Result/Effect channels must not widen during
mechanical removal.

**Decision question:** What relation changes if this annotation is removed?

**Effect prescription:** Preserve inferred Effect A/E/R and Result channels; no Effect wrapper
needed.

**Existing coverage:** Direct. Custom: `prefer-inferred-return-types`. Related catalog: P13.

**Oxc / decision-model boundary:** Existing rule directly requires local RETURN_TYPE exception for
annotated implementation returns; comment truth and preserved public contract still require type
proofs.

**Skill evidence:** [F101:28–28](#f101); [F115:71–86](#f115).

### SR033 — Do not ship placeholders or treat casts as validation [PROPOSED]

**When:** Effect Function helpers alter types or stand in for missing implementations.

**Rule:** Reject reachable development holes in production and require separate runtime evidence for
cast claims.

**Before — pattern sketch:**

```text
const buildName = () => hole<string>();
const id = cast<string, UserId>(externalText);
```

**After — pattern sketch:**

```text
const Name = Schema.String;
const decodeName = Schema.decodeUnknownEffect(Name);
```

**Exception:** A narrow internal cast may be justified by an independently proved representation
invariant. Development-only scaffolds may use holes outside shipped paths.

**Decision question:** Is this an implementation or a placeholder, and what runtime evidence
supports the claimed type?

**Effect prescription:** Schema decoding for untrusted data; Function.cast is an assertion, never a
decoder.

**Existing coverage:** Partial. Custom: `no-escape-hatch-assertion`,
`require-safety-comment-for-type-assertion`. Native candidates: `no-restricted-imports`,
`no-restricted-properties`. Related catalog: P06.

**Oxc / decision-model boundary:** Existing assertion rules visit TS assertion syntax, not
Function.cast/hole calls. Native import/property restriction can block exact configured APIs in
production; their semantic equivalence to assertions needs explicit policy.

**Skill evidence:** [F025:136–155](#f025).

### SR034 — Use value ownership rather than readonly syntax as proof [PROPOSED]

**When:** Applying this repository’s unconditional no-readonly policy.

**Rule:** Avoid readonly and Readonly* declarations under this project policy. Use Data for value
modeling and place mutation behind its owner.

**Before — pattern sketch:**

```text
const ensureTarget = (targets: readonly string[]): readonly string[] => targets;
```

**After — pattern sketch:**

```text
const ensureTarget = (targets: string[], target: string) =>
  targets.includes(target) ? targets : [...targets, target];
```

**Exception:** The after function returns the original array on no-op; sharing is safe only under
the surrounding ownership contract. This is project policy, not a universal TypeScript law.

**Decision question:** Does code satisfy the configured readonly policy without claiming that Data
establishes deep isolation?

**Effect prescription:** Data for values; Ref or owning service for mutable state.

**Existing coverage:** Direct. Custom: `no-readonly`.

**Oxc / decision-model boundary:** Rule directly reports readonly syntax/Readonly-prefixed forms as
a review signal. This project-specific preference is not ownership proof; preserve conflicting
public-contract exceptions.

**Source conflict:** phases-and-ownership.md:159 uses readonly twice despite SKILL.md:46-49
unconditional no-readonly. proofs.md:31 uses readonly despite SKILL.md:46-49. Data itself does not
prove deep immutability.

**Skill evidence:** [F105:44–49](#f105); [F107:158–165](#f107); [F108:30–33](#f108).

### SR035 — Capture ownership once at observable boundaries [PROPOSED]

**When:** Persistent published values can retain external mutable aliases.

**Rule:** Establish observation ownership at the contractual transfer boundary, then reuse private
owned values. Copy or encapsulate mutable payloads, preserving required aliases, cycles, and opaque
identities. A conversion name, persistent outer collection, or freeze is not proof of deep
isolation.

**Before — pattern sketch:**

```text
Clone/freeze every internal phase; shallow freeze Map/Set and assume mutators are disabled.
```

**After — pattern sketch:**

```text
Admit external input once; use private mutable builders; publish the contract-required owned snapshot.
```

**Exception:** Borrowed views and structural sharing are valid under explicit mutation/lifetime
laws. A shallow copy suffices only for independently owned elements. Private builders need no
repeated clone/freeze; contract-required snapshots may require freezing despite advisory style
rules.

**Decision question:** What may callers mutate after publication, and what identity must remain
opaque?

**Effect prescription:** An owning service/Ref can control mutation; Data models values. Neither
Data nor Schema supplies arbitrary deep copying. Use the domain's declared copy/borrow operation.

**Existing coverage:** None. Custom: `no-readonly`, `no-object-freeze`. Related catalog: P23, P29.

**Oxc / decision-model boundary:** Existing readonly/freeze checks are review hooks. Mutation probes
must test outer and nested aliases, supported cycles, and identity-sensitive payloads at the real
publication owner.

**Source conflict:** Configured no-readonly/no-object-freeze may conflict with contract-required
nonmutating public views or freeze. Preserve the conflict rather than removing a required guarantee.
An existing literal no-readonly rule must not be interpreted as permitting mutable publication;
distinguish representation policy from immutability guarantees.

**Upstream refinement (US08):** An rc.112 probe confirmed Data variant construction retains a nested
array by reference. Data's outer typing is neither a runtime freeze nor a deep copy. Explicit
borrowing can be correct; copy according to element, alias, cycle, and identity requirements rather
than mandating universal deep cloning.

**Upstream evidence:** [F138:48–60](#f138); [F138:526–535](#f138); [F138:633–646](#f138).

**Skill evidence:** [F101:7–18](#f101); [F103:81–104](#f103); [F115:97–105](#f115); [F110:24–24](#f110); [F099:66–66](#f099); [F105:40–45](#f105); [F107:51–60](#f107); [F108:70–73](#f108); [F002:161–175](#f002); [F007:31–44](#f007); [F007:119–124](#f007).

### SR036 — Choose equality from the actual value/identity contract [PROPOSED]

**When:** Configuration comparison, change detection, registered descriptors or graph identity is
involved.

**Rule:** Choose equality for the domain, then verify the selected map/set honors it. Equivalence
must be reflexive, symmetric, and transitive. Hash-based keys must give equal values equal hashes.
Preserve stable inputs for equality implementations that cache comparisons.

**Before — pattern sketch:**

```text
Compare configurations by manually repeating some fields, or apply structural equality to identity-sensitive registered descriptors.
```

**After — pattern sketch:**

```text
const Config = Schema.Struct({ retries: Schema.Int, targets: Schema.Array(Schema.String) });
const sameConfig = Schema.toEquivalence(Config);
```

**Exception:** Approximate closeness is a predicate, not generally an equivalence. Schema equality
covers its declared fields only. Descriptor identity, graph aliasing, and canonical keys need their
own laws; native identity collections can be correct.

**Decision question:** Is the comparator’s equivalence exactly the distinction consumers need to
observe?

**Effect prescription:** Schema.toEquivalence or Equivalence.Struct/mapInput for matching value
domains; Equal/Hash participation and Data structural semantics only when intentional.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P08, P23.

**Oxc / decision-model boundary:** No token rule proves lawful equality or compatible hashing. Use
explicit collision, mutation, identity, and equivalence/hash law tests.

**Source conflict:** Equivalence.make example uses tolerance comparison, which is not transitive. Do
not copy it as a lawful equivalence. HashMap/HashSet prose broadly says structural equality; do not
assume arbitrary plain objects acquire structural key equality. Verify Equal/Hash participation.

**Upstream refinement (US03):** Equal.equals caches object-pair comparisons and assumes compared
objects are not later mutated. An rc.112 probe returned cached equality after mutation. Custom
Equal/Hash must obey equal-implies-same-hash. Schema.toEquivalence can intentionally ignore
information; a coarse equivalence cannot prove an information-preserving codec.

**Upstream evidence:** [F139:65–80](#f139); [F139:120–145](#f139); [F157:165–228](#f157); [F167:247–261](#f167); [F167:685–710](#f167).

**Skill evidence:** [F108:39–52](#f108); [F018:5–38](#f018); [F018:50–84](#f018); [F013:27–33](#f013); [F027:28–30](#f027); [F028:29–31](#f028).

### SR037 — Use identity memoization only with stable inputs [PROPOSED]

**When:** A synchronous operation is cached by input object identity.

**Rule:** Keep memoized inputs immutable for the observed lifetime or use an invalidation-aware
owner.

**Before — pattern sketch:**

```text
const read = Function.memoize((input: { value: number }) => input.value);
const input = { value: 1 };
read(input);
input.value = 2;
read(input); // cached result
```

**After — pattern sketch:**

```text
const read = Function.memoize((input: { value: number }) => input.value);
const first = { value: 1 };
read(first);
read({ value: 2 });
```

**Exception:** Structurally equal new objects intentionally miss an identity cache. Mutation is
valid only with a cache policy that invalidates it.

**Decision question:** Can a memoized key mutate, and what invalidates its cached result?

**Effect prescription:** Function.memoize only for identity-stable inputs; choose an explicit cache
owner for changing dependencies.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Identity-key stability and memo invalidation are owner semantics;
no generic readonly/freezing warning proves them.

**Skill evidence:** [F025:266–282](#f025).

### SR038 — Separate snapshot values from controller identity [PROPOSED]

**When:** Commands and captured observations coexist.

**Rule:** Commands target stable controllers; old snapshots retain captured meaning and do not
forward into mutable current lifecycle state.

**Before — pattern sketch:**

```text
latestStates.set(previousSnapshot, nextSnapshot); scopes.set(nextSnapshot, scopes.get(previousSnapshot));
```

**After — pattern sketch:**

```text
controller.command(...); const snapshot = yield* controller.state(); snapshots remain values.
```

**Exception:** Nominal WeakMap/WeakSet admission witnesses are legitimate; do not ban weak
collections.

**Decision question:** Can holding an older value silently control newer work?

**Effect prescription:** Separate controller service/capability from Data tagged snapshot/command
values.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P23, P29.

**Oxc / decision-model boundary:** No existing rule distinguishes captured snapshot meaning from
stable mutable command target.

**Skill evidence:** [F103:143–166](#f103).

### SR039 — Derive redundant views and snapshot facts from one owner [PROPOSED]

**When:** Indexes, analysis facts, or views duplicate primary domain data.

**Rule:** Derive redundant views, and compute reusable facts once per owned snapshot so mutations
cannot leave stale analysis behind.

**Before — pattern sketch:**

```text
Maintain items and itemCount through independent setters; cache analysis under a mutable object reference indefinitely.
```

**After — pattern sketch:**

```text
const itemCount = (items: string[]) => items.length;
// Recompute richer indexes when the owned snapshot changes.
```

**Exception:** An incremental index is legitimate if its owner atomically maintains and proves the
relationship. Do not mandate an analysis layer for trivial functions.

**Decision question:** Can updates leave derived views or facts inconsistent with the snapshot they
describe?

**Effect prescription:** Ref/owning service for synchronized state; pure derivation for views.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P20.

**Oxc / decision-model boundary:** No current rule identifies redundant authority or freshness of
snapshot-derived analysis.

**Skill evidence:** [F107:13–16](#f107); [F107:51–60](#f107); [F107:111–119](#f107).

## Effect execution and foreign adapters

### SR040 — Distinguish eager values, execution-time actions and lazy construction [PROPOSED]

**When:** Creating a reusable Effect

**Rule:** Separate existing values from execution-time actions and deferred Effect construction. Do
not run mutable reads, side effects, or recursive Effect construction while merely describing work.

**Before — pattern sketch:**

```text
Effect.succeed(readMutableState()); Effect.suspend(() => alreadyReusableEffect)
```

**After — pattern sketch:**

```text
Effect.sync(() => readMutableState()); Effect.suspend(() => enabled ? primary : fallback).
```

**Exception:** Pure immutable values may be passed eagerly to succeed. Pure finite recursion needs
no Effect wrapper; suspend around an already reusable Effect adds no ownership law.

**Decision question:** Must evaluation happen now or each execution?

**Effect prescription:** Effect.succeed for existing values; sync for synchronous actions without
expected throws; suspend for deferred Effect selection/recursion; try for expected foreign
exceptions.

**Existing coverage:** Partial. Custom: `no-stateful-effect-construction`,
`no-eager-stateful-effect-succeed`.

**Oxc / decision-model boundary:** Existing eager-succeed/stateful-construction checks catch
recognized forms. Indirect effects and laziness need evaluation-count and
construction-versus-execution tests.

**Skill evidence:** [F094:26–36](#f094); [F017:97–113](#f017); [F039:279–299](#f039).

### SR041 — Keep Effect mapping pure and flatten effectful continuation [PROPOSED]

**When:** A composed step changes, observes or sequences success

**Rule:** Keep map callbacks pure. Flatten effectful continuations instead of returning dormant
nested work. Use tap when observation preserves success, and explicit sequencing/replacement
combinators when the previous value is intentionally discarded.

**Before — pattern sketch:**

```text
Effect.map(load, async value => save(value)); flatMap(() => Effect.succeed(constant))
```

**After — pattern sketch:**

```text
load.pipe(Effect.map(normalize), Effect.tap(audit), Effect.flatMap(save)); completion-only work uses asVoid.
```

**Exception:** Returning an Effect as data is valid when the API intentionally returns a program.
Several dependent branches may be clearer in gen; do not replace clear composition merely for
operator preference.

**Decision question:** Does this callback return ordinary data or start work?

**Effect prescription:** Effect.map, flatMap/gen, tap, andThen, as, and asVoid according to the
callback's actual work and result contract.

**Existing coverage:** Partial/None. Custom: `no-constant-effect-flatmap`.

**Oxc / decision-model boundary:** Import-aware syntax can recognize obvious async/Effect
constructors. Arbitrary callback return types need type-aware analysis; do not guess from operation
names.

**Skill evidence:** [F093:93–112](#f093); [F094:39–83](#f094); [F017:126–151](#f017).

### SR042 — Use native outcome composition without erasing policy [PROPOSED]

**When:** Code adapts Result, Exit, or nested Effects.

**Rule:** Replace identity-only protocol adapters with native composition, while retaining real
classification or foreign-envelope policy.

**Before — pattern sketch:**

```text
Result.isFailure(result) ? Effect.fail(result.failure) : Effect.succeed(result.success);
```

**After — pattern sketch:**

```text
Effect.fromResult(result); yield* exit; Effect.flatten(nested); Effect.void;
```

**Exception:** Keep adapters that classify invalid empty Causes, map foreign errors, or preserve
host envelopes.

**Decision question:** Does the wrapper add domain policy, or only reimplement a native protocol?

**Effect prescription:** Effect.fromResult, direct Exit yielding, Effect.flatten, Effect.void in the
pinned Effect version.

**Existing coverage:** Partial. Custom: `no-constant-effect-flatmap`.

**Oxc / decision-model boundary:** Only constant-success flatMap is covered; removing adapters
requires preserving actual classification/foreign-envelope semantics.

**Skill evidence:** [F102:88–105](#f102).

### SR043 — Use terminal generator branches correctly [PROPOSED]

**When:** A generator exits through failure or interruption

**Rule:** Return yield* for terminal Effect branches; do not catch Effect failure with JavaScript
try/catch around yield*.

**Before — pattern sketch:**

```text
try { yield* failing } catch { recover() }; yield* fail(error) followed by apparent continuation
```

**After — pattern sketch:**

```text
return yield* Effect.fail(error); operation.pipe(Effect.catchTag(tag, recover)).
```

**Exception:** JavaScript try/catch may catch ordinary synchronous JavaScript exceptions at a
deliberate foreign boundary.

**Decision question:** Is this JavaScript exception handling or Effect-channel recovery?

**Effect prescription:** Effect.gen; Effect.fail; Effect.catchTag

**Existing coverage:** Partial. Custom: `no-raw-try-catch`, `no-throw-in-effect-gen`.

**Oxc / decision-model boundary:** Raw try/catch/native throw covered. Required terminal return
yield* semantics need typed/lifecycle examples; no current rule recognizes all generator branch
continuation hazards.

**Skill evidence:** [F093:99–105](#f093); [F093:181–187](#f093); [F094:63–75](#f094).

### SR044 — Normalize throwing foreign APIs at one adapter [PROPOSED]

**When:** A synchronous external API may throw expected exceptions

**Rule:** Adapt once and map the exception into a useful typed failure; do not compensate with broad
defect recovery deep in services.

**Before — pattern sketch:**

```text
SDK throws through Effect.sync and is later caught as any defect
```

**After — pattern sketch:**

```text
Effect.try({ try: () => sdk.parse(input), catch: cause => new ParseError({ cause }) }).
```

**Exception:** A violated internal assumption may intentionally remain a defect.

**Decision question:** Which exceptions are expected boundary failures?

**Effect prescription:** Effect.try; tagged domain error

**Existing coverage:** Partial. Custom: `no-effect-promise`, `no-unjustified-effect-try-promise`,
`no-raw-try-catch`. Related catalog: P26.

**Oxc / decision-model boundary:** Foreign normalization spelling partly covered; one adapter/error
mapping and no broad internal recovery require semantic review.

**Skill evidence:** [F093:141–145](#f093); [F095:88–96](#f095).

### SR045 — Forward cancellation through Promise adapters [PROPOSED]

**When:** A foreign operation returns a Promise

**Rule:** Prefer native Effect capabilities. At unavoidable Promise adapters, capture expected
rejection in E, project it canonically, and forward the provided AbortSignal where supported. Prove
cancellation, rejection, late completion, and cleanup separately.

**Before — pattern sketch:**

```text
Effect.promise(() => sdk.request()) while ignoring supported signal and rejection classification
```

**After — pattern sketch:**

```text
Effect.tryPromise({ try: signal => sdk.request({ signal }), catch: cause => new RequestError({ cause }) }).
```

**Exception:** An uncancellable API needs an explicit late-result fence. API references permit
promise for genuinely nonrejecting work; the stricter engineering adapter policy can prohibit it.
Proven-impossible rejection requires an explicit invariant policy, not a casual cast.

**Decision question:** Does Effect interruption actually reach the underlying operation?

**Effect prescription:** Object-form Effect.tryPromise with AbortSignal and a named error projector.
Effect.orDie applies only to an approved invariant failure policy.

**Existing coverage:** Partial. Custom: `no-effect-promise`, `no-unjustified-effect-try-promise`,
`no-unwrapped-promise-in-effect-core`. Related catalog: P16.

**Oxc / decision-model boundary:** Existing Promise/tryPromise/runner boundary rules cover common
construction and placement. They cannot prove foreign cancellation, nonrejection, or
error-classification semantics.

**Skill evidence:** [F093:147–153](#f093); [F092:348–358](#f092); [F017:178–207](#f017); [F114:14–34](#f114); [F102:68–72](#f102).

### SR046 — Restrict native try/catch to justified host or foreign boundaries [PROPOSED]

**When:** Library functions can represent recoverable failure explicitly.

**Rule:** Return Result/Effect; allow native try/catch only at final host/unavoidable foreign
interop with local reason.

**Before — pattern sketch:**

```text
Deep library catch maps every failure to undefined.
```

**After — pattern sketch:**

```text
Adapter maps foreign cause once; CLI final catch renders exit status with explicit local rationale.
```

**Exception:** try/finally is valid cleanup; do not ban throw or try forms universally where
contracts need them.

**Decision question:** Is this the boundary that can correctly classify or render the failure?

**Effect prescription:** Result/Effect typed failure and Effect.tryPromise for Promise interop.

**Existing coverage:** Partial. Custom: `no-raw-try-catch`. Related catalog: P26.

**Oxc / decision-model boundary:** Rule directly bans native try/catch in selected source; justified
foreign/host exceptions require configured disable/override. Source conditional exception is not
automatically granted by current rule.

**Skill evidence:** [F114:36–49](#f114); [F114:89–96](#f114).

### SR047 — Own one-shot callback settlement and registration [PROPOSED]

**When:** A foreign callback settles once

**Rule:** Own one-shot registration, settlement, and cancellation in the same adapter. Handle
synchronous callbacks, duplicate completion, registration failure, interruption, and late completion
without leaving a cleanup gap.

**Before — pattern sketch:**

```text
Manual resolver plus cleanup assignment after registration assumes the callback is asynchronous
```

**After — pattern sketch:**

```text
Use Effect.callback at the adapter; register cleanup with the same adapter and test synchronous callback completion.
```

**Exception:** Unregister only when supported. If the API cannot cancel, fence late results and
state the limitation; no Effect primitive invents cancellation.

**Decision question:** Can completion run before registration returns, and who then owns cleanup?

**Effect prescription:** Effect.callback with its returned Effect cleanup; register and test against
the actual foreign callback contract.

**Existing coverage:** Partial. Custom: `no-unwrapped-promise-in-effect-core`. Related catalog: P16.

**Oxc / decision-model boundary:** Configured adapter rules can require approved constructors.
Settlement count and registration races require synchronous-callback and interrupted-wait tests.

**Skill evidence:** [F093:155–161](#f093); [F017:514–523](#f017).

### SR048 — Give multi-emission callbacks a scoped bounded bridge [PROPOSED]

**When:** A callback produces repeated events

**Rule:** Bridge through a scoped Stream or bounded Queue, specify overflow/backpressure, register
before emission and close on failure/interruption/Scope close.

**Before — pattern sketch:**

```text
A callback array grows forever and has no slow-consumer or shutdown policy
```

**After — pattern sketch:**

```text
Use Stream.callback or an owned Queue.bounded bridge; release the foreign subscription from its Scope.
```

**Exception:** Only demand backpressure from sources that can support it; otherwise choose an
explicit overflow policy.

**Decision question:** What happens when production exceeds consumption?

**Effect prescription:** Stream.callback; Queue.bounded; Scope (constructors version-sensitive)

**Existing coverage:** Partial. Custom: `no-unmanaged-effect-scope`. Related catalog: P01, P20.

**Oxc / decision-model boundary:** Scope acquisition is partial syntax evidence; hot/cold, replay,
bounded bridge, subscribers and every-exit release require owner tests.

**Upstream refinement (UI05):** Stream.callback defaults do not establish finite retention. Set
bufferSize/strategy intentionally. A synchronous unpausable listener cannot await Queue.offer, so
suspended backpressure cannot make it lossless. Choose source flow control, explicit loss/failure,
or durable staging, and release listener registration in consumption Scope.

**Upstream evidence:** [F128:74–89](#f128); [F144:690–731](#f144); [F144:1434–1441](#f144); [F164:59–79](#f164); [F164:2087–2100](#f164).

**Skill evidence:** [F093:163–169](#f093); [F095:185–191](#f095).

### SR049 — Translate host protocols once at the owning adapter [PROPOSED]

**When:** Effect crosses HTTP, CLI, Promise, callback, worker or UI boundaries

**Rule:** Keep core Effect-native; normalize status before decoding responses and translate complete
internal outcomes only at the final host edge. Effect and host APIs share one implementation/error
policy.

**Before — pattern sketch:**

```text
runPromise inside service followed by tryPromise; HTTP body decoded before status classification
```

**After — pattern sketch:**

```text
Host adapter invokes owned runtime, classifies response status, decodes Schema, maps final Exit to the host protocol.
```

**Exception:** Raw fetch may stay inside a named small/platform-specific adapter; Effect HTTP
modules are preferred when their typed policies help.

**Decision question:** Where is the single place that owns host status and error translation?

**Effect prescription:** ManagedRuntime; HttpApi/HTTP client modules; Effect.tryPromise/callback;
Exit (version-sensitive)

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No rule proves HTTP status/decode order or shared implementation
across host API facades.

**Skill evidence:** [F091:97–103](#f091); [F098:311–326](#f098); [F092:352–370](#f092); [F092:393–401](#f092).

### SR050 — Execute Effects only at approved runtime edges [PROPOSED]

**When:** Domain code composes Effect work.

**Rule:** Return Effects; execute them only in public runtime bridges, final host adapters, test
harnesses, and shutdown owners.

**Before — pattern sketch:**

```text
Effect.runSync(clock.now) inside domain code.
```

**After — pattern sketch:**

```text
const timestamp = yield* clock.now;
```

**Exception:** Prepared synchronous postcommit operations may use owned prepared values; runner
abstractions do not waive boundary rules.

**Decision question:** Does an inner run discard request services, cancellation, or the provided
Clock?

**Effect prescription:** Use captured Clock and service Context; host-owned ManagedRuntime executes
the composed program.

**Existing coverage:** Direct. Custom: `no-effect-runner-in-domain`.

**Oxc / decision-model boundary:** Existing rule directly recognizes imported Effect/ManagedRuntime
runner calls and approved boundaries; reaching every alias remains limited to documented syntax.
Lifetime correctness is separate.

**Skill evidence:** [F102:68–79](#f102); [F114:60–66](#f114).

### SR051 — Use a runner whose completion contract matches the boundary [PROPOSED]

**When:** Host code executes a previously composed Effect.

**Rule:** Use synchronous runners only for programs proven synchronous. Choose Exit-returning
runners when complete failure data must survive.

**Before — pattern sketch:**

```text
Effect.runSync(networkRequest)
```

**After — pattern sketch:**

```text
Effect.runPromise(networkRequest)
```

**Exception:** A known synchronous program can use runSync. Promise rejection is an intentional host
contract when full Cause data is unnecessary.

**Decision question:** Can this Effect suspend, and should failures reject or return as data?

**Effect prescription:** Use runPromise for Promise hosts and runPromiseExit for complete outcomes;
keep runners at designated host boundaries.

**Existing coverage:** Partial. Custom: `no-effect-runner-in-domain`. Related catalog: P12.

**Oxc / decision-model boundary:** Allowed runner boundary does not prove synchrony or need for
complete Cause evidence.

**Skill evidence:** [F017:447–481](#f017); [F041:45–79](#f041).

### SR052 — Make Effect function wrappers purposeful [PROPOSED]

**When:** Reusable generator functions or library operators are introduced

**Rule:** Give reusable generator wrappers a purposeful boundary. Use named tracing for meaningful
operations and untraced wrappers when tracing adds no value. Apply whole-call annotations, timeouts,
or classification once while retaining argument context. Offer dual call forms only when both are
useful.

**Before — pattern sketch:**

```text
Tracing every tiny helper; Function.dual on an operator used in only one form; arity dispatch broken by optional parameters
```

**After — pattern sketch:**

```text
Use Effect.fnUntraced for ordinary reusable work; named fn for meaningful span; use predicate dispatch for dual optional-argument forms.
```

**Exception:** Plain functions and local gen composition remain valid. Hot helpers need no span.
Whole-call retry still requires repeat safety; optional dual arguments require correct dispatch.

**Decision question:** Is this wrapper providing tracing, reuse or a real two-form API?

**Effect prescription:** Effect.fn and fnUntraced with whole-call transforms; Function.dual only
with justified call forms and compatible dispatch.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Existing fn-style checks can recognize redundant wrappers and
naming. Span usefulness, transform placement, and dual API value remain review decisions.

**Upstream refinement (UP07):** Use named Effect.fn for useful spans, fnUntraced for reusable
untraced generators, and inline gen for local composition. Supply supported postprocessors rather
than piping the function constructor. Pure helpers stay plain. Existing stricter naming policy must
be reconciled, not silently overridden.

**Upstream evidence:** [F122:1–47](#f122).

**Skill evidence:** [F092:135–141](#f092); [F017:486–512](#f017).

### SR053 — Short-circuit phase failures before later effects [PROPOSED]

**When:** Validation or an earlier preparation phase can fail.

**Rule:** Run later transforms or effects only after earlier success; preserve contractual phase
order even when combining passes appears smaller.

**Before — pattern sketch:**

```text
const saved = save(calculate(input));
const valid = validate(input); // validation is too late
```

**After — pattern sketch:**

```text
const prepare = flow(validateOrder, Result.map(calculateQuote));
const persist = (input: OrderInput) => Effect.gen(function* () {
  const quote = yield* Effect.fromResult(prepare(input));
  yield* saveQuote(quote);
});
```

**Exception:** Example names stand for the pipeline’s real declared functions; avoid inventing a
generic phase framework. Parallelize only genuinely independent phases with preserved failure
semantics.

**Decision question:** Can any later phase run after an earlier failure, or observe preparation out
of order?

**Effect prescription:** Result.map/flatMap; Effect.fromResult and sequential Effect.gen.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P18.

**Oxc / decision-model boundary:** Ordinary Effect/Result combinators can encode order, but no
existing rule proves intended phase prerequisites.

**Skill evidence:** [F107:18–22](#f107); [F107:43–49](#f107); [F107:88–105](#f107).

## Failure, recovery, and time policy

### SR054 — Define explicit domain outcomes and preserve Cause distinctions [PROPOSED]

**When:** Callers observe success, absence, no-op, refusal, operational failure, defect,
interruption, or cleanup failure.

**Rule:** Model meaningful outcomes explicitly. Use Option for expected absence, Result for
recoverable pure failure, and Effect E for execution failures. Preserve defect, interruption, and
cleanup distinctions until an authorized boundary handles them.

**Before — pattern sketch:**

```text
undefined/false/empty list means any of not-found, refused, failed, or cancelled.
```

**After — pattern sketch:**

```text
Option for expected absence; Result/Effect typed operational failure; explicit tagged no-op/refusal; retain Exit/Cause for interruption/defect/cleanup.
```

**Exception:** Do not invent distinctions callers cannot observe. A documented default or
Result-to-Option conversion is valid only when discarded failures intentionally mean absence.

**Decision question:** Can callers tell which outcome happened without inspecting a generic message?

**Effect prescription:** Option/Result matching and composition; Data.TaggedEnum for additional
domain outcomes; Exit/Cause when complete execution outcomes become data.

**Existing coverage:** Partial. Custom: `no-throw-in-effect-gen`, `no-expected-failure-as-defect`,
`no-manual-effect-error-tag`, `no-swallowed-cleanup-error`, `no-nullish-function-contracts`,
`no-optional-domain-properties`. Related catalog: P12, P26.

**Oxc / decision-model boundary:** Existing nullish/optional/recovery checks encourage explicit
syntax, not a complete outcome model. Decision questions and exit-lane tests establish the contract.

**Skill evidence:** [F116:30–48](#f116); [F101:19–21](#f101); [F046:5–5](#f046); [F046:136–188](#f046); [F064:5–5](#f064); [F064:42–95](#f064).

### SR055 — Recover from the intended failure lane [PROPOSED]

**When:** A recovery branch handles a typed error or a complete Cause.

**Rule:** Recover only from understood failure cases. Model expected errors as owned tagged values;
preserve unmatched failures and do not convert defects or interruption into ordinary success through
broad recovery. Accumulate validation errors only when required.

**Before — pattern sketch:**

```text
layer.pipe(Layer.catchCause(() => fallback))
```

**After — pattern sketch:**

```text
layer.pipe(Layer.catchTag("Unavailable", () => fallback))
```

**Exception:** A supervisor or top-level total recovery boundary may handle every outcome if its
output, shutdown, and evidence contracts permit it.

**Decision question:** Which failures are recoverable here, and must interruption or defects
propagate?

**Effect prescription:** Data.TaggedError or boundary Schema.TaggedError;
Effect.catchTag/catchTags/catchIf, Layer.catchTag, and deliberate validate. Reserve catchCause for
explicit supervision.

**Existing coverage:** Partial. Custom: `no-manual-effect-error-tag`, `no-swallowed-cleanup-error`,
`no-expected-failure-as-defect`. Related catalog: P12, P26.

**Oxc / decision-model boundary:** Existing raw-catch and cleanup-swallowing policies cover narrow
forms. Broad Effect recovery requires failure-lane review and adversarial exit tests.

**Skill evidence:** [F017:210–233](#f017); [F039:431–489](#f039); [F085:15–25](#f085); [F085:42–63](#f085); [F085:107–123](#f085).

### SR056 — Preserve structured failure evidence through internal boundaries [PROPOSED]

**When:** An internal owner records, forwards, or translates an Effect outcome.

**Rule:** Retain complete Cause or Exit while internal owners still need failure, defect,
interruption, or cleanup evidence. A first error or display string is a declared summary, not a
replacement for the complete outcome.

**Before — pattern sketch:**

```text
const evidence = Cause.findErrorOption(cause)
```

**After — pattern sketch:**

```text
const evidence = Exit.failCause(cause)
```

**Exception:** A throwing host boundary may intentionally squash a Cause. Lossy public summaries are
valid when required original evidence remains elsewhere or its loss is explicitly accepted.

**Decision question:** Is this an authoritative outcome or only a human-facing summary?

**Effect prescription:** Effect.exit/failCause, Exit, and Cause.map; Cause.pretty for display.
Preserve the installed version's complete reason representation.

**Existing coverage:** None/Partial. Custom: `no-throw-in-effect-gen`,
`no-expected-failure-as-defect`, `no-swallowed-cleanup-error`. Related catalog: P12, P26.

**Oxc / decision-model boundary:** A configured rule can restrict known lossy extractors. AST
analysis cannot prove that complete evidence survives through arbitrary helpers; assert combined
outcome lanes and cleanup completion.

**Source conflict:** api-design:72 prefers unchecked exceptions unless clients can recover;
translate its recovery criterion to Effect channels instead of imposing unchecked exceptions.

**Upstream refinement (UP03):** Assert the complete relevant outcome and completed cleanup, not only
an outer failure tag. Forwarding can use Effect.failCause; display can summarize under policy. Newer
tests have specific cleanup-failure normalization; do not impose identical reason
classification/order on rc.112 without tests.

**Upstream evidence:** [F156:832–877](#f156); [F162:114–155](#f162).

**Skill evidence:** [F005:35–89](#f005); [F005:115–147](#f005); [F005:184–230](#f005); [F019:24–103](#f019); [F110:18–18](#f110); [F099:71–73](#f099); [F111:31–33](#f111).

### SR057 — Preserve ordered cleanup outcomes [PROPOSED]

**When:** Cleanup contracts require reverse release, every participant, ordered repeated failures,
or retryable explicit stages.

**Rule:** Capture each cleanup Exit in reverse release order; preserve order and multiplicity and
retry only failed explicit stages.

**Before — pattern sketch:**

```text
Fold sequential failures with Cause.combine; rerun all stages after one fails.
```

**After — pattern sketch:**

```text
Effect.forEach([...participants].reverse(), p => Effect.exit(p.release), { concurrency: 1 }); retain per-stage exits, then classify.
```

**Exception:** Cause.combine is valid where its actual semantics match the contract. Closing an
already closed Scope is not a retry mechanism for a failed finalizer.

**Decision question:** Are duplicate equal failures retained, and can retry replay successful
release?

**Effect prescription:** Effect.exit, Exit, sequential Effect.forEach, Cause.fromReasons for rc.112
ordered reasons.

**Existing coverage:** Partial. Custom: `no-swallowed-cleanup-error`. Related catalog: P12, P26,
P11.

**Oxc / decision-model boundary:** Test-only direct Promise cleanup swallowing is partial; full
Effect Exit order/multiplicity/stage retry is not covered.

**Skill evidence:** [F102:31–60](#f102); [F102:108–136](#f102).

### SR058 — Own canonical failure construction [PROPOSED]

**When:** Flow State feature code reports expected failures.

**Rule:** Use the project canonical Diagnostic with named projectors; feature code must not create
independent error hierarchies.

**Before — pattern sketch:**

```text
New feature Data.TaggedError/Schema.TaggedError/error class for expected failures.
```

**After — pattern sketch:**

```text
Feature projector constructs the owning canonical Diagnostic and preserves it in Effect E.
```

**Exception:** Canonical Diagnostic is a Flow State policy, not a universal ban on domain error
types.

**Decision question:** Does this error belong to the established failure algebra and retain expected
channels?

**Effect prescription:** Owner-defined Schema.TaggedError; Result/Effect E carries Diagnostic.

**Existing coverage:** Direct. Custom: `no-parallel-diagnostic-errors`.

**Oxc / decision-model boundary:** FlowState-specific canonical constructor rule directly rejects
recognized parallel error class/tagged-error construction outside Diagnostic owner. Does not
validate every projector meaning.

**Skill evidence:** [F116:50–56](#f116).

### SR059 — Separate expected failure, defect, interruption and cleanup truth [PROPOSED]

**When:** Recovering or translating outcomes

**Rule:** Keep expected tagged failures in E. Catch only understood tags/predicates; preserve
complete Cause/Exit while supervision or cleanup needs it. Translate once at the owner.

**Before — pattern sketch:**

```text
Cause.squash or first-failure extraction before cleanup; broad recovery converting cancellation to a domain error
```

**After — pattern sketch:**

```text
Use catchTag/mapError for understood E; use exit and inspect all Cause.reasons when complete outcomes must become data.
```

**Exception:** Total fallbacks and orDie require explicit domain/architecture policy; host protocols
may require a final string.

**Decision question:** Which outcome lanes must the receiving owner distinguish?

**Effect prescription:** Effect.catchTag/catchIf/mapError/result/exit/failCause; Exit;
Cause.reasons; orDie as policy only (version-sensitive)

**Existing coverage:** None. No matching custom rule verified. Related catalog: P12, P26.

**Oxc / decision-model boundary:** No existing custom/native recognizer establishes this complete
semantic obligation: Keep expected tagged failures in E. Catch only understood tags/predicates;
preserve complete Cause/Exit while supervision or cleanup needs it. Translate once at the owner.

**Skill evidence:** [F091:49–51](#f091); [F093:171–187](#f093); [F094:232–265](#f094); [F098:319–326](#f098).

### SR060 — Express time and retries through bounded explicit policy [PROPOSED]

**When:** Work retries, repeats, polls, expires or sleeps

**Rule:** Make retry/repeat policy explicit: classifier, cadence, backoff/jitter, stopping
condition, and exhaustion outcome. Retry the smallest repeat-safe unit. A transient response does
not prove repeating an external mutation is safe; count initial execution separately from retries.

**Before — pattern sketch:**

```text
setTimeout retry loop with unlimited attempts; retry every failure including unsafe commands
```

**After — pattern sketch:**

```text
Compose Schedule.exponential/jittered/upTo and Effect.retry with a transient predicate; use repeat for successful recurring work.
```

**Exception:** An intentionally permanent owner-scoped daemon may continue until shutdown. Bounds
may be elapsed time. Repeat-on-success differs from retry-on-failure; idempotency may require an
external key or reconciliation.

**Decision question:** Can repetition duplicate an unsafe effect and what stops it?

**Effect prescription:** Clock, bounded Schedule composition, and Effect.retry/retryOrElse/repeat.
Use the installed HttpClient.retryTransient only under an operation-specific repeat-safety contract.

**Existing coverage:** Partial. Custom: `no-numeric-duration`. Native candidates:
`no-restricted-globals`. Related catalog: P10, P26, P25, P25, P25.

**Oxc / decision-model boundary:** Configured policy recognition can require budgets and approved
retry helpers. Error classification, remote idempotency, and shutdown progress need domain evidence
and deterministic tests.

**Source conflict:** Schedule.md:67-75 uses Schedule.take while nearby bounded examples use
Schedule.upTo. Verify installed APIs before authoring an executable replacement.

**Upstream refinement (UI02):** HttpClient.retryTransient classification and a budget do not make
mutations repeat-safe. Use an actual server-supported idempotency contract or an explicitly
idempotent operation. Preserve any required Retry-After policy; its exact timing semantics must be
checked in the consumer version.

**Upstream evidence:** [F133:33–45](#f133); [F133:73–82](#f133); [F146:949–965](#f146); [F146:1025–1045](#f146); [F165:636–686](#f165).

**Skill evidence:** [F098:204–211](#f098); [F094:399–429](#f094); [F095:71–77](#f095); [F069:43–108](#f069); [F069:168–174](#f069); [F017:236–258](#f017); [F114:52–58](#f114); [F085:65–105](#f085); [F033:109–132](#f033).

### SR061 — Choose timeout and absence outcomes as domain contracts [PROPOSED]

**When:** Timeout or not-found behavior is exposed

**Rule:** Decide optional success, typed failure or fallback first; translate generic
timeout/missing-element failures when the domain needs useful recovery fields.

**Before — pattern sketch:**

```text
Promise.race with leaked loser; generic NoSuchElementError leaks from a domain lookup
```

**After — pattern sketch:**

```text
Use timeout/timeoutOption/timeoutOrElse according to explicit domain result; map absence to tagged MissingEntity when required.
```

**Exception:** Pure synchronous absence stays Option/Result.

**Decision question:** Should a deadline be a failure, absence or fallback?

**Effect prescription:** Effect.timeout/timeoutOption/timeoutOrElse/fromOption; Option; Result
(version-sensitive)

**Existing coverage:** Partial. Custom: `no-nullish-function-contracts`.

**Oxc / decision-model boundary:** Nullish syntax restriction does not establish appropriate timeout
alternative, typed recovery fields or meaningful fallback.

**Skill evidence:** [F092:195–211](#f092); [F094:136–141](#f094).

### SR062 — Choose first success versus first completion deliberately [PROPOSED]

**When:** A workflow races competing operations or imposes a deadline.

**Rule:** Match the race contract to its failure and loser-cleanup semantics. Do not assume race
always means the first completion wins.

**Before — pattern sketch:**

```text
// First completion required, but Effect.race(left, right) is selected.
```

**After — pattern sketch:**

```text
// First success required: Effect.race(left, right). First completion required: verify and use Effect.raceFirst.
```

**Exception:** Racing is valid when abandoned operations support cancellation and their external
effects have a recovery policy.

**Decision question:** Should an early failure win, and what owns loser interruption and cleanup?

**Effect prescription:** Effect.race selects the first success and interrupts its loser. Use
Effect.timeout for a timeout failure. Verify raceFirst when completion order is required.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No existing custom/native recognizer establishes this complete
semantic obligation: Match the race contract to its failure and loser-cleanup semantics. Do not
assume race always means the first completion wins.

**Skill evidence:** [F017:244–269](#f017); [F017:57–59](#f017).

### SR063 — Use safe time parsing and preserve units and calendar semantics [PROPOSED]

**When:** External values become durations or zoned dates.

**Rule:** Parse untrusted time input through safe constructors and reject invalid values. Keep
duration units and time-zone/calendar meaning explicit.

**Before — pattern sketch:**

```text
const timeout = Duration.fromInputUnsafe(externalDuration)
```

**After — pattern sketch:**

```text
const timeout = Duration.fromInput(externalDuration)
```

**Exception:** Unsafe constructors are appropriate for trusted constants or values already proven
valid. Safe parsing still requires domain checks such as positive, finite, bounded timeout.

**Decision question:** Is this elapsed duration, a calendar operation, or a zoned instant; which
values are valid for this domain?

**Effect prescription:** Use Duration.fromInput and DateTime.make/makeZoned; use typed Duration
arithmetic and DateTime calendar operations rather than mixed numeric units.

**Existing coverage:** Partial. Custom: `no-numeric-duration`. Related catalog: P05.

**Oxc / decision-model boundary:** Numeric duration token rule does not validate
positivity/finiteness/calendar/timezone semantics.

**Skill evidence:** [F016:95–125](#f016); [F016:144–218](#f016); [F016:224–245](#f016); [F016:288–304](#f016); [F014:40–78](#f014); [F014:104–134](#f014).

### SR064 — Expose small domain policies rather than raw machinery [PROPOSED]

**When:** Consumers customize timing, retry or concurrency

**Rule:** Accept useful normalized inputs and small policy objects; expose raw Schedule/concurrency
machinery only when full semantics are part of the public contract. Validate positive-finite
durations after normalization.

**Before — pattern sketch:**

```text
API requires consumers to construct internal timers or understand Schedule output/error/R for a simple interval
```

**After — pattern sketch:**

```text
Accept Duration.Input and normalize once; expose retry count plus domain backoff defaults rather than every internal scheduler control.
```

**Exception:** Raw Schedule is appropriate when consumers deliberately own that expressiveness.

**Decision question:** Which options are caller policy rather than implementation wiring?

**Effect prescription:** Duration.Input; Config.duration; Schedule (version-sensitive)

**Existing coverage:** Partial. Custom: `no-public-runtime-infrastructure`, `no-god-service-shape`.

**Oxc / decision-model boundary:** Selected exported raw handles/service member counts are
recognized; sufficient least authority and useful normalized policies remain API decisions.

**Skill evidence:** [F092:23–45](#f092); [F092:228–242](#f092).

## Services, layers, configuration, and observability

### SR065 — Inject capabilities rather than operation payloads [PROPOSED]

**When:** Deciding whether a dependency belongs in arguments or Context

**Rule:** Pass IDs, commands, payloads, filters and limits as arguments. Model
substitutable/contextual capabilities as services and retain their R through intermediate calls.

**Before — pattern sketch:**

```text
Turning every request input into a service; threading a dependency bag through unrelated helpers
```

**After — pattern sketch:**

```text
Pass id to findUser(id), yield Users at its deepest use, provide UsersLive at the composition edge.
```

**Exception:** Authenticated request context, tenant identity and transaction context may be
contextual capabilities when established by the boundary.

**Decision question:** Is this business input or a capability established by context?

**Effect prescription:** Context.Service; Layer; Effect.provideService

**Existing coverage:** Partial. Custom: `no-known-value-widening`, `no-unknown`,
`no-service-shape-parameter-extraction`. Native candidates:
`typescript/no-unnecessary-type-parameters`. Related catalog: P07, P13.

**Oxc / decision-model boundary:** Existing token/value-flow and generic signals cannot prove all
callback A/E/R relationships or capability/payload separation.

**Source conflict:** CONSUMER_ERGONOMICS:215-221 permits request-established contextual values as
services; FUNDAMENTALS:191-196 rejects ordinary request data as services. Preserve the
capability/data distinction.

**Skill evidence:** [F093:191–217](#f093); [F098:21–28](#f098); [F092:215–226](#f092).

### SR066 — Keep service requirements cohesive and stable dependencies captured [PROPOSED]

**When:** A module accepts dependencies or constructs a service.

**Rule:** Service owns one capability; capture stable dependencies at Layer construction, pass
request values per operation, configure at host root.

**Before — pattern sketch:**

```text
Pass god dependency bag then Pick unrelated pieces; service lookup for every pure helper.
```

**After — pattern sketch:**

```text
Narrow service capability with stable ports captured in FooLive; method parameters contain request data.
```

**Exception:** Sharing compatible data types does not require sharing workflow policy.

**Decision question:** Which dependency changes per request, and which belongs to service lifetime?

**Effect prescription:** Context.Service and Layer for actual substitution seams, not arbitrary
helper indirection.

**Existing coverage:** Partial. Custom: `no-god-service-shape`,
`no-service-shape-parameter-extraction`, `no-direct-process-env`.

**Oxc / decision-model boundary:** Member count/type extraction/config reads are recognized; one
capability and stable/request dependency binding remain design decisions.

**Skill evidence:** [F115:88–95](#f115); [F103:107–114](#f103).

### SR067 — Keep service requirements honest and optionality intentional [PROPOSED]

**When:** Code consumes host capabilities or provides dependency defaults.

**Rule:** Use required service keys for required capabilities. Use optional lookup or defaults only
when absence is a valid contract state.

**Before — pattern sketch:**

```text
Effect.serviceOption(Database).pipe(Effect.map(Option.getOrElse(() => dummyDatabase)))
```

**After — pattern sketch:**

```text
Effect.service(Database)
```

**Exception:** Optional telemetry and overridable defaults can use serviceOption or
Context.Reference. Defaults must be safe and intentional.

**Decision question:** Can this capability genuinely be absent, or does the fallback conceal missing
wiring?

**Effect prescription:** Use Context.Service and Effect.service; use Effect.serviceOption for
optional host capabilities and Context.Reference for a cached overridable default.

**Existing coverage:** Partial. Custom: `no-unknown`, `no-public-runtime-infrastructure`. Related
catalog: P07.

**Oxc / decision-model boundary:** Unknown/runtime-handle syntax does not establish honest
required/optional service semantics.

**Skill evidence:** [F017:293–353](#f017); [F012:132–145](#f012); [F012:197–205](#f012).

### SR068 — Give unrelated services distinct runtime identities [PROPOSED]

**When:** Multiple Context service keys are defined or contexts cross capability boundaries.

**Rule:** Do not reuse the same runtime string for unrelated services. Provide only the capabilities
the boundary should receive.

**Before — pattern sketch:**

```text
const Database = Context.Service<DatabaseApi>("Service");
const Mail = Context.Service<MailApi>("Service");
```

**After — pattern sketch:**

```text
const Database = Context.Service<DatabaseApi>("Database");
const Mail = Context.Service<MailApi>("Mail");
```

**Exception:** Intentional replacement of one service uses the same key. Context.merge is
right-biased and must be ordered accordingly.

**Decision question:** Are duplicate keys intentional overrides, and which capabilities may cross
this boundary?

**Effect prescription:** Use distinct Context.Service identities; use Context.pick or omit to
restrict context propagation.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Runtime string identity collision needs cross-declaration/project
analysis; intentional replacement remains valid.

**Skill evidence:** [F012:58–69](#f012); [F012:143–149](#f012); [F012:290–329](#f012).

### SR069 — Do not bypass typed Context construction and access [PROPOSED]

**When:** Normal application code builds or reads service contexts.

**Rule:** Prefer typed immutable Context constructors and lookups. Unsafe map aliases and unchecked
lookup need a bounded integration justification.

**Before — pattern sketch:**

```text
const services = Context.makeUnsafe(sharedMutableMap)
```

**After — pattern sketch:**

```text
const services = Context.make(Port, 8080)
```

**Exception:** Low-level integration may use unsafe APIs if ownership, presence, and mutation
guarantees are established and tested. Runtime marker guards do not prove particular services are
present.

**Decision question:** Does the context type prove presence, and can an external alias mutate its
map?

**Effect prescription:** Use Context.make/add/merge and Context.get; use getOption for potentially
absent services.

**Existing coverage:** Partial. Custom: `no-empty-context-make-unsafe`.

**Oxc / decision-model boundary:** Current rule only detects empty Map Context.makeUnsafe, not other
unsafe construction/access or proof of service membership.

**Skill evidence:** [F012:248–285](#f012); [F012:332–340](#f012); [F012:365–396](#f012).

### SR070 — Choose Layer construction by actual acquisition semantics [PROPOSED]

**When:** Building a service implementation

**Rule:** Use direct provision/Layer.succeed for existing values and Layer.effect for
effectful/fallible construction. Keep construction failures and residual requirements visible.

**Before — pattern sketch:**

```text
Layer.succeed(Service, eagerlyOpenedConnection); effectful startup hidden before Layer construction
```

**After — pattern sketch:**

```text
Use Layer.effect(Service, Effect.acquireRelease(connect, disconnect)); use Layer.succeed only for an already owned non-resource value.
```

**Exception:** A resource already owned elsewhere may be provided as a borrowed capability with its
owner documented.

**Decision question:** Where are construction failure and release represented?

**Effect prescription:** Layer.succeed/effect; Effect.acquireRelease; Layer.buildWithScope (v4
construction is version-sensitive)

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Layer construction/provision semantics are not established by an
existing rule; accurate A/E/R types and acquisition/lifetime tests are decisive.

**Skill evidence:** [F098:32–48](#f098); [F096:13–42](#f096).

### SR071 — Keep implementation Layers private and lifetime-correct [PROPOSED]

**When:** A higher service uses a lower implementation capability

**Rule:** Capture stable lower dependencies while constructing the higher Layer and use
Layer.provide. Keep operation-specific dependencies in R; use provideMerge only when consumers
intentionally require both.

**Before — pattern sketch:**

```text
Capturing a request-specific tenant in a long-lived Users service; provideMerge exposes every dependency by default
```

**After — pattern sketch:**

```text
Capture host-stable Database in UsersLive with Layer.provide(DatabaseLive); leave per-operation context as a requirement.
```

**Exception:** Expose both services if downstream composition deliberately consumes both.

**Decision question:** Is this dependency stable for the entire higher service lifetime?

**Effect prescription:** Layer.effect/provide/provideMerge

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Layer construction/provision semantics are not established by an
existing rule; accurate A/E/R types and acquisition/lifetime tests are decisive.

**Skill evidence:** [F093:210–217](#f093); [F098:78–96](#f098); [F097:94–101](#f097).

### SR072 — Wire Layer dependencies with provisioning rather than sibling merging [PROPOSED]

**When:** One layer needs a service produced by another layer.

**Rule:** Feed dependency outputs into the dependent Layer's requirements. Merge independent outputs
only. Preserve A/E/R and choose whether provided dependencies remain exposed to downstream
consumers.

**Before — pattern sketch:**

```text
Layer.mergeAll(database, usersRequiringDatabase)
```

**After — pattern sketch:**

```text
usersRequiringDatabase.pipe(Layer.provide(database))
```

**Exception:** Layer.provideMerge is correct when both outputs are required. Layer.fresh is for
intentional isolation, not a remedy for a misunderstood dependency graph.

**Decision question:** Does this layer consume the other output or merely coexist with it?

**Effect prescription:** Layer.provide for private dependencies; provideMerge for retained outputs;
merge/mergeAll for independent branches.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Current service/Layer rules recognize selected forms. Dependency
relationships and exposure require compiler checks plus construction/release-count tests.

**Source conflict:** The source contains a malformed Metrics declaration and raw console/process
examples. Preserve the guidance, not those examples.

**Upstream refinement (UO04):** Sharing follows Layer value identity and memoization ownership, not
textual similarity between constructors. Tests should count acquisitions and dependent release
order. provideMerge deliberately retains capabilities; fresh deliberately isolates them. Do not copy
upstream readonly/cast styles as local policy.

**Upstream evidence:** [F124:53–69](#f124); [F158:35–42](#f158); [F158:231–249](#f158); [F158:347–365](#f158); [F120:3770–3786](#f120).

**Skill evidence:** [F039:363–405](#f039); [F090:45–108](#f090); [F087:33–90](#f087).

### SR073 — Make Layer sharing and isolation explicit [PROPOSED]

**When:** Resource-backed layers are reused or rebuilt.

**Rule:** Build services at their intended host, request, or test lifetime. Reuse Layer identities
when sharing is required; choose fresh instances for isolation. Apply request overrides locally and
give acquired overrides request-owned scopes.

**Before — pattern sketch:**

```text
const graph = Layer.merge(makeDatabaseLayer(), makeDatabaseLayer())
```

**After — pattern sketch:**

```text
const database = makeDatabaseLayer();
const graph = Layer.merge(database, database)
```

**Exception:** Shared test infrastructure is valid when shared state is part of the contract.
Independent tenants may need separate owners. Do not mutate a shared runtime or attach request
finalizers to its host scope.

**Decision question:** Must these consumers share one acquisition, or intentionally receive separate
resources?

**Effect prescription:** Layer.fresh for intentional isolation; local Effect.provideService for
borrowed values; Effect.scoped plus a request Layer for acquired overrides. Custom MemoMaps need an
explicit owner.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Syntax can identify manual/fresh construction, not intended
identity. Test acquisition counts, failure retention, disposal, and concurrent contextual isolation.

**Skill evidence:** [F039:128–159](#f039); [F039:213–244](#f039); [F039:504–519](#f039); [F098:86–96](#f098); [F097:54–78](#f097); [F097:188–194](#f097); [F095:133–141](#f095).

### SR074 — Decode configuration and redact secrets at construction [PROPOSED]

**When:** Configuration currently comes from use-site environment reads

**Rule:** Decode typed configuration once at its owning construction boundary. Validate domain
ranges and units, assemble the complete configuration, and inject providers at the host root rather
than reading ambient values throughout business work.

**Before — pattern sketch:**

```text
process.env and coercion throughout methods; broad Config.orElse hides invalid deployment values
```

**After — pattern sketch:**

```text
Config.all with Config.duration and Config.redacted; yield in Layer construction; install provider at application root.
```

**Exception:** Dynamic reload needs a separate refresh owner. Plain numeric parsing does not
establish a valid port. Explicit configuration records are valid when admitted through the same
contract.

**Decision question:** Does this fallback cover missing configuration or also conceal malformed
values?

**Effect prescription:** Config domain constructors/schema, all, duration, redacted, and
ConfigProvider layers; Config.Wrap/unwrap only when supported by the installed version.

**Existing coverage:** Partial. Custom: `no-direct-process-env`. Related catalog: P04, P05, P06,
P26.

**Oxc / decision-model boundary:** Existing process.env restrictions establish placement. Approved
Config construction can strengthen boundaries; value validity, provider precedence, and
once-per-owner acquisition need tests.

**Skill evidence:** [F092:68–98](#f092); [F091:100–101](#f091); [F009:27–60](#f009); [F009:87–109](#f009); [F009:23–25](#f009); [F010:27–45](#f010); [F010:139–163](#f010); [F010:71–87](#f010).

### SR075 — Do not hide invalid configuration with a broad fallback [PROPOSED]

**When:** Configuration supports missing values, defaults, or layered sources.

**Rule:** Default only authorized absence. Let invalid configured values and source failures surface
instead of silently choosing another configuration.

**Before — pattern sketch:**

```text
Config.number("PORT").pipe(Config.orElse(() => Config.succeed(3000)))
```

**After — pattern sketch:**

```text
Config.port("PORT").pipe(Config.withDefault(3000))
```

**Exception:** Fallback on invalid data can be an explicit product policy. Provider fallback order
determines which source wins and must be deliberate.

**Decision question:** Is the original value absent, malformed, or unavailable because its source
failed?

**Effect prescription:** Use Config.withDefault or option for missing data; use
ConfigProvider.orElse for missing-path fallback with source errors preserved.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P04, P26.

**Oxc / decision-model boundary:** No current rule distinguishes absent config from
malformed/provider failure or validates fallback order.

**Skill evidence:** [F009:112–135](#f009); [F010:98–106](#f010); [F010:166–192](#f010).

### SR076 — Keep secrets redacted until the foreign boundary [PROPOSED]

**When:** Configuration supplies credentials or other sensitive strings.

**Rule:** Keep credentials wrapped through configuration, storage, inspection, and telemetry. Unwrap
only at the trusted foreign consumer. Separately validate required presence and content; redaction
does not establish credential validity.

**Before — pattern sketch:**

```text
const apiKey = yield* Config.string("API_KEY")
```

**After — pattern sketch:**

```text
const apiKey = yield* Config.redacted("API_KEY")
```

**Exception:** Redacted is not encryption. Wiping a wrapper does not zero memory or erase aliases.
Plaintext headers and separately attached rejected input need their own disclosure policy.

**Decision question:** Can this value appear in diagnostics or string interpolation before its
intended use?

**Effect prescription:** Config.redacted and Redacted.make; keep Redacted.value close to trusted
I/O. Use the installed comparison API when secret equality is required.

**Existing coverage:** Partial. Custom: `no-direct-process-env`. Related catalog: P04.

**Oxc / decision-model boundary:** Environment and assertion rules do not prove secret-flow safety.
Configured approved unwrap/observation boundaries and disclosure tests are stronger than
identifier-name guesses.

**Upstream refinement (US04):** Rejected-input retention is a disclosure, size, and alias-ownership
boundary. Schema defaults reportInput to false; an rc.112 probe confirmed opt-in retains the
original reference. Keep paths/reasons and record separately redacted, bounded input only when
authorized. User-created SchemaIssue objects are not automatically scrubbed. hasInput distinguishes
retained undefined from absent input.

**Upstream evidence:** [F136:6538–6563](#f136); [F143:1190–1204](#f143).

**Skill evidence:** [F009:162–168](#f009); [F059:5–5](#f059); [F059:19–43](#f059); [F059:57–59](#f059).

### SR077 — Keep host I/O behind replaceable services [PROPOSED]

**When:** Business logic needs filesystem, platform paths, or observable console output.

**Rule:** Depend on injected platform services; provide concrete implementations at the host
boundary.

**Before — pattern sketch:**

```text
Read files and join platform paths through imported host globals inside domain logic.
```

**After — pattern sketch:**

```text
const fs = yield* FileSystem.FileSystem; const path = yield* Path.Path; return yield* fs.readFileString(path.join(directory, name));
```

**Exception:** A platform adapter may use native APIs to implement the service. Injectable POSIX
Path.layer is not a Windows implementation.

**Decision question:** Can a test replace I/O and path semantics without changing business code?

**Effect prescription:** FileSystem.FileSystem, Path.Path, Console, Layers and layerNoop for tests.

**Existing coverage:** Partial. Custom: `no-effect-runner-in-domain`, `no-direct-process-env`,
`no-inward-module-dependency`. Native candidates: `no-restricted-imports`, `no-restricted-globals`.

**Oxc / decision-model boundary:** Existing boundary rules cover configured imports/ambient
execution; replacing actual platform services and correct Path platform semantics remain
decision/proof obligations.

**Skill evidence:** [F024:28–48](#f024); [F024:175–184](#f024); [F049:28–46](#f049); [F049:157–167](#f049); [F011:1–6](#f011); [F011:44–54](#f011).

### SR078 — Keep observability contextual, bounded and separate from domain values [PROPOSED]

**When:** Work needs logs, spans, metrics or correlation

**Rule:** Own exporters, flushing, and contextual instrumentation at service/host boundaries.
Preserve trace parentage, classify outcomes, redact sensitive values, and bound metric series. Keep
operational telemetry dependencies out of pure domain signatures unless telemetry is the domain.

**Before — pattern sketch:**

```text
Logger parameter through every pure helper; stringified Cause loses classification; unbounded user-derived metric labels
```

**After — pattern sketch:**

```text
Effect.annotateLogs/withSpan at request/service boundaries; Layer-provided Logger/Tracer/Metric; preserve complete outcomes in diagnostic owners.
```

**Exception:** User-visible Console output and per-request trace attributes can be valid. Trace
attributes are not automatically appropriate metric dimensions. Hot pure helpers need no spans.

**Decision question:** Can operators correlate this work without changing its business result or
leaking secrets?

**Effect prescription:** Logger/Tracer/Metric layers; Effect.annotateLogs/withSpan; scoped
Console.withTime/withGroup; Metric.timer and deliberate attributes.

**Existing coverage:** None. Custom: `no-direct-process-env`. Related catalog: P21.

**Oxc / decision-model boundary:** Console/environment/import checks recognize some boundaries.
Cardinality, parent propagation, redaction, and shutdown flushing require configuration review and
owner tests.

**Skill evidence:** [F098:283–293](#f098); [F092:245–255](#f092); [F094:657–681](#f094); [F095:115–123](#f095); [F011:56–107](#f011); [F040:23–30](#f040); [F040:68–85](#f040); [F043:79–105](#f043); [F082:32–51](#f082); [F082:74–82](#f082).

## Resource and child lifetimes

### SR079 — Assign one reachable resource owner and release path [PROPOSED]

**When:** Work acquires or retains resources, fibers, scopes, caches, listeners or subscriptions

**Rule:** Give mutable facts, acquired resources, registrations, fibers, and cleanup one reachable
owner. Ensure all supported exits and partial construction release successfully acquired
obligations, preserving order and complete cleanup outcomes.

**Before — pattern sketch:**

```text
Cleanup callback arrays with detached ownership; acquired handles outlive the service that created them
```

**After — pattern sketch:**

```text
Use Effect.acquireRelease inside the owning Layer/Scope; the host awaits owner disposal.
```

**Exception:** Borrowed resources keep their original owner and must not be released twice. Derived
projections can duplicate data without becoming competing authority.

**Decision question:** Who can await cleanup after every exit lane?

**Effect prescription:** Scope and Effect.acquireRelease in the resource-owning Layer/service. Host
shutdown must await disposal.

**Existing coverage:** Partial. Custom: `no-unmanaged-effect-scope`, `no-swallowed-cleanup-error`,
`no-generic-utility-module`, `no-god-service-shape`. Related catalog: P20, P29, P09, P16, P25, P17,
P26.

**Oxc / decision-model boundary:** Existing scope/fiber rules are placement checks. Ownership
reachability, partial construction, release order, and retention require owner-driven lifecycle
proofs.

**Skill evidence:** [F091:69–77](#f091); [F098:44–57](#f098); [F095:79–86](#f095); [F096:89–98](#f096); [F110:14–14](#f110); [F111:38–40](#f111); [F111:60–62](#f111).

### SR080 — Bracket single-use resources and distinguish unconditional cleanup [PROPOSED]

**When:** A call opens a resource for one use or requires a final action

**Rule:** Register release atomically with successful acquisition. Use a lexical bracket for one use
and a scoped acquisition for a composed lifetime. Distinguish resource-created release from
unconditional or outcome-dependent final actions.

**Before — pattern sketch:**

```text
Open resource, return it with an optional close callback; onExit attached too late to own successful acquisition
```

**After — pattern sketch:**

```text
Effect.acquireUseRelease(openConnection, use, closeConnection); scoped multi-step use retains Scope only when the caller composes the lifetime.
```

**Exception:** Expose Scope when callers genuinely compose the lifetime. A borrowed host resource
can outlive an operation. Scope.provide alone does not close a scope; partial acquisition must clean
itself if it never returns a handle.

**Decision question:** Is cleanup unconditional, outcome-dependent, or created only by successful
acquisition?

**Effect prescription:** Effect.acquireUseRelease; acquireRelease within scoped/Layer.effect;
ensuring/onExit for matching final actions; Scope.use for explicit scope ownership.

**Existing coverage:** Partial. Custom: `no-unmanaged-effect-scope`, `no-swallowed-cleanup-error`.
Related catalog: P09, P16, P20, P17, P26, P17.

**Oxc / decision-model boundary:** Approved acquisition helpers can be required syntactically. No
rule proves all exit paths, cancellation gaps, finalizer order, or acquisition-specific
interruptibility.

**Upstream refinement (UO01):** acquireRelease closes the acquisition-to-finalizer gap, but partial
acquisition must clean itself before returning a handle. rc.112 acquisition is uninterruptible by
default; interruptible:true needs an acquisition-specific cancellation law. Do not mask arbitrary
unbounded foreign work. Newer Scope test behavior is not proof of the baseline implementation.

**Upstream evidence:** [F125:28–44](#f125); [F156:1386–1403](#f156); [F162:123–142](#f162); [F119:12865–12934](#f119).

**Skill evidence:** [F094:586–609](#f094); [F092:335–350](#f092); [F017:373–433](#f017); [F071:59–109](#f071); [F071:113–135](#f071); [F039:297–319](#f039).

### SR081 — Refresh resources under an explicit replacement contract [PROPOSED]

**When:** An acquired value is refreshed manually or periodically

**Rule:** Own refreshable acquisition and every replacement release in one scope. Specify
manual/automatic refresh, overlap, old-value visibility, failed-refresh retention, and shutdown.
Hide the mutable refresh handle behind domain methods.

**Before — pattern sketch:**

```text
Unscoped let current connection with ad hoc replacement and no failure semantics
```

**After — pattern sketch:**

```text
Create Resource.manual(loadConfig) during Layer construction and expose Resource.get(current).
```

**Exception:** A cache or immutable value can be simpler. Serving the last successful value after
failure is allowed only when stale data remains acceptable.

**Decision question:** What remains visible during refresh and after refresh failure?

**Effect prescription:** Resource.manual/auto/get/refresh with scoped acquisition and an explicit
Schedule where periodic refresh is required.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Constructor and boundary policies can request an owner. Refresh
overlap, stale-value validity, failure evidence, and replaced-handle release need deterministic
tests.

**Source conflict:** Resource.md:85-87 uses Effect.catchAll, which may be stale relative to v4
catch. Do not copy that example without version verification.

**Skill evidence:** [F098:60–68](#f098); [F096:44–67](#f096); [F063:19–47](#f063); [F063:49–95](#f063); [F063:109–124](#f063).

### SR082 — Use one disposed host runtime rather than nested runners [PROPOSED]

**When:** A non-Effect host repeatedly executes programs

**Rule:** Build one reusable runtime per actual host/test lifetime. Execute core Effects only
through its approved host adapters, reuse the graph, and await disposal. Do not rebuild runtimes per
helper, nest runners, or execute after disposal.

**Before — pattern sketch:**

```text
runPromise inside a service; ManagedRuntime.make inside every handler/render; process-global unowned runtime
```

**After — pattern sketch:**

```text
Compose AppLive once, create ManagedRuntime at host startup, use its runner in handlers, dispose from host shutdown.
```

**Exception:** Separate requests/tenants may intentionally require isolated, bracketed runtimes. A
standalone process may use its platform entrypoint instead of ManagedRuntime.

**Decision question:** Who owns the runtime and rejects work after shutdown?

**Effect prescription:** ManagedRuntime.make with runPromise/runPromiseExit at host boundaries and
dispose/disposeEffect at teardown; NodeRuntime.runMain or Layer.launch for matching process
ownership.

**Existing coverage:** Partial. Custom: `no-effect-runner-in-domain`,
`no-public-runtime-infrastructure`. Related catalog: P17.

**Oxc / decision-model boundary:** Existing runner/public-infrastructure rules cover placement.
Construction counts, reuse, late calls, and disposal completion require host integration tests.

**Upstream refinement (UO07):** ManagedRuntime also needs a reachable disposer when its host API
returns convenience functions. Use a process runner/Layer.launch only for the lifetime it actually
owns. Reentrant/idempotent disposal edge cases need consumer-version tests; a newer upstream
regression test does not certify rc.112.

**Upstream evidence:** [F140:1–10](#f140); [F159:6–24](#f159); [F159:50–71](#f159); [F158:389–399](#f158).

**Skill evidence:** [F098:98–105](#f098); [F097:169–178](#f097); [F096:72–87](#f096); [F095:20–23](#f095); [F041:3–3](#f041); [F041:21–42](#f041); [F041:82–106](#f041); [F068:20–36](#f068); [F045:15–21](#f045); [F114:60–66](#f114); [F089:15–60](#f089); [F090:110–129](#f090).

### SR083 — Attach fibers to the lifetime that actually owns them [PROPOSED]

**When:** Launching child, background or keyed work

**Rule:** Attach asynchronous work to the lifetime that owns its obligations. Parent work stops with
the parent; service work stops with its scope. Dynamic groups, keyed replacement, and detached host
work need explicit supervision, removal, and awaited shutdown.

**Before — pattern sketch:**

```text
Detached fire-and-forget tasks nobody awaits or cancels
```

**After — pattern sketch:**

```text
forkChild for parent work, forkScoped in service Layer for workers, FiberMap for matching keyed replacement laws.
```

**Exception:** Work may outlive a request only under another named owner. Replacement may be
forbidden; use only-if-missing policy where required. Keep uninterruptible regions limited to actual
atomic transitions.

**Decision question:** Who interrupts and observes this fiber after its launcher ends?

**Effect prescription:** forkChild for parent work; forkScoped/forkIn for scope ownership; FiberSet,
FiberMap, or FiberHandle for matching group/replacement laws. Detached work still needs a host
owner.

**Existing coverage:** Partial. Custom: `no-unsafe-fiber-methods`, `no-effect-runner-in-domain`,
`no-unmanaged-effect-scope`. Native candidates: `typescript/no-floating-promises`,
`typescript/no-misused-promises`. Related catalog: P09, P17, P20, P23.

**Oxc / decision-model boundary:** Existing fork/fiber/scope checks recognize suspicious execution.
Lifetime choice, failure supervision, replacement identity, and retention need cancellation and
cleanup tests.

**Upstream refinement (UO02):** Use forkScoped/forkIn for a service worker and Layer.effectDiscard
for a worker-only Layer. A fork establishes lifetime, not installation readiness or the desired
failure supervision. A separate Deferred may establish readiness. Newer already-closed-scope tests
are proof ideas, not verified rc.112 edge behavior.

**Upstream evidence:** [F126:9–30](#f126); [F156:2928–2997](#f156); [F119:17003–17142](#f119).

**Skill evidence:** [F098:174–199](#f098); [F095:60–69](#f095); [F017:436–444](#f017); [F020:60–95](#f020); [F020:120–130](#f020); [F023:23–76](#f023); [F022:25–54](#f022); [F021:23–44](#f021); [F110:21–21](#f110); [F111:38–42](#f111).

### SR084 — Terminate child ownership and retention promptly [PROPOSED]

**When:** An owner starts child work or resources.

**Rule:** Await full child Exit and remove completed child retention; do not treat a closed flag as
proof of release.

**Before — pattern sketch:**

```text
Parent retains disposed-child finalizer; close flag is set before real release completes.
```

**After — pattern sketch:**

```text
Owner scopes acquisition and child fiber, observes completion Exit, and releases parent retention when child ends.
```

**Exception:** Request, process, and detached background lifetimes can differ, but must be explicit.

**Decision question:** Does completing the child release its parent registration and preserve
finalizer failures?

**Effect prescription:** Scoped acquisition and Effect.forkIn; observe actual acquisition and
release in tests.

**Existing coverage:** Partial. Custom: `no-unsafe-fiber-methods`. Related catalog: P20.

**Oxc / decision-model boundary:** Unsafe API restriction is partial; closed flag is not release
proof and child-retention cleanup requires behavior tests.

**Skill evidence:** [F102:62–66](#f102); [F114:68–85](#f114).

### SR085 — Distinguish waiting for outcomes from propagating failures [PROPOSED]

**When:** A supervisor waits for one fiber or a dynamic fiber owner.

**Rule:** Choose whether waiting should return Exit data, propagate failure, or only detect
emptiness. Do not substitute join for awaitEmpty without matching semantics.

**Before — pattern sketch:**

```text
yield* FiberSet.join(workers) // Intended only to wait until idle.
```

**After — pattern sketch:**

```text
yield* FiberSet.awaitEmpty(workers)
```

**Exception:** A supervisor that must fail with its workers should join. Fiber.interrupt waits for
cleanup; merely requesting cancellation elsewhere does not prove completion.

**Decision question:** Does this caller need every outcome, propagated failure, or only completion
of current work?

**Effect prescription:** Use Fiber.await versus Fiber.join, awaitAll versus joinAll, and
managed-owner awaitEmpty versus join according to the contract.

**Existing coverage:** Partial. Custom: `no-unsafe-fiber-methods`.

**Oxc / decision-model boundary:** Unsafe API syntax covered; waiting versus failure propagation or
completed interruption are not.

**Skill evidence:** [F020:24–62](#f020); [F020:98–116](#f020); [F023:50–71](#f023); [F022:92–105](#f022); [F021:74–87](#f021).

### SR086 — Own cache identity, capacity, error retention and eviction release [PROPOSED]

**When:** Repeated keyed results or resources are retained

**Rule:** Construct cache once per owning Layer/Scope; specify key equivalence, capacity, TTL,
invalidation, failure caching and close. Use ScopedCache when entries own resources.

**Before — pattern sketch:**

```text
Cache.make per lookup; treating retained failure like success without policy; resource eviction without release
```

**After — pattern sketch:**

```text
Own Cache in service construction; choose TTL from Exit when errors and successes need different retention; use ScopedCache for resource entries.
```

**Exception:** Expose Cache only when consumers actually own invalidation, refresh and key identity.

**Decision question:** Which outcomes are retained for how long, and what releases an evicted value?

**Effect prescription:** Cache; ScopedCache; Exit-sensitive TTL (version-sensitive)

**Existing coverage:** None. No matching custom rule verified. Related catalog: P20, P08.

**Oxc / decision-model boundary:** Identity/failure/eviction/reference lifetime decisions require
owner laws, not a universal cache/pool/Map preference.

**Upstream refinement (UO06):** Cache.makeWith can select Exit-aware TTL and
construction-versus-lookup service requirements. Decide which caller environment owns authorization.
Construction capture and retained failures can be correct. LayerMap idle TTL releases idle keys but
does not bound simultaneously active keys. Resource release remains separate from value caching.

**Upstream evidence:** [F137:1–7](#f137); [F137:198–225](#f137); [F153:1673–1702](#f153); [F127:50–63](#f127); [F117:190–212](#f117).

**Skill evidence:** [F098:213–224](#f098); [F092:260–280](#f092).

### SR087 — Choose caches and pools by resource lifetime and failure policy [PROPOSED]

**When:** Shared lookup results or reusable handles need bounded retention.

**Rule:** Choose explicit capacity, retention, failure caching, and release behavior. Do not use an
ordinary value cache for resources whose eviction must close handles.

**Before — pattern sketch:**

```text
const clients = yield* Cache.make({ capacity: 100, lookup: acquireClient })
```

**After — pattern sketch:**

```text
const clients = yield* ScopedCache.make({ capacity: 100, lookup: Effect.acquireRelease(acquireClient, closeClient) })
```

**Exception:** Pool fits bounded reusable leased items; RcMap fits scope-retained keyed resources.
Cache fits resource-free values. Reference-held entries need not obey eviction semantics.

**Decision question:** Is the object a cached value, a scoped resource, a lease, or a
reference-counted resource; what TTL should failed lookups have?

**Effect prescription:** Use Cache for values, ScopedCache for entry-owned scopes, Pool.get for
scoped leases, Pool.invalidate for broken items, and RcMap.get for scoped references.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P21, P20.

**Oxc / decision-model boundary:** Capacity/failure retention/resource eviction are contract
choices; data cache cannot be assumed a resource owner.

**Skill evidence:** [F004:25–53](#f004); [F004:67–109](#f004); [F072:23–55](#f072); [F052:19–62](#f052); [F057:31–80](#f057).

### SR088 — Use reference-counted keyed ownership only for active-use sharing [PROPOSED]

**When:** Keyed resources should live while references use them

**Rule:** Use RcMap with scoped acquisition/release; define duplicate acquisition, references, idle
release, failed acquisition and invalidation. Do not substitute memoization or Pool semantics.

**Before — pattern sketch:**

```text
An unbounded map of live resources with manually guessed user counts
```

**After — pattern sketch:**

```text
Acquire keyed resource through an owned RcMap and release each lease with the using Scope.
```

**Exception:** Use Cache for result retention, Pool for interchangeable leases or resolver for
batching.

**Decision question:** Does retention depend on active references or a caching policy?

**Effect prescription:** RcMap; Scope (version-sensitive)

**Existing coverage:** None. No matching custom rule verified. Related catalog: P08, P20.

**Oxc / decision-model boundary:** Identity/failure/eviction/reference lifetime decisions require
owner laws, not a universal cache/pool/Map preference.

**Skill evidence:** [F098:226–234](#f098).

### SR089 — Attach resource lifetime to actual consumption [PROPOSED]

**When:** A file, stream, pull, logger, subscription, or service owns external resources.

**Rule:** Keep resource use inside its owning scope and release on success, failure, and
interruption.

**Before — pattern sketch:**

```text
const handle = yield* Effect.scoped(fs.open(path)); return handle
```

**After — pattern sketch:**

```text
yield* Effect.scoped(Effect.gen(function*() { const handle = yield* fs.open(path); return yield* handle.readAlloc(size); }))
```

**Exception:** A transferred resource must also transfer an explicit open owner; returning a path to
a deleted scoped temporary file is not a usable resource.

**Decision question:** Can any consumer outlive the scope that acquired its resource?

**Effect prescription:** Effect.acquireUseRelease/acquireRelease/addFinalizer;
Stream.scoped/ensuring; FileSystem.open/makeTempFileScoped; Logger.toFile.

**Existing coverage:** Partial. Custom: `no-unmanaged-effect-scope`. Related catalog: P09, P16, P29.

**Oxc / decision-model boundary:** Scope acquisition syntax does not prove resource remains open
through actual lazy consumption.

**Skill evidence:** [F088:15–51](#f088); [F088:78–96](#f088); [F024:106–129](#f024); [F006:157–175](#f006); [F006:208–218](#f006); [F040:68–85](#f040).

### SR090 — Claim work only when the Effect executes [PROPOSED]

**When:** An operation returns a lazy Effect and owns shared completion or admission state.

**Rule:** Move claims, completion allocation, and admission closure into the executing owner
transition; install completion without an interruption gap.

**Before — pattern sketch:**

```text
const dispose = () => { completion ??= Deferred.makeUnsafe(); return cleanup(completion); };
```

**After — pattern sketch:**

```text
const dispose = () => Effect.suspend(() => /* executing owner claim with guaranteed settlement */ cleanup);
```

**Exception:** Pure construction may allocate private immutable descriptions; do not confuse cached
terminal disposal with retryable explicit release.

**Decision question:** Can constructing then discarding the Effect strand later callers?

**Effect prescription:** Effect.suspend and Effect.uninterruptibleMask around claim/completion
installation, with restored interruption for waiters.

**Existing coverage:** Partial. Custom: `no-stateful-effect-construction`,
`no-eager-stateful-effect-succeed`. Related catalog: P11, P17.

**Oxc / decision-model boundary:** Existing construction recognizers cover selected eager mutations;
atomic claim/completion installation without interruption gap remains protocol proof.

**Skill evidence:** [F102:5–28](#f102).

### SR091 — Give shared bootstrap an owner lifetime [PROPOSED]

**When:** Multiple callers share readiness.

**Rule:** Run shared bootstrap in an owner-scoped fiber; cancellation of a waiter must not cancel
shared readiness.

**Before — pattern sketch:**

```text
First ready() caller executes shared bootstrap in its own fiber.
```

**After — pattern sketch:**

```text
Owner launches bootstrap; each ready() waits independently on its completion.
```

**Exception:** Owner disposal may cancel bootstrap when its contract requires it.

**Decision question:** Who cancels shared bootstrap when a single readiness waiter is interrupted?

**Effect prescription:** Effect.forkIn with the owner Scope and Deferred completion; deterministic
cancellation tests.

**Existing coverage:** Partial. Custom: `no-unmanaged-effect-scope`. Related catalog: P17.

**Oxc / decision-model boundary:** Scope acquisition does not establish correct shared owner versus
first caller lifetime.

**Skill evidence:** [F102:9–12](#f102).

## Concurrency, observation, and backpressure

### SR092 — Make concurrency laws explicit before choosing primitives [PROPOSED]

**When:** Introducing concurrent work or replacing coordination machinery

**Rule:** Specify bounds, ordering, acknowledgment, sibling failure, cancellation, retry and
shutdown. Compare existing identity/freshness/persistence laws before replacing custom owners.

**Before — pattern sketch:**

```text
Replacing a mailbox with Queue solely because both store items
```

**After — pattern sketch:**

```text
Choose Queue only after preserving FIFO, capacity, acknowledgment and shutdown; retain custom owner if its tested laws differ.
```

**Exception:** Not every operation needs every policy; document the applicable ones.

**Decision question:** Which law could the proposed primitive silently change?

**Effect prescription:** Queue; Semaphore; Deferred; FiberMap; custom owner when laws differ

**Existing coverage:** Partial. Custom: `no-implicit-effect-concurrency`. Related catalog: P01.

**Oxc / decision-model boundary:** Existing rule requires explicit property and intentionally
accepts unbounded; order/failure/progress laws remain semantic.

**Skill evidence:** [F091:81–93](#f091); [F095:32–35](#f095); [F095:98–103](#f095).

### SR093 — State collection execution and continuation policy [PROPOSED]

**When:** Applying effectful work across finite inputs

**Rule:** Declare collection concurrency, observable order, fail-fast/accumulation policy, and
cancellation. Run dependent acquisition/cleanup sequentially. Bound independent external work and
ensure a worker cannot wait for a gate that its occupied budget prevents releasing.

**Before — pattern sketch:**

```text
Effect.forEach(ids, write) with implicit policy; concurrent ordered writes; accumulating commands that must stop on failure
```

**After — pattern sketch:**

```text
Effect.forEach(records, writeRecord, { concurrency: 1 }); finite independent reads use an explicit finite bound.
```

**Exception:** Not every operation needs every policy. Fixed proven-bounded work can justify
unbounded syntax. Effect.reduce is sequential without a concurrency option; do not require a
nonexistent option.

**Decision question:** Must every item execute after one fails, and what order is observable?

**Effect prescription:** Effect.forEach/all with explicit appropriate concurrency;
validate/partition/result for intentional accumulation; reduce for sequential accumulation; Deferred
checkpoints for progress proofs.

**Existing coverage:** Partial. Custom: `no-implicit-effect-concurrency`. Related catalog: P01, P10.

**Oxc / decision-model boundary:** The existing implicit-concurrency rule requires a property but
permits unbounded. A finite-budget extension needs reliable policy evidence; dependency and gate
progress remain semantic.

**Source conflict:** CONSUMER_ERGONOMICS.md:271 demonstrates concurrency:"unbounded"; RECIPES.md:201
requires finite external-system concurrency. Preserve context, do not copy the demo as a default.

**Skill evidence:** [F093:114–130](#f093); [F094:198–222](#f094); [F092:163–193](#f092); [F102:82–86](#f102).

### SR094 — Use private atomic state with one mutation authority [PROPOSED]

**When:** Only current private state is required

**Rule:** Keep a protocol's dependent facts in one private state and transition them atomically
through one mutation authority. Define visibility at callbacks and reentrancy. Use effectful
serialization only when an invariant spans suspension.

**Before — pattern sketch:**

```text
A mailbox for a plain counter; exposing Ref to every reader
```

**After — pattern sketch:**

```text
Keep Ref private to service; expose read/update operations; choose SynchronizedRef for effectful serialized update.
```

**Exception:** Single-fiber variables and synchronous local builders are valid. Multiple refs are
not one transaction. Never await work that requires the same held owner. A state wrapper alone does
not establish linearization.

**Decision question:** Does the update suspend and who may mutate?

**Effect prescription:** Data.TaggedEnum for protocol variants; MutableRef for owned synchronous
transitions; Ref.modify for pure atomic updates; SynchronizedRef.modifyEffect for justified
effectful serialization.

**Existing coverage:** Partial. Custom: `no-effect-ref-read-then-write`,
`no-optional-domain-properties`, `prefer-effect-native-tagged-types`. Related catalog: P18, P19,
P09, P25.

**Oxc / decision-model boundary:** Existing Ref read-then-write checks recognize one race form.
Cross-field consistency, reentrant visibility, and deadlock freedom require transition and handoff
tests.

**Upstream refinement (UP02):** Commit ownership/removal/capacity changes before resuming reentrant
observers. Prove immediate reentry, parked-waiter withdrawal, and terminal handoff. Use
Queue/Semaphore when their contracts match; custom primitives need linearization proofs. Upstream
unsafe mutation/poll operations are runtime privileges, not application patterns.

**Upstream evidence:** [F160:104–150](#f160); [F160:153–221](#f160); [F163:189–211](#f163).

**Skill evidence:** [F098:109–118](#f098); [F060:55–89](#f060); [F079:5–5](#f079); [F079:56–85](#f079); [F103:32–63](#f103).

### SR095 — Keep state transitions and lifetimes under explicit owners [PROPOSED]

**When:** Values are mutable or own resources, subscriptions, or asynchronous lifetime.

**Rule:** Use Data to describe values; keep state and lifetime coordination in Ref, MutableRef,
Scope or an owning service.

**Before — pattern sketch:**

```text
const Resource = Data.struct({ active: true });
// Assume the value wrapper coordinates activation, cleanup, or races.
```

**After — pattern sketch:**

```text
// Immutable instruction/value: Data.TaggedEnum.
// Atomic state: Ref.modify.
// Acquired lifetime: Effect.acquireRelease within an owner Scope.
```

**Exception:** Data does not confer deep ownership or transition correctness. Do not add Ref to pure
local computation without a state-ownership need.

**Decision question:** Where is the single owner of mutation and lifetime, and which operation
preserves its invariant?

**Effect prescription:** Ref, MutableRef, Scope, owning service; Data for values only.

**Existing coverage:** Partial. Custom: `no-effect-ref-read-then-write`,
`no-unmanaged-effect-scope`. Related catalog: P09, P17, P20, P29.

**Oxc / decision-model boundary:** Atomic Ref and immediate Scope ownership patterns are covered;
choosing correct lifetime/owner requires semantic evidence.

**Skill evidence:** [F105:44–49](#f105); [F109:16–18](#f109).

### SR096 — Keep external work outside synchronization [PROPOSED]

**When:** Synchronization protects mutable owner state.

**Rule:** Hold synchronization for coherent capture and owner transitions. Release it before
arbitrary callbacks, sink delivery, or external work. Settle the captured attempt/cutoff rather than
rereading a moving boundary after unlock.

**Before — pattern sketch:**

```text
Hold a lock while awaiting a user callback or I/O.
```

**After — pattern sketch:**

```text
Claim an attempt under synchronization; run external work; settle only that attempt.
```

**Exception:** An intentionally serialized external protocol can hold a permit only with explicit
ordering and deadlock analysis. Capture itself must be coherent.

**Decision question:** Does the implementation hold synchronization only for state transitions and
settle the captured attempt outside it?

**Effect prescription:** Short Ref/SynchronizedRef/Semaphore owner transitions, followed by external
Effect work outside the permit. Deferred gates can prove the intended interleavings.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P18.

**Oxc / decision-model boundary:** A recognizer can flag external calls under approved locks but
cannot infer all effects. Reentrant callback and blocked-delivery tests establish the actual
boundary.

**Skill evidence:** [F110:20–20](#f110); [F100:45–74](#f100).

### SR097 — Choose replayed current state separately from event fan-out [PROPOSED]

**When:** Consumers observe state or events

**Rule:** Choose current-state observation separately from event fanout. Avoid a read-then-subscribe
gap. Define initial replay, successful publication, equality, subscriber start, capacity, overflow,
and close without exposing mutation unnecessarily.

**Before — pattern sketch:**

```text
get() then subscribe() race; PubSub pretending to guarantee initial current-state replay
```

**After — pattern sketch:**

```text
Keep SubscriptionRef private and return changes Stream; use PubSub for an event-only contract.
```

**Exception:** Latest-only, lossless history, dropping, and deduplicated subscriptions need
different delivery laws. SubscriptionRef changes is not automatically latest-only or a bounded
active-reader backlog; PubSub has no inherent current-state replay.

**Decision question:** Does a new subscriber need the current value or only future events?

**Effect prescription:** Private SubscriptionRef.changes for matching current-plus-future state;
PubSub for future event broadcast; expose a domain Stream when consumers do not own coordination.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P23, P29.

**Oxc / decision-model boundary:** Existing public-infrastructure rules restrict leaks. No generic
AST rule proves subscription atomicity or retention; test the real slow-subscriber and update races.

**Skill evidence:** [F098:120–132](#f098); [F092:290–310](#f092); [F095:52–58](#f095); [F078:5–5](#f078); [F078:24–45](#f078); [F078:72–93](#f078).

### SR098 — Model temporal values as an owned Stream [PROPOSED]

**When:** Values arrive over time or consumption needs backpressure

**Rule:** Return Stream for temporal data and define hot/cold, replay, capacity, overflow,
completion and subscriber cleanup. Do not disguise an unbounded process as an array.

**Before — pattern sketch:**

```text
Listener APIs returning raw Queue/SubscriptionRef without exposing a domain ownership reason
```

**After — pattern sketch:**

```text
Return watchOrders(): Stream<Order,E,R>; consumers select debounce/take/runCollect with a finite collection boundary.
```

**Exception:** A single finite answer remains Effect; raw coordination may be exposed when callers
explicitly own it.

**Decision question:** Who produces, consumes, buffers and closes this temporal process?

**Effect prescription:** Stream; bounded chunks; SubscriptionRef.changes

**Existing coverage:** Partial. Custom: `no-unmanaged-effect-scope`. Related catalog: P01, P20.

**Oxc / decision-model boundary:** Scope acquisition is partial syntax evidence; hot/cold, replay,
bounded bridge, subscribers and every-exit release require owner tests.

**Skill evidence:** [F093:132–137](#f093); [F098:236–242](#f098); [F092:290–310](#f092); [F094:625–645](#f094).

### SR099 — Choose broadcast versus competing consumption deliberately [PROPOSED]

**When:** More than one consumer observes publications.

**Rule:** Use broadcast for every subscriber to receive future messages, and a queue when consumers
compete for each message. Own subscription lifetime and slow-consumer policy.

**Before — pattern sketch:**

```text
const updatesForEveryObserver = sharedQueue
```

**After — pattern sketch:**

```text
const updatesForEveryObserver = yield* PubSub.bounded<Update>(100)
```

**Exception:** PubSub does not inherently replay current state. An unbounded broadcast is
intentional only when its retention risk is accepted or externally bounded.

**Decision question:** Should every observer receive each message, and what may a slow observer
block or lose?

**Effect prescription:** Use PubSub.subscribe in a scope for broadcast; use Queue for work sharing
and SubscriptionRef for current state plus changes.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P20.

**Oxc / decision-model boundary:** No custom/native rule chooses correct broadcast/queue replay and
subscriber semantics.

**Skill evidence:** [F054:24–69](#f054); [F054:96–101](#f054); [F055:35–45](#f055); [F078:40–45](#f078).

### SR100 — Use Queue only for an owned mailbox contract [PROPOSED]

**When:** Commands require FIFO processing

**Rule:** Use Queue plus one owned consumer, name what acknowledgment proves, bound buffering and
settle queued waiters on shutdown.

**Before — pattern sketch:**

```text
Queue plus multiple workers claimed to preserve command completion order; stopping without resolving acks
```

**After — pattern sketch:**

```text
Queue.bounded<Command>(capacity), one scoped consumer, explicit accepted/processed acknowledgment and shutdown settlement.
```

**Exception:** A Semaphore or direct sequencing is simpler when no mailbox ordering/acknowledgment
exists.

**Decision question:** Does acknowledgment mean admission, application or durable completion?

**Effect prescription:** Queue.bounded; owned fiber; Deferred for per-command acknowledgment

**Existing coverage:** Partial. Custom: `no-implicit-effect-concurrency`. Related catalog: P10, P18,
P01, P20.

**Oxc / decision-model boundary:** Explicit Effect traversal concurrency does not prove queue
capacity or acknowledgement/close settlement.

**Skill evidence:** [F098:134–138](#f098); [F095:45–50](#f095).

### SR101 — Match mailbox capacity, delivery, and terminal behavior to the contract [PROPOSED]

**When:** Producers and consumers exchange queued work.

**Rule:** Declare queue capacity, overflow, and terminal semantics. Handle rejected offers,
leftovers, and terminal wakeups. Settle every admitted acknowledgement under its owner contract.

**Before — pattern sketch:**

```text
const queue = yield* Queue.unbounded<Job>()
```

**After — pattern sketch:**

```text
const queue = yield* Queue.bounded<Job>(128)
```

**Exception:** Shutdown and drain differ. Dropping/sliding is correct only for its declared delivery
law. Queue.bounded limits buffered entries, not blocked producer fibers, their payloads, bulk
offerAll inputs, or acknowledgement tables. Bound outstanding admission independently, and ensure
every producer uses that path.

**Decision question:** Must excess work backpressure, reject, replace older items, or persist; what
happens to waiting producers and consumers on shutdown?

**Effect prescription:** Queue.bounded/dropping/sliding; handle offer/offerAll results; select
end/fail/shutdown for the required drain or retirement law.

**Existing coverage:** Partial. Custom: `no-implicit-effect-concurrency`. Related catalog: P01, P10,
P21, P20.

**Oxc / decision-model boundary:** Constructor recognizers cannot prove global admission bounds or
terminal settlement. Test all producer paths, cancellation while parked, pending bulk payloads, and
shutdown.

**Upstream refinement (UO05):** Capacity, overflow, and close are independent contracts. end/fail
and immediate shutdown can have different drain guarantees; the mailbox owner must settle retired
acknowledgements. Resident queue bounds exclude parked producers and their retained payloads. Newer
cancellation/reentrancy fixes are not assumed present in rc.112.

**Upstream evidence:** [F141:438–445](#f141); [F160:82–102](#f160); [F160:627–655](#f160); [F121:1–9](#f121).

**Skill evidence:** [F055:43–93](#f055); [F055:127–133](#f055); [F055:147–207](#f055).

### SR102 — Choose one-shot and reusable gates by their completion laws [PROPOSED]

**When:** Coordinating startup, completion or repeated admission

**Rule:** Use one-shot completion for one result and a reusable gate for repeated admission.
Complete readiness at the actual installation checkpoint; a fork, yield, or sleep is not evidence of
readiness. Define duplicate completion and waiter cancellation.

**Before — pattern sketch:**

```text
Storing raw Promise resolvers; replacing a reusable gate with one already-completed Deferred
```

**After — pattern sketch:**

```text
Use Deferred for ready-once; use Latch when close must suspend future waiters again.
```

**Exception:** A nonblocking poll or no handshake is valid when waiting/readiness is unnecessary.
Custom gates can remain when primitive laws differ. Latch.release wakes present waiters without
opening future admission.

**Decision question:** Should future waiters pass after this signal?

**Effect prescription:** Deferred for ready-once/result sharing; Latch for reopenable gates.
Deferred.complete evaluates/memoizes; completeWith stores an Effect that can rerun per waiter.
Producer lifetime remains a separate owner obligation.

**Existing coverage:** Partial. Custom: `no-promise-microtask-barrier`. Related catalog: P10, P17,
P27.

**Oxc / decision-model boundary:** Existing Promise barrier rules cover one test syntax. Gate
semantics, producer count, duplicate completion, and shutdown require explicit checkpoints and
cancellation proofs.

**Upstream refinement (UO03):** Deferred.complete evaluates and retains one accepted outcome.
completeWith can instead store an Effect that runs per waiter; it is valid for already evaluated
Exit data or an intentionally repeatable recipe. Test producer count and waiter cancellation.
Completion sharing does not supply the producer's owner or distributed exactly-once delivery.

**Upstream evidence:** [F155:18–51](#f155); [F155:102–119](#f155); [F118:228–260](#f118); [F118:342–376](#f118).

**Skill evidence:** [F098:140–153](#f098); [F095:39–43](#f095); [F015:36–80](#f015); [F015:103–145](#f015); [F038:28–65](#f038); [F091:81–84](#f091); [F098:174–184](#f098); [F093:221–227](#f093).

### SR103 — Separate bounded admission from resource pooling [PROPOSED]

**When:** Work needs capacity or interchangeable resource leases

**Rule:** Use permits to limit concurrency and scoped leases to borrow acquired interchangeable
resources. Define shared budget scope, fairness, cancellation, invalidation, and shutdown. Bracket
release across every exit; do not substitute queue, pool, and reference-sharing laws.

**Before — pattern sketch:**

```text
Building a Queue worker solely for a concurrency permit; treating permit count as resource ownership
```

**After — pattern sketch:**

```text
Semaphore for limiting calls; Pool for database connection leases with invalidation and scoped return.
```

**Exception:** A mailbox is appropriate when buffering/order/acks are required. Cross-call permit
transfer needs an explicit ownership proof. Immediate rejection cannot be implemented by a racy size
check.

**Decision question:** Does a permit correspond to a real borrowed resource?

**Effect prescription:** Semaphore.withPermit/withPermits or withPermitsIfAvailable; bounded
Effect.forEach; Pool for scoped resource leases and invalidate; PartitionedSemaphore only under its
actual total-budget semantics.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P01.

**Oxc / decision-model boundary:** Configured approved permit/lease helpers can prevent manual
release gaps. Fairness, total budgets, cancellation, and resource return remain behavioral laws.

**Source conflict:** PartitionedSemaphore.md:5 describes independent permit budgets; :31-33 says
shared total. Its withPermitsIfAvailable example :60 omits the key. Verify installed source before
prescribing exact keyed syntax.

**Skill evidence:** [F098:155–160](#f098); [F098:244–253](#f098); [F073:5–5](#f073); [F073:38–75](#f073); [F048:23–57](#f048); [F048:79–92](#f048).

### SR104 — Bound retained work and provide progress [PROPOSED]

**When:** Input can grow queues, subscribers, retries, fanout, or worklists.

**Rule:** Bound each resource independently: active execution, queued items, parked producers,
retained results, and subscriber backlog. Choose streaming, backpressure, coalescing, dropping,
eviction, or rejection according to delivery and progress requirements.

**Before — pattern sketch:**

```text
Promise.all over arbitrary input; append-only pending work; yield-only retry loops.
```

**After — pattern sketch:**

```text
A finite-concurrency traversal and a bounded queue with explicit admission and shutdown behavior.
```

**Exception:** A proven finite input can justify collection. Do not invent arbitrary public limits
or silently drop required work. Queue capacity bounds resident items only. Bound outstanding
producer fibers, retained payloads (including offerAll), and acknowledgements separately; finite
concurrency helps only when every producer shares that bound.

**Decision question:** Does the implementation define bounded or coalesced work, overload behavior,
and progress fairness?

**Effect prescription:** Finite Effect.forEach, Queue.bounded, Semaphore, incremental
Stream.runForEach/runFold/runCount, and explicit buffer strategy according to the constrained
resource.

**Existing coverage:** Partial. Custom: `no-implicit-effect-concurrency`. Related catalog: P01, P10,
P21, P20, P20.

**Oxc / decision-model boundary:** Existing concurrency syntax checks do not establish total bounds.
Configured policies can require budgets; load/retention and slow-consumer tests must verify each
independent resource.

**Source conflict:** api-design:60 discourages fixed input limits without contract need; resource
bounds need not be arbitrary public input limits.

**Skill evidence:** [F110:22–22](#f110); [F099:60–60](#f099); [F111:48–50](#f111); [F077:67–89](#f077); [F077:129–165](#f077); [F077:255–262](#f077); [F006:46–64](#f006); [F006:127–135](#f006); [F074:40–79](#f074).

### SR105 — Specify active-reader retention independently of replay [PROPOSED]

**When:** An API delivers snapshots or records to subscribers.

**Rule:** State delivery law, unread backlog retention, and release event separately from replay
seed capacity.

**Before — pattern sketch:**

```text
Bounded ingress or replay slot claimed to bound active slow-reader retention.
```

**After — pattern sketch:**

```text
Choose permitted coalescing/dropping/backpressure/lossless retention; prove real slow-reader behavior and shutdown.
```

**Exception:** An arbitrary finite capacity is not a fix when it violates required lossless
delivery. Unbounded lossless lag must be explicit.

**Decision question:** What does a paused reader retain, and can terminal shutdown finish while it
stays paused?

**Effect prescription:** SubscriptionRef.get is latest read; changes stream retention must be
verified for version. Queue.dropping(1) only if dropping matches the contract.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P20.

**Oxc / decision-model boundary:** No existing custom/native recognizer establishes this complete
semantic obligation: State delivery law, unread backlog retention, and release event separately from
replay seed capacity.

**Skill evidence:** [F100:33–43](#f100); [F100:128–158](#f100).

### SR106 — Coordinate dependencies through an owned wave [PROPOSED]

**When:** Callbacks propagate context or downstream publication.

**Rule:** Callbacks notify an owner; its fiber captures inputs, offers independent work, and settles
tickets without self-dependent waits.

**Before — pattern sketch:**

```text
Recursive downstream callbacks; ignored offer result; wait from the lane needed by the awaited wave; replace ticket inputs with current snapshots.
```

**After — pattern sketch:**

```text
Coordinator owns captured attempt inputs and settles publication/no-op/rejection; full, stale, suspended, and terminal branches settle under their contract.
```

**Exception:** Healthy branches must keep progressing; do not convert required FIFO/causal choices
into a universal graph-wide commit.

**Decision question:** Can the coordinator wait on work only its own blocked lane can perform?

**Effect prescription:** Owned fiber, Queue admission, Deferred tickets, explicit concurrency and
settlement protocol.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Specific owner/wave/debt/fence/attachment/lock invariants are
decision-model and deterministic interleaving obligations; no generic AST ownership proof.

**Skill evidence:** [F100:5–9](#f100).

### SR107 — Preserve coherence debt and captured-generation drain [PROPOSED]

**When:** Context publication carries ancestor cuts and outstanding edge requirements.

**Rule:** Publication installs compatible ancestor cuts before acknowledgement; coordinator retains
outstanding per-edge debt and drain waits for its captured generation.

**Before — pattern sketch:**

```text
Unrelated event clears debt; drain waits for all later roots forever; completed history retained as debt.
```

**After — pattern sketch:**

```text
Merge outstanding cut requirements only; settle debt at publication/no-op/rejection; admission and resume cross the same coherence gate.
```

**Exception:** No-op lineage reconciliation may require neither revision nor record; confirm current
Workflow laws.

**Decision question:** Can unrelated work erase unresolved causal obligations or extend a captured
drain?

**Effect prescription:** Explicit coordinator tagged states and generation/ticket values;
deterministic owner tests.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Specific owner/wave/debt/fence/attachment/lock invariants are
decision-model and deterministic interleaving obligations; no generic AST ownership proof.

**Skill evidence:** [F100:7–9](#f100).

### SR108 — Compare admission and provider fences independently [PROPOSED]

**When:** Context tickets target consumers and carry provider observations.

**Rule:** Compare target with current consumer fence, then each provider fence with that provider’s
current fence.

**Before — pattern sketch:**

```text
Compare every fact using one ordinary fact fence or invent consumer fields for projection facts.
```

**After — pattern sketch:**

```text
Check input.fence against current consumer; separately check provider.fence against currentProviderFence(provider.key).
```

**Exception:** Reject/no-op mismatch exactly as contract declares.

**Decision question:** Does any stale provider or unrelated projection cross into a current wave?

**Effect prescription:** Typed fence structures and Result ticket admission; deterministic
mismatched-fence tests.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Specific owner/wave/debt/fence/attachment/lock invariants are
decision-model and deterministic interleaving obligations; no generic AST ownership proof.

**Skill evidence:** [F100:173–197](#f100).

### SR109 — Keep unsafe RPC execution options behind policy boundaries [PROPOSED]

**When:** RPC handlers use custom transports, concurrency bypass, or uninterruptible execution.

**Rule:** Retain schema, transport, concurrency, and cancellation contracts when bypassing ordinary
execution.

**Before — pattern sketch:**

```text
Wrap every RPC handler in Rpc.fork or Rpc.uninterruptible for throughput.
```

**After — pattern sketch:**

```text
Use the normal RpcServer concurrency gate; isolate a justified critical section or bypass behind a documented owner and dedicated interruption tests.
```

**Exception:** A protocol-specific adapter may need these capabilities. Serialization bypass is
valid for a producer that already owns decoding.

**Decision question:** Which invariant requires bypassing concurrency or cancellation, and what
bounds the resulting work?

**Effect prescription:** RpcServer concurrency options; Rpc.fork/uninterruptible only with explicit
policy; RpcClient/Server protocol Layers.

**Existing coverage:** Partial. Custom: `no-unsafe-fiber-methods`. Related catalog: P01, P20.

**Oxc / decision-model boundary:** Specific Fiber unsafe calls covered, not RPC execution
bypasses/serialization/concurrency/cancellation contract.

**Skill evidence:** [F065:103–117](#f065); [F067:39–55](#f067); [F066:50–99](#f066); [F067:113–121](#f067).

## Streaming, batching, caching, and durability

### SR110 — Separate Stream production, consumption and lower-level protocols [PROPOSED]

**When:** Choosing a temporal pipeline abstraction

**Rule:** Use Stream for production/composition and Sink for consuming fold/termination policy.
Reach for Channel only when a required low-level pull, push, or bidirectional protocol cannot be
expressed through those owners. Bound exhaustive consumption and release on early termination.

**Before — pattern sketch:**

```text
Implementing Channel for an ordinary map/filter pipeline; collecting an unbounded Stream
```

**After — pattern sketch:**

```text
Compose Stream operators with a bounded consumer Sink; introduce Channel only for tested protocol ownership.
```

**Exception:** Custom protocols can justify Channel. A small finite collection can remain an array
or ordinary Effect; no abstraction upgrade is required for appearance.

**Decision question:** Who owns demand, termination, leftovers and resource close?

**Effect prescription:** Stream operators and runForEach; Sink for consumer behavior; Channel for
explicit protocol control.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P01, P14.

**Oxc / decision-model boundary:** Abstraction choice is a decision-model rule. A configured Channel
boundary can request justification but cannot prove the higher-level API is sufficient.

**Skill evidence:** [F098:257–270](#f098); [F094:625–645](#f094); [F006:1–3](#f006); [F077:137–158](#f077); [F074:113–128](#f074).

### SR111 — Bound lazy sequences before exhaustive consumption [PROPOSED]

**When:** An iterable can be infinite or caller-sized.

**Rule:** Place an explicit work bound before materialization or full reduction of a potentially
unbounded source.

**Before — pattern sketch:**

```text
globalThis.Array.from(Iterable.range(0));
```

**After — pattern sketch:**

```text
globalThis.Array.from(Iterable.take(Iterable.range(0), 10));
```

**Exception:** Naturally finite validated inputs do not require a redundant take. A take bounds
emitted values, not necessarily work inside an upstream filter.

**Decision question:** What proves this consumer terminates within the intended work budget?

**Effect prescription:** Iterable.take before materialization; use lazy Iterable operations until
materialization is needed.

**Existing coverage:** None. Custom: `no-array-from-then-map`, `no-array-filter-map`. Related
catalog: P01.

**Oxc / decision-model boundary:** Pass/materialization style rules do not bound input or upstream
filter work. An obvious infinite-source materialization recognizer is separate purpose;
termination/budget proof remains.

**Skill evidence:** [F036:36–42](#f036); [F036:50–102](#f036).

### SR112 — Batch requests only under a matching completion contract [PROPOSED]

**When:** Several keyed requests can coalesce or a real backend batch exists

**Rule:** Treat batching as total per-entry completion. Define request identity, grouping/isolation,
result correlation, batch limits/delay, caching, interruption, and missing rows. Settle every
accepted entry once, preserving per-entry and batch failure distinctions.

**Before — pattern sketch:**

```text
Batch returns positional results without missing-key handling or leaves failed entries unresolved
```

**After — pattern sketch:**

```text
Define Request.tagged, RequestResolver.make and complete each request entry from keyed backend results; configure batchN only when required.
```

**Exception:** Direct execution is simpler when coalescing is unnecessary. Missing rows can be
Option.none if specified. Positional correlation is valid only under a total positional backend
contract.

**Decision question:** Can every entry be correlated and completed after duplicates, missing results
or backend failure?

**Effect prescription:** Request/Effect.request and owned RequestResolver; complete each entry under
the installed protocol. Use batchN/setDelay only for actual backend/time requirements.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P18, P18.

**Oxc / decision-model boundary:** A configured resolver policy can require approved owners.
Completeness, identity alignment, cancellation, and authorization isolation need partial-response
and mixed-context tests.

**Upstream refinement (UI04):** The inspected v4 resolver protocol includes entry completion with an
Exit. Prefer validated identity correlation; positional matching is safe only for a total positional
backend contract. Complete missing entries too. Backend batch size, caller concurrency, and cache
capacity are separate budgets; verify exact completion APIs in the consumer.

**Upstream evidence:** [F130:39–65](#f130); [F142:210–236](#f142); [F142:790–834](#f142); [F161:61–112](#f161).

**Skill evidence:** [F091:85–87](#f091); [F098:162–170](#f098); [F097:200–241](#f097); [F092:282–288](#f092); [F061:64–92](#f061); [F062:37–47](#f062); [F062:85–103](#f062); [F086:150–165](#f086).

### SR113 — Choose batching by overlap, keys, and backend limits [PROPOSED]

**When:** Many callers issue related backend lookups.

**Rule:** Use a shared resolver, correct grouping keys, overlapping execution, and a bounded batch
size when batching is intended.

**Before — pattern sketch:**

```text
Sequentially await each lookup, recreate its resolver, then expect one combined batch.
```

**After — pattern sketch:**

```text
Submit overlapping Effect.request calls through one owned resolver configured with grouped and batchN policies.
```

**Exception:** Sequential dependent lookups cannot be batched without changing semantics. Batch size
is separate from total concurrent backend calls.

**Decision question:** Which callers can overlap safely, and which tenant or authorization
boundaries may share a batch?

**Effect prescription:** RequestResolver.grouped/makeGrouped/setDelay/batchN; Effect.all with
explicit finite concurrency.

**Existing coverage:** Partial. Custom: `no-implicit-effect-concurrency`. Related catalog: P01, P15.

**Oxc / decision-model boundary:** Effect concurrency property does not establish backend batch
grouping, overlap or global limits.

**Upstream refinement (UI03):** Resolver execution can inherit entries[0].context. Group by every
tenant/authorization value affecting results, or explicitly interpret each entry.context. Cache
identity must independently contain the same result-affecting isolation. RequestResolver.makeGrouped
is available in rc.112. Do not put raw secrets in keys unnecessarily.

**Upstream evidence:** [F142:267–283](#f142); [F161:36–58](#f161); [F161:61–112](#f161).

**Skill evidence:** [F086:58–102](#f086); [F062:105–139](#f062).

### SR114 — Define cache identity and failure policy [PROPOSED]

**When:** Results are reused in memory or persistent storage.

**Rule:** Define equality/key scope, capacity, expiry, failure retention, and invalidation before
caching.

**Before — pattern sketch:**

```text
Cache authenticated lookups by record id alone, with no failure or invalidation contract.
```

**After — pattern sketch:**

```text
Include every result-affecting identity in the Request key; configure capacity; decide whether cached failures and TTL satisfy the lookup contract.
```

**Exception:** Immutable public data can have a simpler key. A bounded in-memory tier does not
establish a bounded persistent store.

**Decision question:** Can equal keys legitimately require different results or different
authorization?

**Effect prescription:** RequestResolver.withCache/asCache; PersistedCache timeToLive and
invalidate.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P08, P21, P20.

**Oxc / decision-model boundary:** No current rule establishes cache key scope/equality/error
retention or persistent-store bounds.

**Skill evidence:** [F086:133–165](#f086); [F062:149–158](#f062); [F050:19–46](#f050).

### SR115 — Apply rate-limit decisions instead of merely calculating them [PROPOSED]

**When:** A remote quota or admission policy limits operations over time.

**Rule:** Choose fail or delay behavior explicitly and actually apply returned delay before work.

**Before — pattern sketch:**

```text
yield* limiter.consume({ key, limit, window, onExceeded: "delay" }); return yield* work
```

**After — pattern sketch:**

```text
const withLimiter = yield* RateLimiter.makeWithRateLimiter; return yield* withLimiter(policy)(work)
```

**Exception:** Direct consume is valid when its result is propagated to another owner that enforces
delay. Rate limits do not replace concurrency or queue capacity limits.

**Decision question:** Who enforces the returned delay, and is quota state shared across replicas?

**Effect prescription:** RateLimiter.makeWithRateLimiter/makeSleep; HttpClient.withRateLimiter;
appropriate backing store.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P11.

**Oxc / decision-model boundary:** Discarding rate-limit consume result can be recognized when
returned type/API known; actual application of delay remains flow/protocol proof.

**Skill evidence:** [F056:25–67](#f056); [F056:87–95](#f056); [F033:134–145](#f033).

### SR116 — Do not confuse in-memory retention with durability [PROPOSED]

**When:** Data or work must survive process or machine boundaries

**Rule:** Use an explicit backend when state/work must survive restart or coordinate replicas.
Specify atomic writes, schema/versioning, retries, duplicate delivery, crash recovery, poison items,
and abandoned-work cleanup. In-memory retention is not durability.

**Before — pattern sketch:**

```text
Calling Ref/Queue/Cache durable because it survives an operation
```

**After — pattern sketch:**

```text
Use KeyValueStore/PersistedCache/PersistedQueue with a backend Layer and restart/duplicate-delivery proofs.
```

**Exception:** Memory implementations are correct for tests or explicitly volatile single-process
contracts. Backend names alone do not establish operational guarantees.

**Decision question:** What remains true after a process crash and replay?

**Effect prescription:** KeyValueStore, PersistedCache, or PersistedQueue with the matching durable
backend Layer and installed-version paths.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P20, P25.

**Oxc / decision-model boundary:** Configured production composition can forbid memory substitutes
for declared durable owners. Restart, replica, and fault-injection tests establish the backend
guarantee.

**Skill evidence:** [F098:272–281](#f098); [F092:312–322](#f092); [F095:105–113](#f095); [F051:23–84](#f051); [F037:23–49](#f037); [F037:61–74](#f037); [F056:87–95](#f056).

### SR117 — Model persistence processing and retry semantics [PROPOSED]

**When:** A persistent queue processes external effects.

**Rule:** Specify duplicate IDs, attempt limits, interruption, failure, and completion semantics; do
not infer exactly-once effects from queue persistence.

**Before — pattern sketch:**

```text
Retry a charge after any worker failure without a remote idempotency key.
```

**After — pattern sketch:**

```text
Process an item with a stable remote idempotency identity; distinguish processing failure from interruption and record the selected attempt policy.
```

**Exception:** Pure or inherently idempotent work may need no separate remote journal.
Store-specific interruption behavior must be checked against the installed version.

**Decision question:** What happens if the external effect completes but queue completion is lost?

**Effect prescription:** PersistedQueue.offer custom IDs and scoped take with maxAttempts;
adapter-owned idempotency remains necessary.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P18, P19, P25.

**Oxc / decision-model boundary:** Persistent queue does not prove exactly-once effects or
attempt/interruption semantics.

**Source conflict:** The source only states interruption attempt behavior for the memory
implementation; do not generalize it to SQL/Redis.

**Skill evidence:** [F051:38–58](#f051); [F051:60–84](#f051).

### SR118 — Keep transaction ownership and external side effects distinct [PROPOSED]

**When:** Multiple database writes or remote side effects require consistency

**Rule:** Place related database writes under the adapter's transaction owner, sharing its
connection through nested calls. Treat remote mutations separately: prefetch, explicit ambiguity,
idempotent convergence, or transactional outbox. Sequence alone is not atomicity.

**Before — pattern sketch:**

```text
Effect.gen sequences writes but independently commits; remote mutation is assumed atomic with database commit
```

**After — pattern sketch:**

```text
Use adapter transaction combinator; record an outbox entry in the same commit when remote convergence is required.
```

**Exception:** Independent commits can be intentional. SQL cannot roll back a remote effect;
compensation can fail. Choose the approved consistency contract rather than inventing exactly-once
guarantees.

**Decision question:** Which system can commit atomically, and where can a crash duplicate work?

**Effect prescription:** SqlClient.withTransaction or the adapter's equivalent transaction
capability. Preserve commit/rollback/release outcomes; use a durable outbox when required remote
delivery must survive crashes.

**Existing coverage:** None. Custom: `no-effect-ref-read-then-write`. Related catalog: P19, P25.

**Oxc / decision-model boundary:** Configured direct-write boundaries can require a transaction
owner. Participation, unknown commit outcomes, and external consistency need database/integration
proofs.

**Upstream refinement (UI06):** Required remote delivery needs an outbox intent written in the
database transaction, then idempotent delivery by an owned worker. Best-effort notifications may run
after successful commit. afterCommit was observed only in the investigated upstream commit. It is
absent in both inspected rc.112 and installed published 4.0.5, so it is not a current replacement
prescription. It is not durable delivery.

**Upstream evidence:** [F150:72–94](#f150); [F150:103–140](#f150); [F168:437–490](#f168); [F168:294–310](#f168).

**Skill evidence:** [F098:297–309](#f098); [F075:19–29](#f075); [F075:57–66](#f075).

### SR119 — Do not confuse compensation with atomic rollback [PROPOSED]

**When:** A workflow performs several external mutations that cannot share a transaction.

**Rule:** For external mutations without one transaction, register compensation after each
successful reversible step. Run compensation only while rollback is armed, such as a
failed/interrupted outer Exit. Preserve compensation failures and report remaining partial state.

**Before — pattern sketch:**

```text
Call cleanup only in the success path, or claim scoped cleanup makes distributed mutations atomic.
```

**After — pattern sketch:**

```text
Use an owner-scoped rollback ledger. At successful commit, disarm it. At failed/interrupted close, run armed compensations in the required order and retain each Exit. A finalizer must not undo successful committed work merely because its Scope closes.
```

**Exception:** A real database transaction is preferable when all changes share one database. Scope
finalizers run on successful close too; gate compensations by the outer Exit or explicit
commit/disarm state. Irreversible effects require reconciliation, not invented rollback guarantees.

**Decision question:** Which steps are reversible, and what remains if compensation fails?

**Effect prescription:** Effect.acquireRelease with Exit-aware finalization, or an explicit scoped
compensation owner; a durable reconciliation/outbox protocol when required. Compensation is not
atomic rollback.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P18, P19.

**Oxc / decision-model boundary:** A generic acquireRelease rule cannot prove rollback policy. Test
successful commit without compensation, failed/interrupted compensation, compensation failure, and
residual external state.

**Source conflict:** Source calls this transaction-like rollback; it is compensation, not atomicity
or a guarantee that compensating external calls succeed.

**Skill evidence:** [F088:53–76](#f088).

### SR120 — Give migrations ordered, tracked execution [PROPOSED]

**When:** A deployed database schema changes.

**Rule:** Use a migration owner with stable ordered IDs, pending-state tracking, and explicit
lock/validation failures.

**Before — pattern sketch:**

```text
Run CREATE/ALTER statements opportunistically during unrelated request handling.
```

**After — pattern sketch:**

```text
Load versioned migrations through Migrator.make with a supported loader; handle MigrationError and SqlError at startup/deployment.
```

**Exception:** Ephemeral test databases may be built directly. A migration runner does not establish
multi-instance rollout safety without its lock policy.

**Decision question:** Who orders, records, and serializes schema changes across deploys?

**Effect prescription:** Migrator.make/fromRecord/fromGlob/fromFileSystem.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No existing custom/native recognizer establishes this complete
semantic obligation: Use a migration owner with stable ordered IDs, pending-state tracking, and
explicit lock/validation failures.

**Skill evidence:** [F044:19–82](#f044).

### SR121 — Decode database rows and model cardinality deliberately [PROPOSED]

**When:** Database results enter the domain.

**Rule:** Decode rows and inputs with schemas; select absence, exactly-one expectation, and nonempty
expectation explicitly.

**Before — pattern sketch:**

```text
const user = rows[0] as User
```

**After — pattern sketch:**

```text
Use SqlSchema.findOneOption for optional lookup; use findOne or findNonEmpty only when absence is a documented typed failure.
```

**Exception:** A driver codec may already establish the full domain contract; avoid redundant
re-decoding without a boundary reason.

**Decision question:** What distinguishes no rows, invalid rows, and a database failure?

**Effect prescription:** SqlSchema.findOneOption/findOne/findAll/findNonEmpty/void.

**Existing coverage:** Partial. Custom: `no-shallow-json-domain-cast`. Native candidates:
`typescript/no-unsafe-assignment`, `typescript/no-unsafe-return`. Related catalog: P06, P22.

**Oxc / decision-model boundary:** Only some unchecked value flows covered; driver codec may already
own domain evidence.

**Upstream refinement (UI08):** SqlSchema.findOne selects a first row; it is not an exactly-one or
uniqueness proof. Choose findOneOption/findOne/findAll/findNonEmpty for the contract, decode rows,
and enforce uniqueness through SQL constraints or explicit validation. Generic driver result
annotations alone do not establish domain validity.

**Upstream evidence:** [F151:25–52](#f151); [F151:110–144](#f151); [F169:90–165](#f169); [F132:108–154](#f132).

**Skill evidence:** [F076:20–82](#f076).

## Host and network contracts

### SR122 — Share a schema-backed network contract [PROPOSED]

**When:** Client and server implement the same HTTP or RPC boundary.

**Rule:** Declare request, success, expected failures, and middleware once; derive handlers and
clients from that contract.

**Before — pattern sketch:**

```text
Maintain separate request interfaces, fetch wrappers, server parsing, and response casts.
```

**After — pattern sketch:**

```text
Declare HttpApiEndpoint or Rpc schemas; derive HttpApiBuilder handlers and HttpApiClient or RpcClient methods from the same value.
```

**Exception:** Use a low-level router or custom transport for an explicit protocol requirement;
decoding and encoding remain owned.

**Decision question:** Which artifact prevents request, response, and error contracts drifting
between peers?

**Effect prescription:** HttpApiEndpoint/HttpApiBuilder/HttpApiClient; Rpc/RpcClient/RpcServer.

**Existing coverage:** Partial. Custom: `no-shallow-json-domain-cast`. Related catalog: P06, P22.

**Oxc / decision-model boundary:** JSON.parse flow rule does not require shared schema-backed
request/client contract.

**Upstream refinement (UI07):** Model field variants can declare create/update/serialization
authority once. Model.FieldOnly and FieldExcept restrict which schemas include fields; SqlModel can
consume those models. This does not prove authorization, uniqueness, or excess-property rejection.
rc.112 imports use unstable/schema and unstable/sql; newer source promotes those modules.

**Upstream evidence:** [F132:18–46](#f132); [F135:39–60](#f135); [F149:146–167](#f149).

**Skill evidence:** [F029:25–27](#f029); [F032:37–63](#f032); [F030:25–40](#f030); [F031:1–5](#f031); [F065:27–40](#f065); [F066:24–37](#f066); [F067:39–46](#f067).

### SR123 — Keep raw handler bypasses explicit [PROPOSED]

**When:** An endpoint disables automatic decoding or a transport accepts predecoded messages.

**Rule:** Require the custom boundary to establish the validation otherwise provided by the normal
adapter.

**Before — pattern sketch:**

```text
handlers.handleRaw(name, ({ request }) => trustBody(request))
```

**After — pattern sketch:**

```text
Use handlers.handle for ordinary decoded endpoints; reserve handleRaw for a custom parser with an explicit schema and error contract.
```

**Exception:** Already-decoded in-process/test channels may use makeNoSerialization when their
producer owns validation.

**Decision question:** Who proves raw or decoded messages satisfy the shared schema?

**Effect prescription:** HttpApiBuilder.handle; HttpRouter.schemaJson/schemaParams; Rpc
makeNoSerialization only behind an established decoding boundary.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P06, P22.

**Oxc / decision-model boundary:** Raw/noSerialization APIs can be configured restricted
imports/properties; established producer decoding remains semantic.

**Skill evidence:** [F030:64–90](#f030); [F034:88–116](#f034); [F066:77–85](#f066); [F067:113–121](#f067).

### SR124 — Make HTTP status and body policies explicit [PROPOSED]

**When:** An HTTP response becomes a domain success.

**Rule:** Apply the contract-specific status acceptance rule before interpreting the body; preserve
transport, status, and decode failures.

**Before — pattern sketch:**

```text
Treat every fulfilled client request as a successful domain result.
```

**After — pattern sketch:**

```text
Configure HttpClient.filterStatusOk for a 2xx-only contract, then decode the accepted body with the contract schema.
```

**Exception:** Some APIs deliberately model 404 or other non-2xx responses as domain alternatives;
encode that mapping instead of requiring 2xx universally.

**Decision question:** Which statuses are success, domain absence, retryable failure, and permanent
failure?

**Effect prescription:** HttpClient.filterStatusOk/filterStatus; schema-aware HttpApiClient.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No current rule proves response status acceptance before body
interpretation; non-2xx domain alternatives may be intentional.

**Upstream refinement (UI01):** HttpClient.filterStatusOk or explicit status dispatch and
HttpClientResponse.schemaBodyJson establish different facts. Non-2xx domain alternatives need their
own decoder. Both features exist in rc.112 under unstable/http; newer module paths must be selected
for the consuming version.

**Upstream evidence:** [F133:26–45](#f133); [F133:58–65](#f133); [F147:268–287](#f147); [F148:80–96](#f148); [F165:154–174](#f165).

**Skill evidence:** [F033:99–107](#f033); [F033:73–84](#f033); [F031:1–5](#f031).

### SR125 — Scope transport ownership and policy state [PROPOSED]

**When:** An application owns HTTP requests, a server, cookie state, or transport adapters.

**Rule:** Tie cancellation and disposal to the appropriate owner; compose transport policy once at
its boundary.

**Before — pattern sketch:**

```text
Build a fresh handler/runtime on every request and ignore its disposal function.
```

**After — pattern sketch:**

```text
Build one owned handler; route requests through it; invoke its disposal at host teardown. Use HttpClient.withScope when outstanding requests must abort with that scope.
```

**Exception:** A serverless host can supply a documented longer-lived owner. Request cookie state
must not be shared across unrelated principals.

**Decision question:** Which owner closes outstanding transport work and state?

**Effect prescription:** HttpRouter.toWebHandler disposal; HttpServer scoped serving;
HttpClient.withScope/mapRequest/withCookiesRef.

**Existing coverage:** Partial. Custom: `no-unmanaged-effect-scope`. Related catalog: P17.

**Oxc / decision-model boundary:** Correct transport/cookie lifetime not established by syntactic
Scope ownership.

**Upstream refinement (UI10):** Forward supported request cancellation into the host runtime and
await its one disposal path. Separate runtimes can represent independent owners. Share MemoMaps only
with deliberate resource ownership; newer reentrant-disposal tests do not certify the baseline
version.

**Upstream evidence:** [F129:71–91](#f129); [F129:122–129](#f129); [F140:110–122](#f140); [F140:220–247](#f140); [F159:149–228](#f159).

**Skill evidence:** [F034:169–176](#f034); [F035:49–71](#f035); [F033:86–97](#f033); [F033:158–178](#f033).

### SR126 — Preserve middleware coverage and security policy [PROPOSED]

**When:** Routes require authorization, credentials, or CORS.

**Rule:** Ensure middleware covers every intended endpoint; preserve secure credential handling and
explicit origin policy.

**Before — pattern sketch:**

```text
const protectedApi = emptyApi.middleware(auth).add(privateGroup)
```

**After — pattern sketch:**

```text
Add private groups before applying HttpApi.middleware, or apply middleware to each private endpoint.
```

**Exception:** Public endpoints intentionally excluded from authorization remain explicit. CORS is
not authorization; credential decoding does not validate identity by itself.

**Decision question:** Do routes added later inherit the security policy, and who authenticates
decoded credentials?

**Effect prescription:** HttpApi.middleware, HttpApiEndpoint.middleware;
HttpApiBuilder.securityDecode/securitySetCookie; HttpRouter.cors.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Middleware endpoint coverage, authentication/authorization and
CORS policy require framework integration/security tests.

**Skill evidence:** [F029:74–83](#f029); [F032:83–92](#f032); [F030:102–122](#f030); [F034:134–143](#f034).

### SR127 — Keep dependency direction inward and foreign mapping explicit [PROPOSED]

**When:** Modules span domain, ports, implementations, and hosts.

**Rule:** Core imports its own contracts, not host frameworks, generated output, CLI, or the public
barrel; adapters map foreign shapes.

**Before — pattern sketch:**

```text
Core imports public facade or host SDK to perform projection.
```

**After — pattern sketch:**

```text
Core owns narrow port; host supplies live Layer and explicit wire/domain adapter; projection stays pure.
```

**Exception:** Use a port for actual replacement/test/runtime needs, not ceremonial abstraction.

**Decision question:** Does domain depend on a replaceable environment or accidentally own host
execution?

**Effect prescription:** Context.Service/Layer for real seams; pure projections from admitted state;
host runtime composition.

**Existing coverage:** Partial. Custom: `no-inward-module-dependency`,
`no-package-dist-or-self-import-in-src`, `no-public-entrypoint-export-drift`. Native candidates:
`no-restricted-imports`. Related catalog: P15.

**Oxc / decision-model boundary:** Existing configured import rules directly cover supported
relative/package roots; tsconfig path aliases are explicitly not resolved and foreign-shape purity
is semantic.

**Skill evidence:** [F115:26–50](#f115).

### SR128 — Hide coordination unless consumers own its policy [PROPOSED]

**When:** Public APIs internally use caching, leasing, queues or runtime objects

**Rule:** Expose domain commands, values, Streams, and bracketed callbacks. Keep queues, scopes,
caches, runtime owners, and cold consumer Effects private when exposing them would let consumers
bypass mutation, scheduling, invalidation, or lifetime policy.

**Before — pattern sketch:**

```text
Exporting the internal Queue because callers need events; forcing callers to operate a cache for ordinary lookups
```

**After — pattern sketch:**

```text
Expose users.find(id), watchOrders(): Stream, withConnection(use); retain internal coordination ownership.
```

**Exception:** Infrastructure primitives may be the real adapter/domain capability. Internal owner
exports and explicitly consumer-owned coordination are valid. A mailbox owner must start its single
supervised consumer when that is the contract.

**Decision question:** What caller obligation disappeared, and which remaining obligation is visible
in types/options?

**Effect prescription:** Private Queue/Scope/Cache/ManagedRuntime; public typed Effect operations,
Stream observations, or acquireUseRelease-backed bracketed use.

**Existing coverage:** Partial. Custom: `no-public-runtime-infrastructure`, `no-god-service-shape`.

**Oxc / decision-model boundary:** Existing public-infrastructure/export checks cover named escape
routes. Least authority and complete lifecycle encapsulation need API-use and owner tests.

**Skill evidence:** [F092:3–10](#f092); [F092:260–296](#f092); [F092:324–350](#f092); [F092:381–401](#f092); [F100:11–22](#f100); [F100:160–171](#f100).

## API design and compatible evolution

### SR129 — Keep API requirements and clients aligned [PROPOSED]

**When:** A reusable API is introduced or changed.

**Rule:** Verify the smallest useful API against realistic client use cases and maintain that
alignment.

**Before — pattern sketch:**

```text
Publish a method nobody can call without copying private setup code.
```

**After — pattern sketch:**

```text
Keep a runnable client example for each important use case and check it with the public entrypoint.
```

**Exception:** Tiny internal helpers need proportionate evidence rather than full public API
ceremony.

**Decision question:** Does the implementation verify the smallest useful API against realistic
client use cases and maintain that alignment?

**Effect prescription:** No Effect prescription follows from this principle; select Effect only when
it provides the required guarantee.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No current rule proves smallest useful API or alignment with real
use cases.

**Skill evidence:** [F099:12–13](#f099); [F099:25–29](#f099); [F099:38–46](#f099).

### SR130 — Minimize conceptual public surface [PROPOSED]

**When:** Members or types are made public.

**Rule:** Expose the smallest surface that supports required use cases and legitimate extension.

**Before — pattern sketch:**

```text
Export private registries and several redundant ways to perform one operation.
```

**After — pattern sketch:**

```text
Expose one coherent operation and keep its registry private.
```

**Exception:** Required advanced use cases and extension points must remain possible; fewer methods
alone is not the objective.

**Decision question:** Does the implementation expose the smallest surface that supports required
use cases and legitimate extension?

**Effect prescription:** No Effect prescription follows from this principle; select Effect only when
it provides the required guarantee.

**Existing coverage:** Partial. Custom: `no-public-runtime-infrastructure`,
`no-public-entrypoint-export-drift`.

**Oxc / decision-model boundary:** Public export/runtime infrastructure syntactic checks do not
establish minimal sufficient capabilities.

**Skill evidence:** [F099:47–50](#f099); [F099:57–59](#f099); [F099:81–83](#f099).

### SR131 — Use semantic names and domain-appropriate types [PROPOSED]

**When:** A public operation or value represents a domain concept.

**Rule:** Make names, data types, and behavior consistent with the operation's meaning.

**Before — pattern sketch:**

```text
load("fast", "30") or a dispose method that leaves live work running.
```

**After — pattern sketch:**

```text
Use explicit domain values and a disposal contract whose name matches its observable behavior.
```

**Exception:** A string is appropriate for genuinely open textual input; avoid branding or wrapper
machinery without a domain distinction.

**Decision question:** Does the implementation make names, data types, and behavior consistent with
the operation's meaning?

**Effect prescription:** No Effect prescription follows from this principle; select Effect only when
it provides the required guarantee.

**Existing coverage:** Partial. Custom: `no-shape-in-symbol-names`, `no-generic-utility-module`.

**Oxc / decision-model boundary:** Existing prohibited names are selected conventions, not
domain-appropriate type/name correctness.

**Skill evidence:** [F099:51–54](#f099); [F099:61–61](#f099).

### SR132 — Avoid ambiguous positional parameters [PROPOSED]

**When:** An API has several independent arguments, especially same-typed arguments.

**Rule:** Use consistent ordering and named configuration when positional arguments are easy to
confuse.

**Before — pattern sketch:**

```text
move(sourceId, destinationId, parentId, ownerId);
```

**After — pattern sketch:**

```text
move({ sourceId, destinationId, parentId, ownerId });
```

**Exception:** Short conventional signatures can remain positional; do not force options objects for
every argument.

**Decision question:** Does the implementation use consistent ordering and named configuration when
positional arguments are easy to confuse?

**Effect prescription:** No Effect prescription follows from this principle; select Effect only when
it provides the required guarantee.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No blanket positional-parameter limit; conventional concise
signatures can be appropriate.

**Source conflict:** api-design property-setting builder example: mutable staged configuration must
not escape admission ownership or permit use while incomplete.

**Skill evidence:** [F099:55–55](#f099); [F099:87–93](#f099).

### SR133 — Give distinct behavior distinct names [PROPOSED]

**When:** An API has overloads or parameter-driven behavior branches.

**Rule:** Use overloads only for the same operation and name distinct behavior separately.

**Before — pattern sketch:**

```text
read(path, true) performs deletion while read(path, false) reads.
```

**After — pattern sketch:**

```text
read(path) and remove(path) expose distinct operations.
```

**Exception:** Type overloads for equivalent runtime behavior are legitimate.

**Decision question:** Does the implementation use overloads only for the same operation and name
distinct behavior separately?

**Effect prescription:** No Effect prescription follows from this principle; select Effect only when
it provides the required guarantee.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Equivalent overload versus distinct behavior depends on meaning;
no current rule proves it.

**Skill evidence:** [F099:56–56](#f099).

### SR134 — Follow platform conventions without accidental internal commitments [PROPOSED]

**When:** An API is adapted from another ecosystem or exposes implementation machinery.

**Rule:** Use native platform conventions and exclude irrelevant implementation details from
contracts.

**Before — pattern sketch:**

```text
Expose an internal lock name and internal retry order as public API requirements.
```

**After — pattern sketch:**

```text
Specify observable ordering and failure semantics while keeping private synchronization replaceable.
```

**Exception:** An implementation detail belongs in the contract when interoperability, determinism,
or a feature explicitly requires it.

**Decision question:** Does the implementation use native platform conventions and exclude
irrelevant implementation details from contracts?

**Effect prescription:** No Effect prescription follows from this principle; select Effect only when
it provides the required guarantee.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Platform conventions/internal commitment suitability are
contextual decisions.

**Skill evidence:** [F099:58–59](#f099).

### SR135 — Let the library own recurring error-prone boilerplate [PROPOSED]

**When:** Every client repeats the same implementation-sensitive setup.

**Rule:** Provide the common safe operation inside the owning library.

**Before — pattern sketch:**

```text
Every caller reimplements acquire, try/finally, release, and cancellation wiring.
```

**After — pattern sketch:**

```text
Expose a scoped library operation that owns acquisition and release.
```

**Exception:** Do not expand the library with speculative helpers for unobserved use cases.

**Decision question:** Does the implementation provide the common safe operation inside the owning
library?

**Effect prescription:** Expose scoped Effects or Layers for library-owned resources; retain
dependency injection for host capabilities.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Recurring error-prone boilerplate may justify a helper, not
automatic framework expansion.

**Skill evidence:** [F099:62–62](#f099); [F110:26–26](#f110).

### SR136 — Require genuine substitutability and explicit inheritance contracts [PROPOSED]

**When:** A class is subclassed or published as extensible.

**Rule:** Permit subclassing only for substitutable semantics and document safe extension hooks.

**Before — pattern sketch:**

```text
Subclass Map merely to reuse storage while silently rejecting valid Map operations.
```

**After — pattern sketch:**

```text
Compose storage when semantics differ; expose documented hooks only where extension is intentional.
```

**Exception:** A genuine subtype can inherit when self-use and override obligations are documented
and tested.

**Decision question:** Does the implementation permit subclassing only for substitutable semantics
and document safe extension hooks?

**Effect prescription:** No Effect prescription follows from this principle; select Effect only when
it provides the required guarantee.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No current rule proves behavioral subtype/self-use override
contracts; inheritance ban would change recommendation.

**Skill evidence:** [F099:67–68](#f099); [F099:86–86](#f099).

### SR137 — Expose structured data alongside human-readable rendering [PROPOSED]

**When:** A library renders information that clients may need programmatically.

**Rule:** Expose machine-readable data rather than requiring clients to parse display text.

**Before — pattern sketch:**

```text
Return only "Retry in 30s" and require consumers to parse that string.
```

**After — pattern sketch:**

```text
Return { retryAfterSeconds: 30 } and provide a separate formatter.
```

**Exception:** Human-only logging need not become a public data API; security and privacy still
restrict exposed fields.

**Decision question:** Does the implementation expose machine-readable data rather than requiring
clients to parse display text?

**Effect prescription:** No Effect prescription follows from this principle; select Effect only when
it provides the required guarantee.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No current rule proves machine-readable output needs or
privacy-safe exposure.

**Skill evidence:** [F099:69–69](#f099).

### SR138 — Use ordinary collection semantics for empty results [PROPOSED]

**When:** A query naturally returns zero or more items.

**Rule:** Return an empty collection for zero items instead of an unrelated null sentinel.

**Before — pattern sketch:**

```text
listItems(): Item[] | null returns null when no items exist.
```

**After — pattern sketch:**

```text
listItems(): Item[] returns [] for no items.
```

**Exception:** Absence of the collection itself or an inaccessible result may be a distinct domain
state and should remain explicit.

**Decision question:** Does the implementation return an empty collection for zero items instead of
an unrelated null sentinel?

**Effect prescription:** Use Option for genuine absence; do not wrap an ordinary empty collection
solely to signal zero results.

**Existing coverage:** Partial. Custom: `no-nullish-function-contracts`.

**Oxc / decision-model boundary:** Nullish syntax restriction is broader than empty collection
semantics; distinction of absent collection must remain.

**Skill evidence:** [F099:70–70](#f099).

### SR139 — Preserve compatibility during API evolution [PROPOSED]

**When:** A public API is replaced or modified.

**Rule:** Preserve relied-on behavior or provide an explicit migration for intentional change.

**Before — pattern sketch:**

```text
Rename a method and silently change empty-result or cancellation semantics.
```

**After — pattern sketch:**

```text
Add the replacement with documented differences and verify migration examples against both surfaces.
```

**Exception:** Breaking changes can be intentional under an explicit versioning and migration
policy.

**Decision question:** Does the implementation preserve relied-on behavior or provide an explicit
migration for intentional change?

**Effect prescription:** No Effect prescription follows from this principle; select Effect only when
it provides the required guarantee.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No current lint rule proves public behavioral compatibility or
migration correctness.

**Skill evidence:** [F099:47–47](#f099); [F099:82–83](#f099).

### SR140 — Specify useful defaults and edge semantics [PROPOSED]

**When:** An API has omitted options, Boolean flags, or boundary inputs.

**Rule:** Choose useful defaults and document every semantic default and edge behavior.

**Before — pattern sketch:**

```text
An omitted flag silently disables cleanup while the example assumes cleanup.
```

**After — pattern sketch:**

```text
Define the default explicitly and test omitted, empty, boundary, and unusual inputs.
```

**Exception:** False is a suggested Boolean default only where it expresses natural opt-in behavior,
not an unconditional rule.

**Decision question:** Does the implementation choose useful defaults and document every semantic
default and edge behavior?

**Effect prescription:** No Effect prescription follows from this principle; select Effect only when
it provides the required guarantee.

**Existing coverage:** Partial. Custom: `no-nullish-function-contracts`. Related catalog: P02, P03,
P05.

**Oxc / decision-model boundary:** Default-parameter ban is syntax coverage, not useful default
selection/documentation.

**Skill evidence:** [F099:84–85](#f099); [F111:29–33](#f111).

### SR141 — Keep examples exemplary and exported contracts documented [PROPOSED]

**When:** Public APIs or copyable examples are published.

**Rule:** Document exported elements and keep examples consistent with supported behavior and safe
patterns.

**Before — pattern sketch:**

```text
The documentation teaches detached work or omits required resource cleanup.
```

**After — pattern sketch:**

```text
A runnable public-entrypoint example demonstrates acquisition, use, failure, and release.
```

**Exception:** Generated reference can own repetitive signature documentation; examples need not
demonstrate every advanced option.

**Decision question:** Does the implementation document exported elements and keep examples
consistent with supported behavior and safe patterns?

**Effect prescription:** Typecheck Effect examples against the supported installed version; examples
must compose Effects rather than accidentally discard them.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No current lint rule verifies exported documentation completeness
or exemplar semantics.

**Skill evidence:** [F099:46–46](#f099); [F099:97–98](#f099).

### SR142 — Curate public exports and prove outward reachability [PROPOSED]

**When:** A module exposes package-public routes.

**Rule:** Export only supported values/types/constructors/errors/adapters; internal imports use
owners, consumer proofs use facade.

**Before — pattern sketch:**

```text
Unreviewed export * tree; internal import of own package/dist.
```

**After — pattern sketch:**

```text
Curated named exports and public type reachability proof.
```

**Exception:** Meaningful internal barrels and forwarding public routes remain valid when ownership
is explicit.

**Decision question:** Does this export grant an unintended API or create a self-import cycle?

**Effect prescription:** Typed Effect capabilities remain public contracts; private Queue/Scope
stays private unless intentional adapter capability.

**Existing coverage:** Partial. Custom: `no-public-entrypoint-export-drift`,
`no-package-dist-or-self-import-in-src`, `use-export-type`, `use-import-type`.

**Oxc / decision-model boundary:** Supported barrel/type-only/self-import syntax covered; minimal
supported API and consumer reachability require compile proofs.

**Skill evidence:** [F115:114–132](#f115); [F103:113–114](#f103).

## Algorithms, simplification, and laws

### SR143 — Choose algorithms with explicit cost and eviction [PROPOSED]

**When:** Caller-sized data or hot-path state is traversed or retained.

**Rule:** Use safe traversal, identity lookup, and explicit retention policies with known growth.

**Before — pattern sketch:**

```text
Recursive unbounded traversal; repeated linear membership scans; never-evicted history.
```

**After — pattern sketch:**

```text
An iterative worklist, keyed membership structure, and a defined eviction point.
```

**Exception:** A small bounded input or cold path may justify a simpler linear algorithm; compare
semantic costs before changing it.

**Decision question:** Does the implementation use safe traversal, identity lookup, and explicit
retention policies with known growth?

**Effect prescription:** Use Chunk, HashMap, HashSet, Cache, or bounded queues only when their
equality and eviction semantics match the contract.

**Existing coverage:** Partial. Custom: `no-reduce-accumulator-copy`, `no-array-filter-map`. Native
candidates: `oxc/no-accumulating-spread`, `unicorn/prefer-set-has`. Related catalog: P14, P21, P28,
P20, P24.

**Oxc / decision-model boundary:** Existing recognizers cover selected growing copies/passes/local
membership; traversal/eviction and general complexity remain semantic.

**Skill evidence:** [F110:25–25](#f110); [F111:48–56](#f111).

### SR144 — Honor algorithm preconditions for ordering and graph traversal [PROPOSED]

**When:** A selected algorithm requires acyclicity, nonnegative weights or a total order.

**Rule:** Establish the precondition before using the algorithm; do not infer it from the result
API.

**Before — pattern sketch:**

```text
Graph.topo(graph); // graph may contain cycles
```

**After — pattern sketch:**

```text
const ordering = Graph.isAcyclic(graph)
  ? Result.succeed(Graph.topo(graph))
  : Result.fail("CyclicGraph");
```

**Exception:** Skip repeated validation when the construction owner already establishes and
preserves the property.

**Decision question:** Which admitted invariant makes this algorithm valid?

**Effect prescription:** Graph.isAcyclic before Graph.topo; nonnegative costs for dijkstra; lawful
Order values for sorting.

**Existing coverage:** Partial. No matching custom rule verified. Native candidates:
`typescript/require-array-sort-compare`.

**Oxc / decision-model boundary:** Native comparator presence is partial syntax protection, not
total-order laws, graph acyclicity or Dijkstra preconditions.

**Skill evidence:** [F026:103–144](#f026); [F047:28–33](#f047).

### SR145 — Allow efficient implementations without speculative optimization [PROPOSED]

**When:** A performance change or API restriction is proposed.

**Rule:** Justify optimization with workload evidence and account for invalidation, ordering, and
semantic costs.

**Before — pattern sketch:**

```text
Add a global cache for an unmeasured cold path without invalidation rules.
```

**After — pattern sketch:**

```text
Measure the triggering workload, then use a scoped cache only if its invalidation contract preserves behavior.
```

**Exception:** A provable resource-exhaustion vulnerability can justify preventive bounds without a
benchmark.

**Decision question:** Does the implementation justify optimization with workload evidence and
account for invalidation, ordering, and semantic costs?

**Effect prescription:** Use Cache, batching, or concurrent combinators only after defining
identity, invalidation, ordering, and bounds.

**Existing coverage:** Partial. Custom: `no-array-filter-map`, `no-reduce-accumulator-copy`. Native
candidates: `unicorn/prefer-set-has`. Related catalog: P28.

**Oxc / decision-model boundary:** Local performance recognizers do not justify every optimization;
retain cost/invalidation evidence.

**Skill evidence:** [F099:99–100](#f099); [F111:48–56](#f111).

### SR146 — Separate plans from execution when multiple consumers need the decision [PROPOSED]

**When:** Preparation, execution and explanation benefit from separate owners or reuse.

**Rule:** Represent decisions as inspectable complete instructions that interpreters consume; keep
ordering and execution semantics explicit.

**Before — pattern sketch:**

```text
Have explanation and execution independently rediscover the same branch decisions.
```

**After — pattern sketch:**

```text
type Step = Data.TaggedEnum<{ Create: { key: string; value: string }; Remove: { key: string }; Skip: { reason: string } }>;
const Step = Data.taggedEnum<Step>();
// Both explanation and execution consume the same admitted Step values.
```

**Exception:** This is optional, not a mandate for a plan AST in every function. Domain instructions
need real semantics; the enum alone establishes neither atomicity nor ordering.

**Decision question:** Would shared decision data prevent divergent execution and explanation
without adding unnecessary layers?

**Effect prescription:** Data.TaggedEnum for trusted instructions, Schema union for admitted
instructions; Effect interprets execution.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Keep optional instruction-plan modeling conditional on multiple
genuine consumers; no mandatory AST/service layer.

**Skill evidence:** [F107:13–16](#f107); [F107:51–60](#f107); [F107:121–150](#f107).

### SR147 — Share mechanics only when semantic rules match [PROPOSED]

**When:** Several implementations look similar or generic validation could replace a domain
algorithm.

**Rule:** Extract shared mechanics only when their identity, ordering, reflection, failure and
lifetime rules actually match.

**Before — pattern sketch:**

```text
Replace identity-sensitive membership and string-key membership with one permissive generic validator.
```

**After — pattern sketch:**

```text
Keep an exact-descriptor membership owner separate from a string-key table until their laws demonstrably coincide.
```

**Exception:** Code repetition alone is insufficient evidence for abstraction. Preserve dedicated
reflection, canonical-key and graph algorithms.

**Decision question:** Does the abstraction preserve every consumer’s actual laws, rather than only
its surface shape?

**Effect prescription:** Use Schema for admission composition; keep named domain algorithms with
their owners.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No generic complexity/size rule establishes equivalence of
identity/failure/lifetime semantics before extraction.

**Skill evidence:** [F105:34–36](#f105); [F107:51–60](#f107); [F108:49–52](#f108).

### SR148 — Ensure operations must be idempotent by domain meaning [PROPOSED]

**When:** An operation means ensure a state, or a normalization should have no additional effect
when repeated.

**Rule:** Prove f(f(x)) equals f(x) under the domain’s equality. For external work, enforce
idempotence at the execution owner.

**Before — pattern sketch:**

```text
const ensureTarget = (targets: string[], target: string) => [...targets, target];
```

**After — pattern sketch:**

```text
const ensureTarget = (targets: string[], target: string) =>
  targets.includes(target) ? targets : [...targets, target];
```

**Exception:** Intentionally cumulative operations must remain cumulative. Determinism alone does
not prove idempotence. This example does not make external writes idempotent.

**Decision question:** Can retries repeat an ensure/normalization without introducing a second
logical change?

**Effect prescription:** Pure transformation plus law test; external idempotence belongs to the
effectful execution owner.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P25.

**Oxc / decision-model boundary:** Idempotence is a domain law; syntax or deterministic
implementation does not establish it.

**Source conflict:** Source idempotence example uses readonly contrary to the skill’s no-readonly
policy; proposed example removes it.

**Skill evidence:** [F107:13–16](#f107); [F107:153–165](#f107).

### SR149 — Do not hide defects behind dead or misleading branches [PROPOSED]

**When:** Branches and abstractions affect observability or claim impossible states.

**Rule:** Remove or explain branches that mask valid behavior or hide failed invariants.

**Before — pattern sketch:**

```text
A catch-all branch returns success for an unrecognized lifecycle variant.
```

**After — pattern sketch:**

```text
An exhaustive transition rejects impossible input and preserves failure evidence.
```

**Exception:** Forward compatibility may require an explicit unknown case with defined behavior.

**Decision question:** Does the implementation remove or explain branches that mask valid behavior
or hide failed invariants?

**Effect prescription:** Use exhaustive tagged-variant matching; use explicit typed recovery rather
than catch-all success.

**Existing coverage:** Partial. No matching custom rule verified. Native candidates:
`no-unreachable`, `no-constant-condition`, `typescript/no-unnecessary-condition`. Related catalog:
P26.

**Oxc / decision-model boundary:** Native obvious dead/constant branches are covered; semantically
misleading fallback/unknown handling is not.

**Skill evidence:** [F111:60–64](#f111); [F110:15–18](#f110).

### SR150 — Name reusable predicates and inline one-use conditions [PROPOSED]

**When:** A narrowing condition repeats or composes.

**Rule:** Use a named Effect Predicate for stable reusable narrowing; inline a one-use condition and
narrow unknown once.

**Before — pattern sketch:**

```text
Repeated ad hoc guard fragments; exported unexplained unknown channel.
```

**After — pattern sketch:**

```text
Named reusable Predicate; one-use branch remains inline; admitted type flows onward.
```

**Exception:** Predicate naming does not prove full validation; external values still require
admission.

**Decision question:** Does this extraction communicate a reused domain law or merely add
indirection?

**Effect prescription:** Predicate for reusable compositional guards; Schema for full admission.

**Existing coverage:** Partial. Custom: `no-runtime-typeof`, `no-unknown`. Related catalog: P06.

**Oxc / decision-model boundary:** No generic rule requires only reusable guards named; existing
typeof policy is stricter and predicate completeness is not proved.

**Skill evidence:** [F116:72–77](#f116).

### SR151 — Keep source comments about reasons rather than process metadata [PROPOSED]

**When:** Production names/comments or tests contain review bookkeeping.

**Rule:** Use neutral domain/behavior names; comments explain ownership, invariant, compatibility,
failure, lifetime, or safety.

**Before — pattern sketch:**

```text
Contract/proof IDs and project labels in function names; numbered phase or syntax-narrating comments.
```

**After — pattern sketch:**

```text
Name capture/publication/cleanup; explain why commit ordering or ownership is required.
```

**Exception:** Local suppression/RETURN_TYPE reasons are explicit policy exceptions; real public
domain names can include project identity.

**Decision question:** Does this comment explain an invariant, or merely mirror syntax/task
metadata?

**Effect prescription:** No Effect primitive; improve type/module boundary when a comment
compensates for hidden ownership.

**Existing coverage:** Partial. Custom: `require-safety-comment-for-type-assertion`.

**Oxc / decision-model boundary:** Assertion comment presence partly enforced; no rule proves
comments explain semantics or forbids all process metadata in source.

**Skill evidence:** [F101:78–80](#f101); [F115:134–140](#f115); [F112:54–64](#f112).

### SR152 — Use phase spacing without fragmenting a workflow [PROPOSED]

**When:** Sequential workflow code has meaningful phase boundaries.

**Rule:** Separate phases visually while keeping related statements together; do not split each
statement/expression mechanically.

**Before — pattern sketch:**

```text
Blank line after every statement, or one dense block hiding acquisition/commit/delivery.
```

**After — pattern sketch:**

```text
Blank line between domain preparation and commit; keep statements belonging to each phase adjacent.
```

**Exception:** Formatter owns layout; no arbitrary line-count decomposition.

**Decision question:** Does whitespace reveal a meaningful workflow phase?

**Effect prescription:** No Effect primitive; applies to Effect.gen as well as plain sequential
code.

**Existing coverage:** Partial. Custom: `require-readable-spacing`.

**Oxc / decision-model boundary:** Current spacing syntaxes/grouping are enforced, but arbitrary
logical/domain phases cannot be derived from blank-line AST checks.

**Skill evidence:** [F115:107–112](#f115).

## Proofs through real owners

### SR153 — Use deterministic capabilities and checkpoints in tests [PROPOSED]

**When:** Tests cover time, I/O, races or coordination

**Rule:** Exercise production behavior through replaceable I/O, time, console, and service
capabilities. Establish causal order with explicit started/release/completion checkpoints. Advance
virtual time only for temporal laws; assert outcomes and shutdown settlement through the owner.

**Before — pattern sketch:**

```text
Sleep 20ms and assume worker reached a point; real network used to prove timeout policy
```

**After — pattern sketch:**

```text
Provide fake Layers/TestClock; await Deferred checkpoints before advancing time or releasing a competing operation.
```

**Exception:** Real clock/network tests are valid when the live adapter is under test.
Scheduler-adversarial tests may intentionally yield. Advancing time alone does not establish
unrelated worker readiness.

**Decision question:** Can this assertion fail solely because the scheduler ran differently?

**Effect prescription:** TestClock, Deferred, Fiber join/await, TestConsole, focused fake Layers,
and @effect/vitest it.effect; use it.live/TestClock.withLive only for intentional live behavior.

**Existing coverage:** Partial. Custom: `no-module-mocking`, `no-promise-microtask-barrier`,
`no-expect-in-if`. Native candidates: `no-restricted-globals`, `no-restricted-properties`. Related
catalog: P27.

**Oxc / decision-model boundary:** Existing microtask/module-mocking policies recognize some test
smells. Deterministic causality and meaningful owner coverage require behavioral review.

**Upstream refinement (UP01):** Use semantic gates for causal ordering and TestClock for
elapsed-time laws. Fork plus yield does not prove installation. Live adapter tests and
scheduler-adversarial yield tests remain valid exceptions; do not turn this law into a ban on every
yield or wall clock.

**Upstream evidence:** [F156:850–877](#f156); [F131:28–45](#f131); [F160:6–34](#f160).

**Skill evidence:** [F093:221–230](#f093); [F095:154–175](#f095); [F094:696–699](#f094); [F110:27–27](#f110); [F111:41–44](#f111); [F089:82–103](#f089); [F087:92–112](#f087); [F090:131–155](#f090); [F024:175–184](#f024); [F035:103–125](#f035); [F008:5–32](#f008); [F080:21–76](#f080); [F081:21–60](#f081); [F014:56–62](#f014).

### SR154 — Prove construction, freshness and finalization through owners [PROPOSED]

**When:** Testing stateful services, Layers or acquired resources

**Rule:** Run through the declared owner, close/await it and assert release exactly once after
successful acquisition, never before. Test construction failure, sharing/freshness and concurrent
contextual isolation.

**Before — pattern sketch:**

```text
Test Layer construction without disposal; finalizer tested by manual invocation; shared global fake leaks state
```

**After — pattern sketch:**

```text
Use a scoped fake Layer with an acquisition/release probe; dispose its test-owned runtime and assert counts and isolated state.
```

**Exception:** Share state only when sharing is part of the tested contract.

**Decision question:** Did the actual owner cause cleanup on every exit lane?

**Effect prescription:** Scope; Layer.fresh; ManagedRuntime.dispose; Effect.acquireRelease

**Existing coverage:** Partial. Custom: `no-swallowed-cleanup-error`, `no-expect-in-if`. Related
catalog: P18, P26, P27.

**Oxc / decision-model boundary:** Narrow test cleanup swallowing and conditional assertion checks
do not establish exactly-once release, all exit lanes or generated laws.

**Upstream refinement (UP04):** Gate disposal cleanup, cancel the closer while parked, release it,
and verify remaining finalizers and repeated-close semantics. Do not infer completed disposal from a
flag or the first finalizer starting. Existing scoped primitives are preferable to blanket custom
masking; direct-close semantics remain version-specific.

**Upstream evidence:** [F162:39–78](#f162); [F162:124–155](#f162).

**Skill evidence:** [F096:89–117](#f096); [F095:133–141](#f095); [F097:188–194](#f097).

### SR155 — Use Effect-native test harnesses without global mutation [PROPOSED]

**When:** Testing Effect programs with @effect/vitest

**Rule:** Use it.effect for deterministic programs, it.live only for intended live behavior. Provide
test ConfigProvider/Layers instead of mutating process globals. Reuse stateful test implementations
through explicit test service interfaces.

**Before — pattern sketch:**

```text
process.env mutation in concurrent tests; Layer.mock hides missing methods needed by the full contract
```

**After — pattern sketch:**

```text
Provide an isolated test ConfigProvider; implement one fake satisfying production/test tags; use a partial mock only for irrelevant unexercised methods.
```

**Exception:** Partial mocks remain valid for deliberately small scopes and need full Layer
integration proof elsewhere.

**Decision question:** Does this fake establish the complete exercised service contract and isolate
tests?

**Effect prescription:** @effect/vitest it.effect/it.live; ConfigProvider; Layer.mock
(version-sensitive)

**Existing coverage:** Partial. Custom: `no-module-mocking`, `no-promise-microtask-barrier`,
`no-expect-in-if`. Native candidates: `no-restricted-globals`, `no-restricted-properties`. Related
catalog: P27.

**Oxc / decision-model boundary:** Test syntax checks/configured ambient API restrictions do not
prove actual ready checkpoints or complete race schedules.

**Skill evidence:** [F095:143–152](#f095); [F092:372–379](#f092).

### SR156 — Exercise every foreign adapter outcome lane and close temporal work [PROPOSED]

**When:** Testing adapters, callbacks, Streams or workers

**Rule:** Test the applicable success, typed failure, defect, interruption, late completion, and
cleanup lanes. Add malformed, duplicate, stale, reordered, repeated, capacity, timeout, and retry
cases where claimed behavior depends on them. Bound temporal tests and close their real owners.

**Before — pattern sketch:**

```text
Only happy-path callback test; unbounded runCollect; test passes with active subscriptions
```

**After — pattern sketch:**

```text
Use deterministic fake SDK responses and gates; interrupt during registration/use; close owning Scope then assert listener/lease/fiber counts.
```

**Exception:** Do not manufacture impossible failure lanes or mechanically enumerate irrelevant
cases. Choose the smallest real seam and expand only when impact crosses boundaries.

**Decision question:** What remains registered or unresolved after interruption and shutdown?

**Effect prescription:** Effect.exit, Exit/Cause assertions, Scope disposal, Deferred/TestClock,
bounded Stream consumption, and @effect/vitest effect tests; pure tests remain ordinary tests.

**Existing coverage:** Partial. Custom: `no-swallowed-cleanup-error`, `no-expect-in-if`,
`no-module-mocking`, `no-promise-microtask-barrier`. Related catalog: P27, P18, P26, P18.

**Oxc / decision-model boundary:** No lint rule establishes adversarial coverage. The decision model
should name each claimed guarantee and its smallest decisive executable case.

**Skill evidence:** [F095:177–191](#f095); [F093:155–169](#f093); [F104:7–10](#f104); [F113:6–28](#f113); [F113:67–79](#f113); [F114:84–87](#f114); [F111:29–34](#f111); [F111:38–44](#f111); [F111:70–73](#f111).

### SR157 — Separate generated pure laws from explicit lifecycle proofs [PROPOSED]

**When:** Testing algorithms and invariants over many domain values

**Rule:** Use generated data for pure/domain laws and explicit fixtures for hostile admission and
lifecycle behavior. Cover meaningful empty, duplicate, malformed, maximal, diagnostic-order,
phase-order, alias, and idempotence cases. Execute effectful properties through the effectful
runner.

**Before — pattern sketch:**

```text
Property tests over happy-path values presented as proof cancellation cleans resources
```

**After — pattern sketch:**

```text
FastCheck for encoder/algorithm laws; explicit gated tests for acquisition interruption, failure and release.
```

**Exception:** Only relevant laws apply. Generated valid values do not cover invalid wire data,
identity contracts, or cancellation schedules. Property tests supplement named counterexamples and
negative type proofs.

**Decision question:** Which law spans input values and which requires an explicit execution
history?

**Effect prescription:** Schema.toArbitrary/FastCheck and consumer-supported property harness;
@effect/vitest it.effect.prop for effectful laws. Keep targeted owner tests separate.

**Existing coverage:** Partial. Custom: `no-swallowed-cleanup-error`, `no-expect-in-if`,
`no-module-mocking`. Related catalog: P18, P26, P27.

**Oxc / decision-model boundary:** Typed must-use/testing checks can catch dormant returned Effects.
Generator adequacy, real equality, and lifecycle coverage require review and explicit
counterexamples.

**Upstream refinement (US07):** Prove decode/encode direction and round-trip laws using the intended
equality. Generated decoded values miss malformed wire inputs, collisions, normalization, and nested
invalid data. Normalizing codecs need not preserve wire bytes. Latest TestSchema helper names are
source evidence; use consumer-supported helpers and explicit counterexamples.

**Upstream evidence:** [F152:244–310](#f152); [F167:685–710](#f167); [F136:5324–5342](#f136).

**Upstream refinement (UP05):** Execute effectful laws with it.effect.prop; a synchronous property
returning a dormant Effect proves nothing. Preserve reproducible generation and shrinking plus named
dangerous edge fixtures. rc.112 options use fastCheck; inspected newer source uses arbitrary. Do not
copy options or runner edge behavior across versions.

**Upstream evidence:** [F131:48–54](#f131); [F172:94–108](#f172); [F173:78–129](#f173).

**Skill evidence:** [F095:193–200](#f095); [F105:53–62](#f105); [F108:54–77](#f108).

### SR158 — Prove behavior through the actual owner [PROPOSED]

**When:** Tests claim capacity, deduplication, disposal, ordering, or lifecycle guarantees.

**Rule:** Drive real owners and gate actual acquisition; assert observable outcomes rather than
local stand-ins or source text.

**Before — pattern sketch:**

```text
Local Set proves runtime dedup; fabricated queue counter proves mailbox bound; closed flag proves finalization.
```

**After — pattern sketch:**

```text
Decorate real acquisition, gate it with Deferred, drive actual admission/drain, observe finalizer and public result.
```

**Exception:** Pure graph/equality/lineage unit tests remain valuable; stronger owner integration
does not replace all pure laws.

**Decision question:** Would this test pass if the production owner were broken or unused?

**Effect prescription:** Deferred, TestClock, scoped fibers, actual drains; @effect/vitest.

**Existing coverage:** Partial. Custom: `no-module-mocking`, `no-promise-microtask-barrier`,
`no-expect-in-if`, `no-swallowed-cleanup-error`. Related catalog: P27.

**Oxc / decision-model boundary:** Selected test anti-patterns are covered; source checks/static
compiler proofs do not substitute for real owner behaviors or race evidence.

**Upstream refinement (UI09):** HttpApiTest.groups can exercise request encoding, middleware,
handler, success, and failure schemas together. Include invalid authentication and missing entities.
Business-method tests miss that boundary; in-memory contract tests still do not establish real
transport, proxies, deployment, or database behavior.

**Upstream evidence:** [F135:7–62](#f135); [F134:17–91](#f134).

**Skill evidence:** [F104:5–10](#f104); [F113:6–18](#f113); [F113:20–58](#f113).

### SR159 — Prove variants and public type reachability [PROPOSED]

**When:** Tagged enums or public routes change.

**Rule:** Cover constructor/match branches and exhaustive compile behavior; import public proofs
through the facade and preserve precise channels.

**Before — pattern sketch:**

```text
Internal-only import proves public API; $is used as proof of full external validation.
```

**After — pattern sketch:**

```text
Public facade type test plus constructor/$match behavior; negative type proofs preserve literal/tuple/readonly/Result/Effect/error information.
```

**Exception:** Internal owner tests should still use direct owner imports. Compile proof is not
behavioral proof.

**Decision question:** Can consumers reach this type/value, and do invalid branches fail to compile?

**Effect prescription:** Data.TaggedEnum constructors/$match and Schema boundary tests;
@effect/vitest for effectful behavior.

**Existing coverage:** Partial. Custom: `no-public-entrypoint-export-drift`. Native candidates:
`typescript/switch-exhaustiveness-check`.

**Oxc / decision-model boundary:** Export/switch rules help; facade type imports and full
generic/variant compile behavior require realistic positive/negative consumer proofs.

**Upstream refinement (UP06):** Public type laws require accepted inference and rejected calls:
incompatible inputs, literal precision, missing services, and preserved A/E/R. Upstream uses Tstyche
assertions; that is a type-testing technique, not an Effect primitive. Implementation compilation or
casts forcing expectations are insufficient.

**Upstream evidence:** [F170:1543–1554](#f170); [F173:78–129](#f173).

**Skill evidence:** [F104:8–10](#f104); [F113:60–65](#f113); [F115:114–122](#f115).

### SR160 — Keep proof fixtures isolated and evidence honest [PROPOSED]

**When:** Tests share setup or a review reports verification.

**Rule:** Share routine typed scaffolding without hiding scenario identity or mutable state; pending
and static checks remain unproven behavior.

**Before — pattern sketch:**

```text
Broad shared mutable fixture; conditional assertion hides missing branch; source/title parity reported as runtime proof.
```

**After — pattern sketch:**

```text
Named fake implements narrow port; separate scenario faults/revisions/identities/expected results; report exactly which checks ran.
```

**Exception:** Snapshots/module mocks can be useful when they do not hide the actual law; no
universal mock ban.

**Decision question:** Can another test alter this scenario, or can the assertion pass without
exercising the law?

**Effect prescription:** Named Layer/service fakes and @effect/vitest assertions; actual acquisition
decorators for resource tests.

**Existing coverage:** Partial. Custom: `no-module-mocking`, `no-promise-microtask-barrier`,
`no-expect-in-if`, `no-swallowed-cleanup-error`. Related catalog: P27.

**Oxc / decision-model boundary:** Selected test anti-patterns are covered; source checks/static
compiler proofs do not substitute for real owner behaviors or race evidence.

**Skill evidence:** [F104:7–10](#f104); [F113:22–58](#f113); [F112:38–45](#f112).

### SR161 — Make adopted guarantees executable [PROPOSED]

**When:** A rule, ownership constraint, cast, or deletion obligation matters to correctness.

**Rule:** Back the guarantee with an appropriate type, static, boundary, behavioral, or absence
proof.

**Before — pattern sketch:**

```text
A permanent waiver asserts safety; a source-text snapshot stands in for runtime behavior.
```

**After — pattern sketch:**

```text
Use a negative type test for API misuse and a failing production-path test for lifecycle behavior.
```

**Exception:** Some design judgments require review evidence rather than a mechanical proof; record
that limit.

**Decision question:** Does the implementation back the guarantee with an appropriate type, static,
boundary, behavioral, or absence proof?

**Effect prescription:** Use @effect/vitest for Effect behavior where supported; static rules and
tests have distinct proof scopes.

**Existing coverage:** Partial. Custom: `require-safety-comment-for-type-assertion`.

**Oxc / decision-model boundary:** SAFETY presence is a review hook, not an executable guarantee or
truth check.

**Skill evidence:** [F110:28–28](#f110); [F111:70–75](#f111).

## Application-specific owner and commit protocols

### SR162 — Keep Flow State app ownership app-scoped [PROPOSED]

**When:** Flow State owner-aware service construction

**Rule:** Provide the real FlowAppOwnership.fromApp Layer once at app composition; owner-aware
services consume it without reconstructing app indexes per operation.

**Before — pattern sketch:**

```text
Each ResourceStore call reconstructs app ownership or bypasses the ownership service
```

**After — pattern sketch:**

```text
Compose FlowAppOwnership.fromApp(app) into the owner-aware service Layer and yield FlowAppOwnership downstream.
```

**Exception:** This is Flow State-specific historical source evidence, not a portable rule or
authority over current Workflow requirements.

**Decision question:** Is every owner-aware service built against the same app ownership capability?

**Effect prescription:** FlowAppOwnership Context.Service and fromApp Layer

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** No existing custom/native recognizer establishes this complete
semantic obligation: Provide the real FlowAppOwnership.fromApp Layer once at app composition;
owner-aware services consume it without reconstructing app indexes per operation.

**Skill evidence:** [F097:122–167](#f097).

### SR163 — Capture mutable declarations at the declared ownership boundary [PROPOSED]

**When:** App construction admits authored machine facts.

**Rule:** Capture App-owned machine facts during App construction while preserving allowed mutations
before construction.

**Before — pattern sketch:**

```text
Reread externally mutable definitions later, or freeze them before the API allows edits.
```

**After — pattern sketch:**

```text
Capture the admitted facts when App ownership starts; downstream compilation consumes that capture.
```

**Exception:** This is Flow State-specific and must be checked against current Workflow decisions.

**Decision question:** At which public operation do authored declarations become App-owned stable
facts?

**Effect prescription:** Schema/Result admission can produce owned facts; Effect is unnecessary for
pure construction.

**Existing coverage:** None. Custom: `no-readonly`, `no-object-freeze`. Related catalog: P23, P29.

**Oxc / decision-model boundary:** Advisory immutability syntax does not establish correct capture
timing, freeze count or opaque identity handling.

**Skill evidence:** [F101:55–57](#f101).

### SR164 — Preserve declared duplicate-provider behavior [PROPOSED]

**When:** Provider admission encounters duplicate services.

**Rule:** Preserve exact service key/acquire A/E/R relationships and implement the declared
duplicate-configuration outcome.

**Before — pattern sketch:**

```text
Change a specified synchronous duplicate-configuration throw into Result solely to satisfy a blanket rule.
```

**After — pattern sketch:**

```text
Keep provider relationships and the owning contract’s synchronous or typed failure policy.
```

**Exception:** Neither raw throws nor Result failure behavior is universally correct; this is
API-specific.

**Decision question:** Does enforcement preserve the documented failure timing and channel?

**Effect prescription:** Typed Context keys and explicit existential provider capability; preserve
acquire Effect channels.

**Existing coverage:** Partial. Custom: `no-empty-context-make-unsafe`.

**Oxc / decision-model boundary:** Empty unsafe Context is recognized; exact service key channels
and chosen duplicate-provider behavior remain type/runtime obligations.

**Skill evidence:** [F101:189–201](#f101).

### SR165 — Give committed publication one owner [PROPOSED]

**When:** Store mutation, snapshot revision, evidence, acknowledgement, and delivery interact.

**Rule:** Use actual committed store revision/changed references; finalize publication/evidence
before acknowledgement; never rerun mutation after postcommit failure.

**Before — pattern sketch:**

```text
Revision side maps; reread current state for past evidence; retry mutation after evidence fails.
```

**After — pattern sketch:**

```text
Publication owner captures actual committed result and records that cut exactly once; failure preserves the committed cut.
```

**Exception:** Passive projection, issue, and lifecycle records can have different declared evidence
laws.

**Decision question:** Does every visible snapshot/evidence/ack refer to one actual committed cut?

**Effect prescription:** Ref/owner state can hold the current cut; Effect exit handling preserves
postcommit failure without repeating mutation.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P18, P19.

**Oxc / decision-model boundary:** No existing rule proves committed revision ownership, unforgeable
prepared capability, no re-mutation after postcommit failure or ack ordering.

**Skill evidence:** [F103:65–79](#f103).

### SR166 — Reserve publication and cleanup headroom before mutation [PROPOSED]

**When:** Irreversible mutation or release requires later revision/evidence publication.

**Rule:** Reserve representable sequence/counter capacity before irreversible mutation, including
required terminal publications and cleanup. Keep reserved, committed, and accepted positions
distinct; reject exhaustion before publishing partial authority state.

**Before — pattern sketch:**

```text
Consume final revision on activation, leaving no capacity for mandatory terminal publication.
```

**After — pattern sketch:**

```text
Admission reserves mandatory terminal credits before irreversible work; commit allocates committed sequence and acceptance captures its own cutoff.
```

**Exception:** Credit counts are domain-specific. Wrapped counters are valid only with a proven
disambiguation protocol; no arbitrary generic headroom constant follows.

**Decision question:** Can every admitted state finish mandatory publication/cleanup without counter
overflow?

**Effect prescription:** An owner reservation protocol with atomic Ref.modify can admit or reject.
No Effect primitive infers required terminal capacity.

**Existing coverage:** Partial. No matching custom rule verified. Native candidates:
`no-loss-of-precision`. Related catalog: P21, P24, P09.

**Oxc / decision-model boundary:** Existing Ref/counter syntax checks cannot establish headroom.
Test exact exhaustion boundaries, failed reservations, and required terminal actions.

**Skill evidence:** [F103:67–79](#f103); [F110:23–23](#f110).

### SR167 — Use structural sharing without duplicate lineage identity [PROPOSED]

**When:** Retained values and context ancestry evolve across publications.

**Rule:** Reuse unchanged members by identity and allocate only changed containers; inherited
lineage excludes the actor’s own fence/revision.

**Before — pattern sketch:**

```text
Clone whole attachment graphs on lifecycle updates; duplicate self-entry in inherited ancestry.
```

**After — pattern sketch:**

```text
Reuse lineage on ordinary events; make a new ancestry Map when ancestors change; keep own fence/revision in publication.
```

**Exception:** The ancestry rule is Flow State-specific; structural sharing must not expose mutable
aliases.

**Decision question:** Does a copy destroy the equality witness or duplicate independently updated
self state?

**Effect prescription:** Private Map and typed publication values; Effect is unnecessary for pure
lineage transformation.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P23.

**Oxc / decision-model boundary:** No generic lint rule proves exact reused identity or exclusion of
actor own fence; owner algebra/behavior tests required.

**Skill evidence:** [F103:87–93](#f103).

### SR168 — Initialize required lifecycle facts together [PROPOSED]

**When:** Scope, revision, cleanup state, and snapshot belong to one lifecycle owner.

**Rule:** Initialize required state together on stable controller identity; missing required state
is an invariant failure.

**Before — pattern sketch:**

```text
scopes.get(snapshot) ?? fabricatedScope; publicationRevisions.get(snapshot) ?? 0;
```

**After — pattern sketch:**

```text
const lifecycle = controller.lifecycle; fail invariant if required lifecycle is missing; read its initialized scope/revision.
```

**Exception:** Documented public defaults, new-node zero indegree, and private empty builder buckets
represent real expected absence.

**Decision question:** Does the fallback conceal lost history or an uninitialized owner?

**Effect prescription:** Data.TaggedEnum for initialized lifecycle alternatives; Result/typed
invariant projector per owner.

**Existing coverage:** Partial. Custom: `no-local-definite-assignment`,
`no-optional-domain-properties`.

**Oxc / decision-model boundary:** Syntax bans cover optional/missing assertions; invariant failure
and joint initialization remain owner/type proofs.

**Skill evidence:** [F103:116–140](#f103).

### SR169 — Share preparation and transition across entrypoints [PROPOSED]

**When:** Synchronous/asynchronous/prepared entrypoints implement one state transition.

**Rule:** Share typed preparation and one owner mutation across synchronous/asynchronous
entrypoints. A non-forgeable prepared capability proves fallible admission and rollback ownership
precede the commit point. Separate waiting/admission differences from the common transition.

**Before — pattern sketch:**

```text
Sync and async paths independently validate, advance counters, reserve, and publish.
```

**After — pattern sketch:**

```text
Both entrypoints call one prepared transition; only their admission and waiting differ.
```

**Exception:** Do not merge unrelated policy because its data shapes match. Remote systems without
transactions require an explicit partial-success/reconciliation contract.

**Decision question:** Can entrypoints drift in validation, mutation, counters, or failure policy?

**Effect prescription:** Result for pure preparation, Effect for asynchronous admission, and an
owner-bound prepared capability for the commit. Database atomicity belongs to its adapter.

**Existing coverage:** None/Partial. Custom: `no-effect-ref-read-then-write`. Related catalog: P18,
P19, P25.

**Oxc / decision-model boundary:** Existing staged-construction/runner checks cover symptoms.
Parity, interruption gaps, rollback ownership, and single mutation require owner integration tests.

**Skill evidence:** [F100:24–31](#f100); [F110:19–19](#f110); [F111:31–34](#f111).

### SR170 — Keep fallible work outside the commit-to-ack interval [PROPOSED]

**When:** An owner performs irreversible store mutation.

**Rule:** Move validation, copying, callbacks, clock reads, and sequence allocation into preparation
before mutation.

**Before — pattern sketch:**

```text
Store commits, then callback/clock/copy/validation fails before acknowledgement.
```

**After — pattern sketch:**

```text
Prepare all required values and reservations, commit once, publish actual result, acknowledge after required evidence finalization.
```

**Exception:** Postcommit evidence may still fail; preserve the committed cut and expose failure
rather than pretending rollback.

**Decision question:** Which operations can still fail after irreversible mutation and before
settlement?

**Effect prescription:** Effect/Result preparation and explicit Exit handling; atomic owner commit
with pre-acquired resources.

**Existing coverage:** None. No matching custom rule verified. Related catalog: P18, P19.

**Oxc / decision-model boundary:** No current rule proves all fallible work precedes mutation or no
interruption gap before rollback ownership.

**Skill evidence:** [F100:26–31](#f100); [F103:71–79](#f103).

### SR171 — Own sink attachment identity and baseline [PROPOSED]

**When:** Evidence sinks can attach to hubs after records exist.

**Rule:** Hub rejects duplicate and foreign-hub attachment and records an explicit attachment
baseline; delivery uses baseline and captured cutoff.

**Before — pattern sketch:**

```text
Validate sink shape then sinks.push(sink), allowing duplicate or cross-hub attachment.
```

**After — pattern sketch:**

```text
Hub-owned identity registration records { hub, baseline }; deliver only the declared interval.
```

**Exception:** The baseline delivery policy is domain-specific and must match the evidence contract.

**Decision question:** Does sink shape establish identity ownership and late-attachment history?

**Effect prescription:** Typed owner registry with Result admission; scoped attachment lifetime when
detach is contractual.

**Existing coverage:** None. No matching custom rule verified.

**Oxc / decision-model boundary:** Specific owner/wave/debt/fence/attachment/lock invariants are
decision-model and deterministic interleaving obligations; no generic AST ownership proof.

**Skill evidence:** [F100:76–125](#f100).

## Extraction boundaries

Operational instructions about reading skills, searching references, maintaining documentation,
and reporting a review were not converted into application-code requirements. API availability
and signature listings were not treated as independent mandates to use every API.

The suite indexes and provenance files route readers to recommendations; they do not independently
prescribe application behavior. The Effect suite README is included in this routing exclusion.
Source records with no additional rule retain their exclusion reasons in the extraction audit.

Flow State-specific entries retain their scope. They describe source policies and proof obligations;
they do not override current Workflow Plans, Tasks, or accepted decisions. A portable implementation
must not impose Flow State app ownership, lineage, evidence, or diagnostic rules on unrelated projects.

## Implementation selection

Keep decision-model recommendations even where generic lint enforcement is infeasible. Before
building an Oxc check, demonstrate a recurring violation, a reliable recognizer, legitimate exceptions,
and an actionable diagnostic. Reuse existing native and custom checks first.

Bounded-concurrency lint is rejected. P06 now accepts a configured rule against explicit handwritten
unknown/any-to-domain type predicates. Broader ingress inference and production-cleanup expansion
remain deferred. This extraction approves no other rules; see the [coverage decisions](coverage.md).

## Source file index

Each inline reference lists its relevant line range. The source index opens the whole file,
without selecting an arbitrary citation range. Skill links resolve to the
sibling repository; upstream links use the pinned research commit. Consumer baseline links use the official rc.112
release commit, 2600f62f4532026928454dcea8d1c48557b3f942. The matching installed-source
evidence is archived outside the repository. These links are evidence, not bundled source dependencies.

| Reference             | Source file                                                                                                                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| <a id="f001"></a>F001 | [suites/effect/effect-api-documentation/SKILL.md](../../skills/suites/effect/effect-api-documentation/SKILL.md)                                                                                              |
| <a id="f002"></a>F002 | [suites/effect/effect-api-documentation/references/Array.md](../../skills/suites/effect/effect-api-documentation/references/Array.md)                                                                        |
| <a id="f003"></a>F003 | [suites/effect/effect-api-documentation/references/Brand.md](../../skills/suites/effect/effect-api-documentation/references/Brand.md)                                                                        |
| <a id="f004"></a>F004 | [suites/effect/effect-api-documentation/references/Cache.md](../../skills/suites/effect/effect-api-documentation/references/Cache.md)                                                                        |
| <a id="f005"></a>F005 | [suites/effect/effect-api-documentation/references/Cause.md](../../skills/suites/effect/effect-api-documentation/references/Cause.md)                                                                        |
| <a id="f006"></a>F006 | [suites/effect/effect-api-documentation/references/Channel.md](../../skills/suites/effect/effect-api-documentation/references/Channel.md)                                                                    |
| <a id="f007"></a>F007 | [suites/effect/effect-api-documentation/references/Chunk.md](../../skills/suites/effect/effect-api-documentation/references/Chunk.md)                                                                        |
| <a id="f008"></a>F008 | [suites/effect/effect-api-documentation/references/Clock.md](../../skills/suites/effect/effect-api-documentation/references/Clock.md)                                                                        |
| <a id="f009"></a>F009 | [suites/effect/effect-api-documentation/references/Config.md](../../skills/suites/effect/effect-api-documentation/references/Config.md)                                                                      |
| <a id="f010"></a>F010 | [suites/effect/effect-api-documentation/references/ConfigProvider.md](../../skills/suites/effect/effect-api-documentation/references/ConfigProvider.md)                                                      |
| <a id="f011"></a>F011 | [suites/effect/effect-api-documentation/references/Console.md](../../skills/suites/effect/effect-api-documentation/references/Console.md)                                                                    |
| <a id="f012"></a>F012 | [suites/effect/effect-api-documentation/references/Context.md](../../skills/suites/effect/effect-api-documentation/references/Context.md)                                                                    |
| <a id="f013"></a>F013 | [suites/effect/effect-api-documentation/references/Data.md](../../skills/suites/effect/effect-api-documentation/references/Data.md)                                                                          |
| <a id="f014"></a>F014 | [suites/effect/effect-api-documentation/references/DateTime.md](../../skills/suites/effect/effect-api-documentation/references/DateTime.md)                                                                  |
| <a id="f015"></a>F015 | [suites/effect/effect-api-documentation/references/Deferred.md](../../skills/suites/effect/effect-api-documentation/references/Deferred.md)                                                                  |
| <a id="f016"></a>F016 | [suites/effect/effect-api-documentation/references/Duration.md](../../skills/suites/effect/effect-api-documentation/references/Duration.md)                                                                  |
| <a id="f017"></a>F017 | [suites/effect/effect-api-documentation/references/Effect.md](../../skills/suites/effect/effect-api-documentation/references/Effect.md)                                                                      |
| <a id="f018"></a>F018 | [suites/effect/effect-api-documentation/references/Equivalence.md](../../skills/suites/effect/effect-api-documentation/references/Equivalence.md)                                                            |
| <a id="f019"></a>F019 | [suites/effect/effect-api-documentation/references/Exit.md](../../skills/suites/effect/effect-api-documentation/references/Exit.md)                                                                          |
| <a id="f020"></a>F020 | [suites/effect/effect-api-documentation/references/Fiber.md](../../skills/suites/effect/effect-api-documentation/references/Fiber.md)                                                                        |
| <a id="f021"></a>F021 | [suites/effect/effect-api-documentation/references/FiberHandle.md](../../skills/suites/effect/effect-api-documentation/references/FiberHandle.md)                                                            |
| <a id="f022"></a>F022 | [suites/effect/effect-api-documentation/references/FiberMap.md](../../skills/suites/effect/effect-api-documentation/references/FiberMap.md)                                                                  |
| <a id="f023"></a>F023 | [suites/effect/effect-api-documentation/references/FiberSet.md](../../skills/suites/effect/effect-api-documentation/references/FiberSet.md)                                                                  |
| <a id="f024"></a>F024 | [suites/effect/effect-api-documentation/references/FileSystem.md](../../skills/suites/effect/effect-api-documentation/references/FileSystem.md)                                                              |
| <a id="f025"></a>F025 | [suites/effect/effect-api-documentation/references/Function.md](../../skills/suites/effect/effect-api-documentation/references/Function.md)                                                                  |
| <a id="f026"></a>F026 | [suites/effect/effect-api-documentation/references/Graph.md](../../skills/suites/effect/effect-api-documentation/references/Graph.md)                                                                        |
| <a id="f027"></a>F027 | [suites/effect/effect-api-documentation/references/HashMap.md](../../skills/suites/effect/effect-api-documentation/references/HashMap.md)                                                                    |
| <a id="f028"></a>F028 | [suites/effect/effect-api-documentation/references/HashSet.md](../../skills/suites/effect/effect-api-documentation/references/HashSet.md)                                                                    |
| <a id="f029"></a>F029 | [suites/effect/effect-api-documentation/references/HttpApi.md](../../skills/suites/effect/effect-api-documentation/references/HttpApi.md)                                                                    |
| <a id="f030"></a>F030 | [suites/effect/effect-api-documentation/references/HttpApiBuilder.md](../../skills/suites/effect/effect-api-documentation/references/HttpApiBuilder.md)                                                      |
| <a id="f031"></a>F031 | [suites/effect/effect-api-documentation/references/HttpApiClient.md](../../skills/suites/effect/effect-api-documentation/references/HttpApiClient.md)                                                        |
| <a id="f032"></a>F032 | [suites/effect/effect-api-documentation/references/HttpApiEndpoint.md](../../skills/suites/effect/effect-api-documentation/references/HttpApiEndpoint.md)                                                    |
| <a id="f033"></a>F033 | [suites/effect/effect-api-documentation/references/HttpClient.md](../../skills/suites/effect/effect-api-documentation/references/HttpClient.md)                                                              |
| <a id="f034"></a>F034 | [suites/effect/effect-api-documentation/references/HttpRouter.md](../../skills/suites/effect/effect-api-documentation/references/HttpRouter.md)                                                              |
| <a id="f035"></a>F035 | [suites/effect/effect-api-documentation/references/HttpServer.md](../../skills/suites/effect/effect-api-documentation/references/HttpServer.md)                                                              |
| <a id="f036"></a>F036 | [suites/effect/effect-api-documentation/references/Iterable.md](../../skills/suites/effect/effect-api-documentation/references/Iterable.md)                                                                  |
| <a id="f037"></a>F037 | [suites/effect/effect-api-documentation/references/KeyValueStore.md](../../skills/suites/effect/effect-api-documentation/references/KeyValueStore.md)                                                        |
| <a id="f038"></a>F038 | [suites/effect/effect-api-documentation/references/Latch.md](../../skills/suites/effect/effect-api-documentation/references/Latch.md)                                                                        |
| <a id="f039"></a>F039 | [suites/effect/effect-api-documentation/references/Layer.md](../../skills/suites/effect/effect-api-documentation/references/Layer.md)                                                                        |
| <a id="f040"></a>F040 | [suites/effect/effect-api-documentation/references/Logger.md](../../skills/suites/effect/effect-api-documentation/references/Logger.md)                                                                      |
| <a id="f041"></a>F041 | [suites/effect/effect-api-documentation/references/ManagedRuntime.md](../../skills/suites/effect/effect-api-documentation/references/ManagedRuntime.md)                                                      |
| <a id="f042"></a>F042 | [suites/effect/effect-api-documentation/references/Match.md](../../skills/suites/effect/effect-api-documentation/references/Match.md)                                                                        |
| <a id="f043"></a>F043 | [suites/effect/effect-api-documentation/references/Metric.md](../../skills/suites/effect/effect-api-documentation/references/Metric.md)                                                                      |
| <a id="f044"></a>F044 | [suites/effect/effect-api-documentation/references/Migrator.md](../../skills/suites/effect/effect-api-documentation/references/Migrator.md)                                                                  |
| <a id="f045"></a>F045 | [suites/effect/effect-api-documentation/references/NodeRuntime.md](../../skills/suites/effect/effect-api-documentation/references/NodeRuntime.md)                                                            |
| <a id="f046"></a>F046 | [suites/effect/effect-api-documentation/references/Option.md](../../skills/suites/effect/effect-api-documentation/references/Option.md)                                                                      |
| <a id="f047"></a>F047 | [suites/effect/effect-api-documentation/references/Order.md](../../skills/suites/effect/effect-api-documentation/references/Order.md)                                                                        |
| <a id="f048"></a>F048 | [suites/effect/effect-api-documentation/references/PartitionedSemaphore.md](../../skills/suites/effect/effect-api-documentation/references/PartitionedSemaphore.md)                                          |
| <a id="f049"></a>F049 | [suites/effect/effect-api-documentation/references/Path.md](../../skills/suites/effect/effect-api-documentation/references/Path.md)                                                                          |
| <a id="f050"></a>F050 | [suites/effect/effect-api-documentation/references/PersistedCache.md](../../skills/suites/effect/effect-api-documentation/references/PersistedCache.md)                                                      |
| <a id="f051"></a>F051 | [suites/effect/effect-api-documentation/references/PersistedQueue.md](../../skills/suites/effect/effect-api-documentation/references/PersistedQueue.md)                                                      |
| <a id="f052"></a>F052 | [suites/effect/effect-api-documentation/references/Pool.md](../../skills/suites/effect/effect-api-documentation/references/Pool.md)                                                                          |
| <a id="f053"></a>F053 | [suites/effect/effect-api-documentation/references/Predicate.md](../../skills/suites/effect/effect-api-documentation/references/Predicate.md)                                                                |
| <a id="f054"></a>F054 | [suites/effect/effect-api-documentation/references/PubSub.md](../../skills/suites/effect/effect-api-documentation/references/PubSub.md)                                                                      |
| <a id="f055"></a>F055 | [suites/effect/effect-api-documentation/references/Queue.md](../../skills/suites/effect/effect-api-documentation/references/Queue.md)                                                                        |
| <a id="f056"></a>F056 | [suites/effect/effect-api-documentation/references/RateLimiter.md](../../skills/suites/effect/effect-api-documentation/references/RateLimiter.md)                                                            |
| <a id="f057"></a>F057 | [suites/effect/effect-api-documentation/references/RcMap.md](../../skills/suites/effect/effect-api-documentation/references/RcMap.md)                                                                        |
| <a id="f058"></a>F058 | [suites/effect/effect-api-documentation/references/Record.md](../../skills/suites/effect/effect-api-documentation/references/Record.md)                                                                      |
| <a id="f059"></a>F059 | [suites/effect/effect-api-documentation/references/Redacted.md](../../skills/suites/effect/effect-api-documentation/references/Redacted.md)                                                                  |
| <a id="f060"></a>F060 | [suites/effect/effect-api-documentation/references/Ref.md](../../skills/suites/effect/effect-api-documentation/references/Ref.md)                                                                            |
| <a id="f061"></a>F061 | [suites/effect/effect-api-documentation/references/Request.md](../../skills/suites/effect/effect-api-documentation/references/Request.md)                                                                    |
| <a id="f062"></a>F062 | [suites/effect/effect-api-documentation/references/RequestResolver.md](../../skills/suites/effect/effect-api-documentation/references/RequestResolver.md)                                                    |
| <a id="f063"></a>F063 | [suites/effect/effect-api-documentation/references/Resource.md](../../skills/suites/effect/effect-api-documentation/references/Resource.md)                                                                  |
| <a id="f064"></a>F064 | [suites/effect/effect-api-documentation/references/Result.md](../../skills/suites/effect/effect-api-documentation/references/Result.md)                                                                      |
| <a id="f065"></a>F065 | [suites/effect/effect-api-documentation/references/Rpc.md](../../skills/suites/effect/effect-api-documentation/references/Rpc.md)                                                                            |
| <a id="f066"></a>F066 | [suites/effect/effect-api-documentation/references/RpcClient.md](../../skills/suites/effect/effect-api-documentation/references/RpcClient.md)                                                                |
| <a id="f067"></a>F067 | [suites/effect/effect-api-documentation/references/RpcServer.md](../../skills/suites/effect/effect-api-documentation/references/RpcServer.md)                                                                |
| <a id="f068"></a>F068 | [suites/effect/effect-api-documentation/references/Runtime.md](../../skills/suites/effect/effect-api-documentation/references/Runtime.md)                                                                    |
| <a id="f069"></a>F069 | [suites/effect/effect-api-documentation/references/Schedule.md](../../skills/suites/effect/effect-api-documentation/references/Schedule.md)                                                                  |
| <a id="f070"></a>F070 | [suites/effect/effect-api-documentation/references/Schema.md](../../skills/suites/effect/effect-api-documentation/references/Schema.md)                                                                      |
| <a id="f071"></a>F071 | [suites/effect/effect-api-documentation/references/Scope.md](../../skills/suites/effect/effect-api-documentation/references/Scope.md)                                                                        |
| <a id="f072"></a>F072 | [suites/effect/effect-api-documentation/references/ScopedCache.md](../../skills/suites/effect/effect-api-documentation/references/ScopedCache.md)                                                            |
| <a id="f073"></a>F073 | [suites/effect/effect-api-documentation/references/Semaphore.md](../../skills/suites/effect/effect-api-documentation/references/Semaphore.md)                                                                |
| <a id="f074"></a>F074 | [suites/effect/effect-api-documentation/references/Sink.md](../../skills/suites/effect/effect-api-documentation/references/Sink.md)                                                                          |
| <a id="f075"></a>F075 | [suites/effect/effect-api-documentation/references/SqlClient.md](../../skills/suites/effect/effect-api-documentation/references/SqlClient.md)                                                                |
| <a id="f076"></a>F076 | [suites/effect/effect-api-documentation/references/SqlSchema.md](../../skills/suites/effect/effect-api-documentation/references/SqlSchema.md)                                                                |
| <a id="f077"></a>F077 | [suites/effect/effect-api-documentation/references/Stream.md](../../skills/suites/effect/effect-api-documentation/references/Stream.md)                                                                      |
| <a id="f078"></a>F078 | [suites/effect/effect-api-documentation/references/SubscriptionRef.md](../../skills/suites/effect/effect-api-documentation/references/SubscriptionRef.md)                                                    |
| <a id="f079"></a>F079 | [suites/effect/effect-api-documentation/references/SynchronizedRef.md](../../skills/suites/effect/effect-api-documentation/references/SynchronizedRef.md)                                                    |
| <a id="f080"></a>F080 | [suites/effect/effect-api-documentation/references/TestClock.md](../../skills/suites/effect/effect-api-documentation/references/TestClock.md)                                                                |
| <a id="f081"></a>F081 | [suites/effect/effect-api-documentation/references/TestConsole.md](../../skills/suites/effect/effect-api-documentation/references/TestConsole.md)                                                            |
| <a id="f082"></a>F082 | [suites/effect/effect-api-documentation/references/Tracer.md](../../skills/suites/effect/effect-api-documentation/references/Tracer.md)                                                                      |
| <a id="f083"></a>F083 | [suites/effect/effect-api-documentation/references/Tuple.md](../../skills/suites/effect/effect-api-documentation/references/Tuple.md)                                                                        |
| <a id="f084"></a>F084 | [suites/effect/effect-api-documentation/references/Types.md](../../skills/suites/effect/effect-api-documentation/references/Types.md)                                                                        |
| <a id="f085"></a>F085 | [suites/effect/effect-api-documentation/references/guides/ErrorManagement.md](../../skills/suites/effect/effect-api-documentation/references/guides/ErrorManagement.md)                                      |
| <a id="f086"></a>F086 | [suites/effect/effect-api-documentation/references/guides/RequestResolution.md](../../skills/suites/effect/effect-api-documentation/references/guides/RequestResolution.md)                                  |
| <a id="f087"></a>F087 | [suites/effect/effect-api-documentation/references/guides/RequirementsManagement.md](../../skills/suites/effect/effect-api-documentation/references/guides/RequirementsManagement.md)                        |
| <a id="f088"></a>F088 | [suites/effect/effect-api-documentation/references/guides/ResourceManagement.md](../../skills/suites/effect/effect-api-documentation/references/guides/ResourceManagement.md)                                |
| <a id="f089"></a>F089 | [suites/effect/effect-api-documentation/references/guides/RuntimeComposition.md](../../skills/suites/effect/effect-api-documentation/references/guides/RuntimeComposition.md)                                |
| <a id="f090"></a>F090 | [suites/effect/effect-api-documentation/references/guides/Service.md](../../skills/suites/effect/effect-api-documentation/references/guides/Service.md)                                                      |
| <a id="f091"></a>F091 | [suites/effect/effect-systems-design/SKILL.md](../../skills/suites/effect/effect-systems-design/SKILL.md)                                                                                                    |
| <a id="f092"></a>F092 | [suites/effect/effect-systems-design/references/CONSUMER_ERGONOMICS.md](../../skills/suites/effect/effect-systems-design/references/CONSUMER_ERGONOMICS.md)                                                  |
| <a id="f093"></a>F093 | [suites/effect/effect-systems-design/references/FUNDAMENTALS.md](../../skills/suites/effect/effect-systems-design/references/FUNDAMENTALS.md)                                                                |
| <a id="f094"></a>F094 | [suites/effect/effect-systems-design/references/RECIPES.md](../../skills/suites/effect/effect-systems-design/references/RECIPES.md)                                                                          |
| <a id="f095"></a>F095 | [suites/effect/effect-systems-design/references/REVIEW_AND_TESTING.md](../../skills/suites/effect/effect-systems-design/references/REVIEW_AND_TESTING.md)                                                    |
| <a id="f096"></a>F096 | [suites/effect/effect-systems-design/references/ResourceManagement.md](../../skills/suites/effect/effect-systems-design/references/ResourceManagement.md)                                                    |
| <a id="f097"></a>F097 | [suites/effect/effect-systems-design/references/RuntimeComposition.md](../../skills/suites/effect/effect-systems-design/references/RuntimeComposition.md)                                                    |
| <a id="f098"></a>F098 | [suites/effect/effect-systems-design/references/SYSTEMS.md](../../skills/suites/effect/effect-systems-design/references/SYSTEMS.md)                                                                          |
| <a id="f099"></a>F099 | [suites/engineering/api-design/SKILL.md](../../skills/suites/engineering/api-design/SKILL.md)                                                                                                                |
| <a id="f100"></a>F100 | [suites/engineering/code-patterns/references/coordination-and-delivery.md](../../skills/suites/engineering/code-patterns/references/coordination-and-delivery.md)                                            |
| <a id="f101"></a>F101 | [suites/engineering/code-patterns/references/data-and-type-boundaries.md](../../skills/suites/engineering/code-patterns/references/data-and-type-boundaries.md)                                              |
| <a id="f102"></a>F102 | [suites/engineering/code-patterns/references/effect-and-lifecycles.md](../../skills/suites/engineering/code-patterns/references/effect-and-lifecycles.md)                                                    |
| <a id="f103"></a>F103 | [suites/engineering/code-patterns/references/ownership-and-state.md](../../skills/suites/engineering/code-patterns/references/ownership-and-state.md)                                                        |
| <a id="f104"></a>F104 | [suites/engineering/code-patterns/references/proofs-and-tests.md](../../skills/suites/engineering/code-patterns/references/proofs-and-tests.md)                                                              |
| <a id="f105"></a>F105 | [suites/engineering/data-oriented-design/SKILL.md](../../skills/suites/engineering/data-oriented-design/SKILL.md)                                                                                            |
| <a id="f106"></a>F106 | [suites/engineering/data-oriented-design/references/admission.md](../../skills/suites/engineering/data-oriented-design/references/admission.md)                                                              |
| <a id="f107"></a>F107 | [suites/engineering/data-oriented-design/references/phases-and-ownership.md](../../skills/suites/engineering/data-oriented-design/references/phases-and-ownership.md)                                        |
| <a id="f108"></a>F108 | [suites/engineering/data-oriented-design/references/proofs.md](../../skills/suites/engineering/data-oriented-design/references/proofs.md)                                                                    |
| <a id="f109"></a>F109 | [suites/engineering/data-oriented-design/references/representations.md](../../skills/suites/engineering/data-oriented-design/references/representations.md)                                                  |
| <a id="f110"></a>F110 | [suites/engineering/general-code-practices/SKILL.md](../../skills/suites/engineering/general-code-practices/SKILL.md)                                                                                        |
| <a id="f111"></a>F111 | [suites/engineering/performance-quality-bug-hunt/SKILL.md](../../skills/suites/engineering/performance-quality-bug-hunt/SKILL.md)                                                                            |
| <a id="f112"></a>F112 | [suites/engineering/typescript-style-guide/SKILL.md](../../skills/suites/engineering/typescript-style-guide/SKILL.md)                                                                                        |
| <a id="f113"></a>F113 | [suites/engineering/typescript-style-guide/references/behavior-proofs.md](../../skills/suites/engineering/typescript-style-guide/references/behavior-proofs.md)                                              |
| <a id="f114"></a>F114 | [suites/engineering/typescript-style-guide/references/effect-and-runtime.md](../../skills/suites/engineering/typescript-style-guide/references/effect-and-runtime.md)                                        |
| <a id="f115"></a>F115 | [suites/engineering/typescript-style-guide/references/ownership-and-apis.md](../../skills/suites/engineering/typescript-style-guide/references/ownership-and-apis.md)                                        |
| <a id="f116"></a>F116 | [suites/engineering/typescript-style-guide/references/schemas-and-failures.md](../../skills/suites/engineering/typescript-style-guide/references/schemas-and-failures.md)                                    |
| <a id="f117"></a>F117 | [consumer rc.112/effect/src/Cache.ts](https://github.com/Effect-TS/effect/blob/2600f62f4532026928454dcea8d1c48557b3f942/packages/effect/src/Cache.ts)                                                        |
| <a id="f118"></a>F118 | [consumer rc.112/effect/src/Deferred.ts](https://github.com/Effect-TS/effect/blob/2600f62f4532026928454dcea8d1c48557b3f942/packages/effect/src/Deferred.ts)                                                  |
| <a id="f119"></a>F119 | [consumer rc.112/effect/src/Effect.ts](https://github.com/Effect-TS/effect/blob/2600f62f4532026928454dcea8d1c48557b3f942/packages/effect/src/Effect.ts)                                                      |
| <a id="f120"></a>F120 | [consumer rc.112/effect/src/Layer.ts](https://github.com/Effect-TS/effect/blob/2600f62f4532026928454dcea8d1c48557b3f942/packages/effect/src/Layer.ts)                                                        |
| <a id="f121"></a>F121 | [consumer rc.112/effect/src/Queue.ts](https://github.com/Effect-TS/effect/blob/2600f62f4532026928454dcea8d1c48557b3f942/packages/effect/src/Queue.ts)                                                        |
| <a id="f122"></a>F122 | [ai-docs/src/01_effect/01_basics/02_effect-fn.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/ai-docs/src/01_effect/01_basics/02_effect-fn.ts)                         |
| <a id="f123"></a>F123 | [ai-docs/src/01_effect/02_schema/10_schema-basics.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/ai-docs/src/01_effect/02_schema/10_schema-basics.ts)                 |
| <a id="f124"></a>F124 | [ai-docs/src/01_effect/03_services/20_layer-composition.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/ai-docs/src/01_effect/03_services/20_layer-composition.ts)     |
| <a id="f125"></a>F125 | [ai-docs/src/01_effect/05_resources/10_acquire-release.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/ai-docs/src/01_effect/05_resources/10_acquire-release.ts)       |
| <a id="f126"></a>F126 | [ai-docs/src/01_effect/05_resources/20_layer-side-effects.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/ai-docs/src/01_effect/05_resources/20_layer-side-effects.ts) |
| <a id="f127"></a>F127 | [ai-docs/src/01_effect/05_resources/30_layer-map.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/ai-docs/src/01_effect/05_resources/30_layer-map.ts)                   |
| <a id="f128"></a>F128 | [ai-docs/src/03_stream/10_creating-streams.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/ai-docs/src/03_stream/10_creating-streams.ts)                               |
| <a id="f129"></a>F129 | [ai-docs/src/04_integration/10_managed-runtime.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/ai-docs/src/04_integration/10_managed-runtime.ts)                       |
| <a id="f130"></a>F130 | [ai-docs/src/05_batching/10_request-resolver.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/ai-docs/src/05_batching/10_request-resolver.ts)                           |
| <a id="f131"></a>F131 | [ai-docs/src/09_testing/10_effect-tests.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/ai-docs/src/09_testing/10_effect-tests.ts)                                     |
| <a id="f132"></a>F132 | [ai-docs/src/40_sql/10_basics.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/ai-docs/src/40_sql/10_basics.ts)                                                         |
| <a id="f133"></a>F133 | [ai-docs/src/50_http-client/10_basics.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/ai-docs/src/50_http-client/10_basics.ts)                                         |
| <a id="f134"></a>F134 | [ai-docs/src/51_http-server/20_testing.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/ai-docs/src/51_http-server/20_testing.ts)                                       |
| <a id="f135"></a>F135 | [ai-docs/src/51_http-server/fixtures/api/Users.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/ai-docs/src/51_http-server/fixtures/api/Users.ts)                       |
| <a id="f136"></a>F136 | [packages/effect/SCHEMA.md](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/SCHEMA.md)                                                                     |
| <a id="f137"></a>F137 | [packages/effect/src/Cache.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/Cache.ts)                                                               |
| <a id="f138"></a>F138 | [packages/effect/src/Data.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/Data.ts)                                                                 |
| <a id="f139"></a>F139 | [packages/effect/src/Equal.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/Equal.ts)                                                               |
| <a id="f140"></a>F140 | [packages/effect/src/ManagedRuntime.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/ManagedRuntime.ts)                                             |
| <a id="f141"></a>F141 | [packages/effect/src/Queue.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/Queue.ts)                                                               |
| <a id="f142"></a>F142 | [packages/effect/src/RequestResolver.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/RequestResolver.ts)                                           |
| <a id="f143"></a>F143 | [packages/effect/src/Schema.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/Schema.ts)                                                             |
| <a id="f144"></a>F144 | [packages/effect/src/Stream.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/Stream.ts)                                                             |
| <a id="f145"></a>F145 | [packages/effect/src/Types.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/Types.ts)                                                               |
| <a id="f146"></a>F146 | [packages/effect/src/http/HttpClient.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/http/HttpClient.ts)                                           |
| <a id="f147"></a>F147 | [packages/effect/src/http/HttpClientResponse.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/http/HttpClientResponse.ts)                           |
| <a id="f148"></a>F148 | [packages/effect/src/http/HttpIncomingMessage.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/http/HttpIncomingMessage.ts)                         |
| <a id="f149"></a>F149 | [packages/effect/src/schema/Model.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/schema/Model.ts)                                                 |
| <a id="f150"></a>F150 | [packages/effect/src/sql/SqlClient.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/sql/SqlClient.ts)                                               |
| <a id="f151"></a>F151 | [packages/effect/src/sql/SqlSchema.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/sql/SqlSchema.ts)                                               |
| <a id="f152"></a>F152 | [packages/effect/src/testing/TestSchema.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/src/testing/TestSchema.ts)                                     |
| <a id="f153"></a>F153 | [packages/effect/test/Cache.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/Cache.test.ts)                                                   |
| <a id="f154"></a>F154 | [packages/effect/test/Data.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/Data.test.ts)                                                     |
| <a id="f155"></a>F155 | [packages/effect/test/Deferred.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/Deferred.test.ts)                                             |
| <a id="f156"></a>F156 | [packages/effect/test/Effect.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/Effect.test.ts)                                                 |
| <a id="f157"></a>F157 | [packages/effect/test/Hash.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/Hash.test.ts)                                                     |
| <a id="f158"></a>F158 | [packages/effect/test/Layer.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/Layer.test.ts)                                                   |
| <a id="f159"></a>F159 | [packages/effect/test/ManagedRuntime.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/ManagedRuntime.test.ts)                                 |
| <a id="f160"></a>F160 | [packages/effect/test/Queue.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/Queue.test.ts)                                                   |
| <a id="f161"></a>F161 | [packages/effect/test/RequestResolver.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/RequestResolver.test.ts)                               |
| <a id="f162"></a>F162 | [packages/effect/test/Scope.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/Scope.test.ts)                                                   |
| <a id="f163"></a>F163 | [packages/effect/test/Semaphore.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/Semaphore.test.ts)                                           |
| <a id="f164"></a>F164 | [packages/effect/test/Stream.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/Stream.test.ts)                                                 |
| <a id="f165"></a>F165 | [packages/effect/test/http/HttpClient.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/http/HttpClient.test.ts)                               |
| <a id="f166"></a>F166 | [packages/effect/test/schema/Schema.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/schema/Schema.test.ts)                                   |
| <a id="f167"></a>F167 | [packages/effect/test/schema/toEquivalence.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/schema/toEquivalence.test.ts)                     |
| <a id="f168"></a>F168 | [packages/effect/test/sql/SqlClient.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/sql/SqlClient.test.ts)                                   |
| <a id="f169"></a>F169 | [packages/effect/test/sql/SqlSchema.test.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/test/sql/SqlSchema.test.ts)                                   |
| <a id="f170"></a>F170 | [packages/effect/typetest/Effect.tst.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/typetest/Effect.tst.ts)                                           |
| <a id="f171"></a>F171 | [packages/effect/typetest/schema/Schema.tst.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/effect/typetest/schema/Schema.tst.ts)                             |
| <a id="f172"></a>F172 | [packages/vitest/src/index.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/vitest/src/index.ts)                                                               |
| <a id="f173"></a>F173 | [packages/vitest/typetest/index.tst.ts](https://github.com/Effect-TS/effect/blob/1b740862e3d25ec5d4b6f86b9fe792b6dabbf84c/packages/vitest/typetest/index.tst.ts)                                             |
