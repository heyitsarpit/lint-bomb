# Production code patterns: before and after

Status: review catalog, not twenty-nine proposed lint rules. Bounded-concurrency lint is rejected;
the production-cleanup extension is deferred. P06 now accepts the explicit handwritten-admission
predicate rule; broader external-boundary detection remains deferred. See [coverage and decisions](coverage.md).

This catalog covers the twenty proposals discussed, terminal counter capacity, and eight
additional or related findings from the source review. IDs are stable so implementation and
review can refer to one pattern without confusing it with a rule name.

## Status labels

Statuses describe the **lint proposal**, not whether the underlying bug deserves repair.
A related existing rule does not make the broader guarantee implemented. Merge targets may
be another catalog item, a custom rule, or a native rule; the decision states the intended scope.

| Label              | Meaning                                                         |
| ------------------ | --------------------------------------------------------------- |
| `[PROPOSED]`       | Awaiting a decision                                             |
| `[ACCEPTED]`       | Approved for implementation                                     |
| `[MERGE → target]` | Incorporate the specified scope into the named rule or proposal |
| `[DEFERRED]`       | Needs evidence, prerequisites or a later decision               |
| `[REJECTED]`       | Deliberate decision against implementing this lint proposal     |
| `[GUIDANCE]`       | Keep as engineering/test guidance; no lint rule planned         |
| `[IMPLEMENTED]`    | Shipped and verified against the stated scope                   |

## How to read the examples

The examples are independent TypeScript excerpts. Declared collaborators specify external operations; they do not stand in for a missing
implementation of the guarantee being illustrated. These are not complete applications. Each after-example shows the relevant
replacement and states its remaining obligations. Typechecking and linting verify API/type composition and recognized policy checks. They do
not establish cancellation, transaction isolation, or production readiness by themselves.

Effect prescriptions target **Effect 4.0.0-rc.112**, the version used by the reviewed project.
Some fixes are pure operations; using Effect's data modules does not require running an
Effect runtime. General TypeScript configurations may allow equivalent approved libraries.

Evidence labels distinguish **reproduced** local owner behavior, **source-backed** failure
paths or risks, **candidate** rules needing further corpus evidence, and **integration
obligations** whose producer assumptions have not been established.

## Concurrency and ordinary expressions

### P01 — Caller-sized asynchronous fanout [REJECTED]

Decision: Do not build bounded-concurrency lint. Retain the examples as engineering guidance;
the existing explicit-concurrency rule is unchanged.

Source-backed: corpus tag upserts and list projections schedule caller-sized work. Prisma
promises are lazy; Promise.all schedules execution, not the preceding map alone.

**Before**

```ts
await Promise.all(names.map(upsertTag));
```

**After**

```ts
// After P01
import { Effect, Schema } from "effect";

declare const upsertTag: (name: string) => Effect.Effect<void, Error>;

const Tags = Schema.Array(Schema.NonEmptyString).check(Schema.isMaxLength(100));

const saveTags = (input: unknown) =>
  Effect.gen(function* () {
    const names = yield* Schema.decodeUnknownEffect(Tags)(input);
    yield* Effect.forEach(names, upsertTag, { concurrency: 8, discard: true });
  });
```

The cardinality and concurrency limits solve different problems. Independent tag upserts
may be concurrent; one atomic multiwrite still needs P19. Define sibling failure and adapter
cancellation behavior; wrapping an uncancellable Promise does not cancel its remote work.

**Diagnostic:** “Dynamic Promise fanout has no recognized budget. Use Effect.forEach with a
finite concurrency option and validate input cardinality. Fixed tuples are permitted.”

### P02 — Callback absence confused with a nullish callback result [REJECTED]

Decision: Do not add a dedicated nullable-transform rule; repair the owner and test exact callback outputs.

Reproduced: Flow State inspection export restores the original event when a redactor returns
null, and restores the input when a serializer returns undefined.

**Before**

```ts
const redacted = options.redact?.(event) ?? event;
```

**After**

```ts
// After P02
import { Option } from "effect";

type Event = { secret: string };

type Redacted = Option.Option<{ visible: string }>;

const identity = (event: Event) => Option.some({ visible: event.secret });

const redact = (event: Event, transform: Option.Option<(event: Event) => Redacted>) =>
  Option.isSome(transform) ? transform.value(event) : identity(event);
```

Here the domain models both optional configuration and absent redacted output explicitly with
Option. The transform's None is preserved. Existing optional-callback APIs can instead branch
on callback presence directly; they do not need a generic transform wrapper or an Effect runtime.
Require a transform when promising a distinct generic output. An explicit null-means-fallback
protocol remains a valid exception.

**Diagnostic:** “This transform can return nullish values that the fallback discards. Check
callback presence separately and preserve its exact output; use Option for domain absence.”

### P03 — Zero tail capacity retains every value [REJECTED]

Decision: Do not add a dedicated tail-count rule; use the correct helper or zero branch and boundary tests.

Reproduced in three frozen Flow State retention/summary owners. Zero is accepted configuration.

**Before**

```ts
const retained = events.slice(-limit);
```

**After**

```ts
// After P03
import { Array } from "effect";

// Capacity was already validated at the configuration boundary.
const retain = <Value>(values: Value[], capacity: number) => Array.takeRight(values, capacity);
```

Array.takeRight handles zero. At the existing normalized owner, `capacity === 0 ? [] :
values.slice(-capacity)` is also a sufficient repair; no new decoder is needed there. Validate
the public numeric policy once at admission; a literal
negative offset such as slice(-3) is valid. This is not a reason to ban negative slicing.

**Diagnostic:** “A computed tail count may be zero; slice(-0) retains everything. Use
Array.takeRight from effect and validate the count at admission.”

### P04 — Security configuration falls back to a public credential [MERGE → no-direct-process-env]

Decision: Improve the existing configuration prescription; enforce required secrets through configuration schemas, not a new credential-fallback rule.

Source-backed in all nine Claude/DeepSeek backend runs. This is a semantic configuration gap
even though direct process.env reads already trigger an ownership rule.

**Before**

```ts
const secret = process.env.JWT_SECRET || "development-secret";
```

**After**

```ts
// After P04
import { Config, Effect, Schema } from "effect";

const SigningSecretSchema = Schema.Redacted(Schema.NonEmptyString);
const SigningSecret = Config.schema(SigningSecretSchema, "JWT_SECRET");

declare const listen: (secret: typeof SigningSecretSchema.Type) => Effect.Effect<void>;

const start = Effect.gen(function* () {
  const secret = yield* SigningSecret;
  yield* listen(secret);
});
```

Missing or empty configuration must fail before listening. Nonempty is only a minimum check;
the application must define key strength/format requirements. An explicitly selected
development configuration is legitimate. Redacted prevents accidental display; it does not
make a weak key strong.

**Diagnostic:** “A signing credential has a literal fallback. Use required Config.redacted or
Config.schema with a validated Redacted schema; fail startup when configuration is absent.”

### P05 — Coercion substitutes for complete input validation [MERGE → P06]

Decision: Handle complete ingress decoding within the validated-boundary policy; reuse native checks for accidental numeric truthiness.

Source-backed: prefix-parsed destructive IDs, map(String) on tags, silently filtered invalid
members, and truthiness defaults that replace zero. No authorization bypass was established.

**Before**

```ts
const id = Number.parseInt(input, 10);
const limit = Number.parseInt(query.limit, 10) || 20;
const tags = body.tagList.map(String);
```

**After**

```ts
// After P05
import { Effect, Schema } from "effect";

const DecimalId = Schema.String.check(Schema.isPattern(/^[1-9][0-9]*$/u));
const PositiveId = Schema.Int.check(Schema.isGreaterThan(0));
const TagList = Schema.Array(Schema.NonEmptyString);

const decodeId = (input: unknown) =>
  Effect.gen(function* () {
    const text = yield* Schema.decodeUnknownEffect(DecimalId)(input);

    return yield* Schema.decodeUnknownEffect(PositiveId)(Number(text));
  });

const decodeTags = Schema.decodeUnknownEffect(TagList);
```

Add database bounds, tag count/size limits, and pagination rules to their schemas. Decode an
optional limit explicitly; default only on absence, not malformed input. Replacing || with ??
does not handle NaN. Numeric prefix parsers remain valid in grammars that intentionally
consume prefixes. Canonicalization after validation must have an explicit domain policy.

**Diagnostic:** “Identifier admission uses a prefix/coercive parser. Use a Schema decoder
that consumes the whole representation and checks safe/domain bounds.”

## Trust, channels and representation

### P06 — A handwritten predicate claims more than it checks [ACCEPTED]

Decision: Add `no-handwritten-admission-predicate`, scoped to configured admission source.
Recognize explicit `unknown`/`any` parameters narrowed by a handwritten `value is Type` return
annotation referring to the same parameter. Require Schema admission instead of this type claim.

This is a programming policy, not proof that a particular predicate is incomplete. Correct
handwritten admission predicates also report. Allow narrowing of already-admitted domain values
and schema-derived guards. Exclude declaration/generated files. No automatic fix can invent the schema.
Inferred predicates, aliases hiding unknown input, assertion functions, and framework hooks remain
outside this initial scope. P22's broader framework recognizer is not approved.

The target and exact proposed message are recorded in [RULES.md](../RULES.md#no-handwritten-admission-predicate-new--accepted).

Reproduced: shallow trace admission accepts malformed nested values and later throws TypeError.

**Before**

```ts
function isProfile(value: unknown): value is Profile {
  return Predicate.isRecord(value) && "username" in value;
}
```

**After**

```ts
// After P06
import { Schema } from "effect";

const Profile = Schema.Struct({
  username: Schema.NonEmptyString,
  bio: Schema.String,
  roles: Schema.Array(Schema.Literals(["reader", "editor"])),
});

type Profile = typeof Profile.Type;

const decodeProfile = Schema.decodeUnknownEffect(Profile);
```

Describe every required nested field. The schema output, not a cast after checking a header,
must establish trust. Guards over already-validated unions, identities and brands remain valid.

**Diagnostic:** “External data acquires a domain type through an unapproved predicate. Derive
the type from Schema and decode with Schema.decodeUnknownEffect or decodeUnknownResult.”

### P07 — Callers choose output channels without an input witness [MERGE → typescript/no-unnecessary-type-parameters]

Decision: Trial the native rule and add negative API type tests before considering custom analysis.

Source-backed signature gap: ResourceStore Error/Requirements occur only in the return type.

**Before**

```ts
declare function lookup<Value, Error, Requirements>(
  key: string,
): Effect.Effect<Value, Error, Requirements>;
```

**After**

```ts
// After P07
import type { Effect } from "effect";

type Resource<Value, Error, Requirements> = {
  lookup: Effect.Effect<Value, Error, Requirements>;
};

const lookup = <Value, Error, Requirements>(resource: Resource<Value, Error, Requirements>) =>
  resource.lookup;
```

Real resource refs can carry the typed relationship while hiding execution. A schema or
constructor capability can also witness a generic output. Negative compile proofs must
prevent erasing actual error/environment channels. Check native unnecessary-type-parameters
before creating a custom rule; exact detection of the reviewed Effect signature is unverified.

**Diagnostic:** “This generic output is not related to an input capability. Carry and infer
Effect success/error/requirements from the resource or decoder; do not let callers invent them.”

### P08 — Serialization is used as identity without an admitted domain [GUIDANCE]

Decision: Keep codec/equality laws and property tests; no general serialization-identity rule is planned.

Reproduced: JSON state identity hides a reachable null-to-NaN model transition. Source-backed:
comma-joined tags cannot distinguish one comma-containing tag from two separate tags.

**Before**

```ts
const stateKey = JSON.stringify(context);
const storedTags = tags.join(",");
```

**After**

```ts
// After P08
import { Effect, Schema } from "effect";

const State = Schema.Struct({
  phase: Schema.Literals(["idle", "done"]),
  count: Schema.Int,
});

const stateKey = (input: unknown) =>
  Effect.gen(function* () {
    const state = yield* Schema.decodeUnknownEffect(State)(input);

    return `${state.phase}:${state.count}`;
  });

const sameState = Schema.toEquivalence(State);
const encodeTags = (tags: string[]) => JSON.stringify(tags);
const decodeTags = Schema.decodeUnknownEffect(Schema.Array(Schema.String));
```

The fixed phase vocabulary and integer domain make this particular key unambiguous. Its
equality intentionally treats signed zero as the same count; choose another codec if guards
can distinguish it. General application contexts need an explicit codec/comparator. For tags,
parse the JSON transport at the boundary before decodeTags; store relations when queries need
relational semantics. Test codec round trips and collisions over the accepted domain.

Canonical identity ordering must also be locale-independent; display localeCompare is fine.
Schema.toEquivalence establishes a chosen equality, not a universal hash or cache key.

**Diagnostic:** “General serialization is serving as semantic identity. Use an admitted Schema
domain and reviewed identity codec/equivalence; JSON output alone does not preserve distinctions.”

### P09 — An obsolete finalizer deletes a replacement entry [GUIDANCE]

Decision: Require attempt-relative removal in the registry owner and cancellation/replacement tests.

Reproduced: old lookup cleanup deletes a newer attempt and creates duplicate work.

**Before**

```ts
return work.pipe(Effect.ensuring(Effect.sync(() => inFlight.delete(key))));
```

**After**

```ts
// After P09
import { Effect } from "effect";

type Attempt = { token: symbol };

const inFlight = new Map<string, Attempt>();

const runAttempt = <Value, Error, Requirements>(
  key: string,
  attempt: Attempt,
  work: Effect.Effect<Value, Error, Requirements>,
) =>
  work.pipe(
    Effect.ensuring(
      Effect.sync(() => {
        if (inFlight.get(key) === attempt) inFlight.delete(key);
      }),
    ),
  );
```

Installation belongs to the same registry owner. The synchronous compare/delete cannot
interleave in one JS execution context; use the owner's synchronization operation when the
check and mutation are effectful. Scope cleanup alone does not prove attempt ownership.

**Diagnostic:** “Async cleanup removes a keyed entry without checking its owner. Remove only
the exact registered attempt; use the registry's atomic Ref/SynchronizedRef operation if needed.”

### P10 — Backpressure implemented as yield-only polling [DEFERRED]

Decision: Keep as a polling review finding; collect broader evidence before adding a recognizer.

Source-backed performance risk: a full mailbox repeatedly yields and retries admission.

**Before**

```ts
return offered ? Effect.void : Effect.yieldNow.pipe(Effect.flatMap(() => retry(item)));
```

**After**

```ts
// After P10
import { Effect, Queue } from "effect";

const makeMailbox = Effect.gen(function* () {
  const queue = yield* Queue.bounded<string>(128);

  return {
    submit: (message: string) => Queue.offer(queue, message),
    receive: Queue.take(queue),
  };
});
```

The mailbox owner must close the queue and define terminal admission, rejection, acknowledgments
and cancellation. Queue.offer parks for capacity; it does not provide a complete actor protocol.
Use Semaphore for bounded permits rather than messages. Yielding after useful work is valid.

**Diagnostic:** “Capacity retry only yields and polls. Use Queue.bounded/Queue.offer for parked
backpressure, or Semaphore for permit-limited work. Define overload and shutdown behavior.”

## Failure and validation extensions

### P11 — A consequential Effect, Result or Exit is discarded [DEFERRED]

Decision: Establish recurring integrated failures and a real typed-analysis path before implementing must-use checks.

Candidate: no single integrated recurring failure is claimed yet. A typed must-use rule needs
evidence and explicit exemptions before becoming a default.

**Before**

```ts
saveUser(user); // Returns an unexecuted Effect.
validateUser(user); // Returns a Result whose failure is ignored.
```

**After**

```ts
// After P11
import { Effect, Result } from "effect";

declare const validate: (input: string) => Result.Result<string, Error>;
declare const save: (input: string) => Effect.Effect<void, Error>;

const register = (input: string) =>
  Effect.gen(function* () {
    const checked = validate(input);

    if (Result.isFailure(checked)) return yield* Effect.fail(checked.failure);
    yield* save(checked.success);
  });
```

An Exit may represent already-executed work, whereas a discarded Effect is lazy work never
run. Distinguish these consequences. Reporting all call expressions would be untenable.

**Diagnostic:** “This consequential value is discarded. Compose/yield the Effect, match the
Result, or inspect/preserve the Exit. A void expression does not execute an Effect.”

### P12 — Cause conversion retains only the first typed failure [GUIDANCE]

Decision: Preserve complete failure evidence at the owner boundary and test Cause translation; no dedicated conversion rule is planned.

Reproduced at an internal wave queue port: a defect becomes a generic provider diagnostic
and its original Cause disappears. Public integration/recovery policy is not established.

**Before**

```ts
const error = exit.cause.reasons.find(Cause.isFailReason)?.error;
return Effect.fail(error ?? genericFailure());
```

**After**

```ts
// After P12
import { Effect, Exit } from "effect";

const replay = <Value, Error>(exit: Exit.Exit<Value, Error>) =>
  Exit.isSuccess(exit) ? Effect.succeed(exit.value) : Effect.failCause(exit.cause);
```

A public summary may be lossy if complete evidence is retained separately. Define the
translation boundary; do not prohibit Cause inspection or intentional display summaries.

**Diagnostic:** “This Cause conversion drops defect/interruption/composite evidence. Preserve
the Cause with Effect.failCause or retain the original Exit alongside the public diagnostic.”

### P13 — A type projection widens an explicitly authored finite domain [DEFERRED]

Decision: Use negative API type proofs now; semantic conditional-type analysis is outside the current widening rule.

Reproduced by compiler probe: MemoryOf permits a typo after an explicit phase union is widened.

**Before**

```ts
type Widen<Value> = Value extends string ? string : Value;
type Phase = Widen<"idle" | "active">; // string
```

**After**

```ts
// After P13
import { Schema } from "effect";

const Memory = Schema.Struct({
  phase: Schema.Literals(["idle", "active"]),
  count: Schema.Int,
});

type Memory = typeof Memory.Type;

const initial: Memory = { phase: "idle", count: 0 };
```

Preserve explicit unions while separately handling widening of inferred initial literals.
Negative compile tests must reject invalid phase updates. Schema is one explicit domain
declaration, not a requirement to replace every existing initializer API.

**Diagnostic:** “This projection erases an authored finite domain. Preserve its union or derive
the type from Schema.Literals/Data.TaggedEnum; verify invalid variants fail compilation.”

### P14 — Depth limits apply after recursive decoding [GUIDANCE]

Decision: Enforce admission budgets before expansion and test deep/wide inputs; no recursion rule is planned.

Reproduced: depth11 yields SchemaValidation while depth2000 yields Defect after recursive work.

**Before**

```ts
const Tree = RecursiveTreeSchema.check(hasDepthAtMostTen);
```

**After**

```ts
// After P14
import { Schema } from "effect";

type Tree = { name: string; children: Tree[] };

// RETURN_TYPE: Recursive schema construction needs the recursive decoded shape.
const treeAtDepth = (remaining: number): Schema.Schema<Tree> =>
  Schema.Struct({
    name: Schema.NonEmptyString,
    children: Schema.mutable(
      Schema.Array(remaining === 0 ? Schema.Never : treeAtDepth(remaining - 1)),
    ),
  });

// Build a finite schema once: at the limit, another child rejects without
// recursively decoding that child's subtree.
const Tree = treeAtDepth(10);

const decodeTree = Schema.decodeUnknownEffect(Tree);
```

This concrete replacement bounds schema depth before decoding: construction recurses only ten
times, and the deepest schema rejects any additional child. It does not bound bytes, width,
property getters or total admitted nodes. Those require their own ingress budgets. Test the
supported depth convention (edges versus levels) against the actual public contract.

**Diagnostic:** “The limit runs after recursive admission. Use a bounded pre-expansion owner
before Schema decoding; test deep/wide invalid input without raw stack failures.”

### P15 — Response projection hides database I/O [MERGE → no-inward-module-dependency]

Decision: Configure existing projection/repository import boundaries; verify query counts and indirect I/O behavior separately.

Source-backed: Sonnet serializers perform per-row relationship reads. All three runs show
N+1 work; only runs1/2 have concurrent article-list projection.

**Before**

```ts
async function articleJson(article) {
  return { ...article, following: await db.follow.findUnique(/* ... */) };
}
```

**After**

```ts
// After P15
import { Effect } from "effect";

type Article = { id: string; authorId: string; title: string };

declare const loadFollowing: (ids: string[]) => Effect.Effect<Set<string>, Error>;

const project = (article: Article, following: Set<string>) => ({
  id: article.id,
  title: article.title,
  following: following.has(article.authorId),
});

const present = (articles: Article[]) =>
  Effect.gen(function* () {
    const ids = [...new Set(articles.map((article) => article.authorId))];
    const following = yield* loadFollowing(ids);

    return articles.map((article) => project(article, following));
  });
```

Bound list size and database parameter counts; the read adapter may need bounded chunks.
Use existing import-boundary rules to keep database services out of pure projections. Replacing
Promise.all with sequential Effect.forEach leaves N+1 query count unchanged.

**Diagnostic:** “Projection performs repository I/O. Fetch relationship facts through an Effect
service in bounded batches, then project pure values.”

## Ownership and settlement extensions

### P16 — Callback completion races its registration bookkeeping [GUIDANCE]

Decision: Use a correct callback/subscription owner and test inline completion and reentrancy.

Reproduced: inline schedulers leave completed cancellation closures registered as pending.

**Before**

```ts
let cancelPending = () => undefined;
const cancel = schedule(() => pending.delete(cancelPending));
cancelPending = () => {
  pending.delete(cancelPending);
  cancel();
};
pending.add(cancelPending);
```

**After**

```ts
// After P16
import { Effect } from "effect";

// schedule may complete inline; returned cancellation is total and idempotent.
declare const schedule: (complete: () => void) => () => void;

const waitForTurn = Effect.callback<void>((resume) => {
  const cancel = schedule(() => resume(Effect.void));

  return Effect.sync(cancel);
});
```

Effect.callback owns a one-shot async bridge and interruption cleanup. It is not an entire
multi-event subscription/scheduler implementation. For subscriptions use scoped acquisition
and release. If hand-written pending collections remain, install stable tokens before foreign
code can complete/reenter; test inline, delayed, reentrant and throwing behavior.

**Diagnostic:** “Callback registration assumes deferred completion. Use Effect.callback for a
one-shot bridge or scoped subscription ownership; establish tokens before invoking foreign code.”

### P17 — Shared bootstrap borrows the first caller's lifetime [GUIDANCE]

Decision: Use owner-scoped shared work and caller-independent joins; prove cancellation and pre-start disposal behavior.

Reproduced: canceling the leader poisons readiness for all callers; an existing test explicitly
preserves behavior contrary to the current Spec.

**Before**

```ts
const leader = yield * Effect.fiber;
state = { completion, leader };
yield * bootstrap; // Executed in this ready caller.
```

**After**

```ts
// After P17
import { Effect, Fiber } from "effect";
import type { Scope } from "effect";

const makeReadiness = <Value, Error, Requirements>(
  bootstrap: Effect.Effect<Value, Error, Requirements>,
  ownerScope: Scope.Scope,
) =>
  Effect.uninterruptible(
    Effect.map(Effect.forkIn(bootstrap, ownerScope), (fiber) => ({ ready: Fiber.join(fiber) })),
  );
```

Construct this once under the owner; it starts eagerly at owner construction. The fiber itself
retains its Exit, including interruption before the child starts. Fiber.join only awaits that
outcome; cancelling a joiner does not interrupt the worker. The small uninterruptible region
protects installation, not bootstrap execution. Lazy first-use startup additionally needs an
atomic claim and pre-start disposal policy. A fork is not a worker-start acknowledgment.

**Diagnostic:** “Shared initialization runs in a caller-owned fiber. Launch it once in the
owner's scope with Effect.forkIn and await Fiber.join; use Deferred only for a separate readiness
acknowledgment. Test caller-local cancellation.”

### P18 — Fallible routing occurs after partial irreversible settlement [GUIDANCE]

Decision: Implement and test all-exit settlement at the actual owner; generic mutation/callback lint cannot establish it.

Reproduced: throwing route leaves a removed active attempt, pending snapshot and blocked successor.

**Before**

```ts
removeActive(attempt);
commitPreview(attempt);
const event = routeOutcome(outcome); // Can throw.
publish(event);
resumeNext();
```

**After**

```ts
// After P18
import { Effect, Exit, Option, Ref } from "effect";

type Routed = { type: string };

type Attempt = { id: string };

type State = {
  active: Option.Option<Attempt>;
  queued: Attempt[];
  completed: Map<Attempt, Exit.Exit<Routed, Error>>;
};

const makeSettlementOwner = (first: Attempt, waiting: Attempt[]) =>
  Effect.gen(function* () {
    const state = yield* Ref.make<State>({
      active: Option.some(first),
      queued: [...waiting],
      completed: new Map(),
    });

    const settle = (attempt: Attempt, route: Effect.Effect<Routed, Error>) =>
      Effect.uninterruptibleMask((restore) =>
        Effect.gen(function* () {
          const exit = yield* Effect.exit(restore(route));

          return yield* Ref.modify(state, (current) => {
            if (Option.isNone(current.active) || current.active.value !== attempt) {
              return [Option.none<Attempt>(), current];
            }

            const [next, ...queued] = current.queued;
            const active = Option.fromNullishOr(next);
            const completed = new Map(current.completed);
            completed.set(attempt, exit);

            return [active, { active, queued, completed }];
          });
        }),
      );

    const snapshot = Ref.get(state).pipe(
      Effect.map((current) => ({
        active: Option.isSome(current.active),
        queued: current.queued.length,
        completed: current.completed.size,
      })),
    );

    return { settle, snapshot };
  });
```

This finite-input example retains outcomes by attempt identity; its count cannot exceed the
initial first+waiting attempts because it has no admission/enqueue method. The returned view
contains counts, not canonical mutable collections. Route work must not mutate the owner;
a stale invocation may still evaluate route before rejection, so dispatch once from the
serialized owner. The transition atomically retains the route Exit, removes the completed attempt and
installs/removes the next queue entry under a Ref operation. It does not implement Flow State's
preview rollback, external snapshot publication or scheduling the returned successor. The
single owner must hand that successor to its worker exactly once; the Ref update alone does
not prove liveness. Integrate those obligations in the real owner and test every exit. The
example is a narrow settlement-state transition, not a complete transaction-runtime repair.

**Diagnostic:** “Fallible extension code runs after partial settlement. Stage it first and
settle every Exit through one total owner operation; preserve queue progress and evidence.”

### P19 — One database mutation spans independent commits [GUIDANCE]

Decision: Keep writes under the real transaction owner and verify rollback with database integration tests.

Source-backed: article fields, tag deletion and tag recreation use the global client separately.

**Before**

```ts
await db.article.update(change);
await db.articleTag.deleteMany(oldTags);
await db.articleTag.createMany(newTags);
```

**After**

```ts
// After P19
import { Effect } from "effect";
import { SqlClient } from "effect/unstable/sql";

// PostgreSQL example. Inputs have already passed identifier/cardinality admission.
const updateArticle = (id: number, title: string, tagIds: number[]) =>
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;

    yield* sql.withTransaction(
      Effect.gen(function* () {
        yield* sql`UPDATE articles SET title = ${title} WHERE id = ${id}`;
        yield* sql`DELETE FROM article_tags WHERE article_id = ${id}`;
        yield* Effect.forEach(
          tagIds,
          (tagId) => sql`INSERT INTO article_tags (article_id, tag_id) VALUES (${id}, ${tagId})`,
          { concurrency: 1, discard: true },
        );
      }),
    );
  });
```

Every query here executes through the same SqlClient within its withTransaction environment.
Install the PostgreSQL driver Layer and define missing-row, tag order and constraint semantics
for the application; the example only repairs grouped write atomicity. Effect.gen/acquireRelease
alone are not transactions. Postcommit maintenance and retry/uniqueness policies remain separate.

**Diagnostic:** “This logical mutation bypasses the configured transaction owner. Execute all
writes through the adapter's transaction combinator; Effect sequencing alone is not atomic.”

### P20 — Auxiliary state outlives its bounded primary owner [GUIDANCE]

Decision: Specify auxiliary-state lifetime and size bounds, with retention/churn tests.

Source-backed: sink dedupe records all lifetime sequence IDs despite bounded history. A global
descriptor registry also grows, but a leak claim needs its supported registration/lifetime policy.

**Before**

```ts
const delivered = new Set<number>();
onEvent((event) => {
  delivered.add(event.sequence);
  deliver(event);
});
```

**After**

```ts
// After P20
import { Effect } from "effect";

const makeMonotonicDelivery = Effect.sync(() => {
  let lastDelivered = -1;

  return <Value extends { sequence: number }>(event: Value, deliver: (value: Value) => void) => {
    if (event.sequence <= lastDelivered) return;
    deliver(event);
    lastDelivered = event.sequence;
  };
});
```

This O(1) replacement is valid **only** for strictly ordered, serialized, nonreentrant delivery
with stable monotonic sequence IDs. Out-of-order streams need a proven bounded overlap window;
arbitrary eviction breaks deduplication. The owner must scope subscriptions/registries with
Layer/acquireRelease and define retries if delivery can throw. No generic Effect primitive
proves the necessary ordering/retention contract.

**Diagnostic:** “Auxiliary bookkeeping has no lifetime/size policy. Use scoped ownership and
a proven bounded window or monotonic watermark; a bounded primary queue is insufficient.”

## Boundary laws and related findings

### P21 — Local counter checks consume mandatory terminal capacity [GUIDANCE]

Decision: Reserve mandatory terminal capacity through the owner and verify near-limit admission/restore behavior.

Reproduced: activation reaches MAX_SAFE_INTEGER; shutdown cannot allocate its revision and
leaves the actor active. Boundary restore/admission is the practical trigger.

**Before**

```ts
if (revision < Number.MAX_SAFE_INTEGER) revision += 1;
// Later mandatory disposal also needs revision + 1.
```

**After**

```ts
// After P21
import { Result } from "effect";

const admitLiveRevision = (revision: number, terminalReserve: number) => {
  if (
    !Number.isSafeInteger(revision) ||
    revision < 0 ||
    !Number.isSafeInteger(terminalReserve) ||
    terminalReserve < 1 ||
    revision > Number.MAX_SAFE_INTEGER - terminalReserve - 1
  ) {
    return Result.fail("InsufficientRevisionCapacity");
  }

  return Result.succeed(revision + 1);
};
```

The owner derives terminalReserve from actual remaining obligations and protects it from
ordinary admissions. Apply the law to restore and every consuming path; this helper alone
does not reserve capacity across concurrent claims. Use a synchronized reservation owner when
needed. Result reports admission failure; Effect does not infer lifecycle obligations.

**Diagnostic:** “Admission consumes capacity reserved for mandatory terminal work. Use the
owner's atomic reservation operation and reject admission/restore without sufficient headroom.”

### P22 — Framework generics manufacture trusted request types [MERGE → P06]

Decision: Treat framework request validation as an adapter of the accepted boundary policy, not a separate rule family.

Source-backed: Fastify query types reach database filters without an established runtime schema.

**Before**

```ts
app.get<{ Querystring: { author: string } }>("/articles", async (request) => {
  return findArticles(request.query.author);
});
```

**After**

```ts
// After P22
import { Effect, Schema } from "effect";

const Query = Schema.Struct({ author: Schema.NonEmptyString });
declare const findArticles: (author: string) => Effect.Effect<string[], Error>;

const handleQuery = (rawQuery: unknown) =>
  Effect.gen(function* () {
    const query = yield* Schema.decodeUnknownEffect(Query)(rawQuery);

    return yield* findArticles(query.author);
  });
```

The framework host passes actual parser output and translates schema failure to the chosen
HTTP response once. Validating hooks/type providers are legitimate alternatives; requiring a
property literally named schema would miss some and falsely reject others. Test real repeated
query keys and parser shapes; generic types are erased at runtime.

**Diagnostic:** “Request generics establish a type without recognized decoding. Use an approved
schema/type-provider/hook, or decode raw request data with Schema before domain use.”

### P23 — Copying destroys the identity used for change detection [GUIDANCE]

Decision: Separate comparison witnesses from owned data and test identity-sensitive silence and mutation isolation.

Reproduced in an internal runtime-next owner: stable nested selections publish as changed after
being copied. Its public actor assembly remains unfinished.

**Before**

```ts
const owned = copyStructural(selected);
return { value: owned, authoredIdentity: owned };
```

**After**

```ts
// After P23
type Nested = { version: number };

type Selection = { nested: Nested; count: number };

const captureSelection = (selected: Selection) => {
  const identity = { nested: selected.nested, count: selected.count };
  const value = { nested: { ...selected.nested }, count: selected.count };

  return { value, identity };
};

const sameSelection = (
  left: ReturnType<typeof captureSelection>,
  right: ReturnType<typeof captureSelection>,
) =>
  Object.is(left.identity.nested, right.identity.nested) &&
  Object.is(left.identity.count, right.identity.count);
```

Capture fixed-field witnesses before copying; do not retain the mutable outer record as the
witness. The domain determines which references are opaque identities. Schema.toEquivalence
is an option only when its equality matches the contract; deep comparison is not a drop-in
replacement for identity-sensitive equality. Test both silence and mutation isolation.

**Diagnostic:** “An owned copy is being reused as an authored identity witness. Capture the
comparison identity before copying; use an explicit domain equivalence.”

### P24 — Cycle detection is mistaken for stack safety [GUIDANCE]

Decision: Use a stack-safe, budgeted copier where required and test depth, cycles, aliases and work bounds.

Reproduced: older ownership copying overflows on 20,000 acyclic levels; newer iterative copying
handles that input. The separate evidence copier repeats the recursive structure.

**Before**

```ts
function copy(node) {
  if (seen.has(node)) return seen.get(node);
  return node.children.map(copy);
}
```

**After**

```ts
// After P24
import { Result } from "effect";

type Node = { value: string; children: Node[] };

const copyGraph = (root: Node, maxNodes: number) => {
  if (!Number.isSafeInteger(maxNodes) || maxNodes < 1) return Result.fail("InvalidBudget");
  const output: Node = { value: root.value, children: [] };
  const seen = new Map<Node, Node>([[root, output]]);
  const work = [{ source: root, target: output }];

  for (const item of work) {
    for (const child of item.source.children) {
      let target = seen.get(child);

      if (target === undefined) {
        if (seen.size >= maxNodes) return Result.fail("NodeBudgetExceeded");
        target = { value: child.value, children: [] };
        seen.set(child, target);
        work.push({ source: child, target });
      }

      item.target.children.push(target);
    }
  }

  return Result.succeed(output);
};
```

This typed graph example preserves cycles/shared nodes and bounds new nodes. Production graph
admission must also bound edges/bytes and validate getters/prototypes according to policy;
a very wide aliased graph can exceed work limits without adding nodes. This is not a general
JavaScript clone. Result represents pure rejection; no Effect runtime is needed for the loop.

**Diagnostic:** “A caller-sized ownership traversal recurses without a stack/work bound. Use an
iterative budgeted owner and Result rejection; cycle detection alone does not bound depth.”

### P25 — A uniqueness precheck is treated as reservation [GUIDANCE]

Decision: Use database uniqueness and explicit conflict handling; prove concurrent write behavior.

Source-backed: several slug selectors check absence before a separate insert. Unique database
constraints may protect storage, but the write still needs conflict/retry semantics.

**Before**

```ts
if (!(await exists(slug))) return insert(slug);
```

**After**

```ts
// After P25
import { Data, Effect } from "effect";
import { SqlClient } from "effect/unstable/sql";

class Conflict extends Data.TaggedError("Conflict")<{}> {}

// PostgreSQL requires a unique constraint on articles.slug.
const create = (slug: string) =>
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;

    const rows = yield* sql<{ slug: string }>`
    INSERT INTO articles (slug) VALUES (${slug})
    ON CONFLICT (slug) DO NOTHING RETURNING slug
  `;

    const [created] = rows;

    return created === undefined ? yield* Effect.fail(new Conflict()) : created.slug;
  });
```

The database arbitrates the unique slug; only this exact ON CONFLICT target becomes Conflict.
Other SQL errors remain failures. This example chooses an explicit conflict result. Automatic
slug allocation may instead use
bounded retry with a newly selected candidate; repeating the same conflicting insert is not
a repair. Transactions alone do not guarantee the required uniqueness semantics. Gate two
concurrent inserts in tests and assert the documented conflict/retry result.

**Diagnostic:** “An absence check does not reserve identity. Use the unique-write owner and
typed conflict handling; apply Effect.retry only with a valid bounded retry strategy.”

### P26 — Broad recovery conflates unrelated failure classes [DEFERRED]

Decision: Do not extend production-cleanup lint for now; the proposed pattern is too narrow.
Keep the existing test-only rule. Selective recovery and Cause preservation remain owner/test obligations.

Source-backed: optional authentication catches token verification and database lookup together,
turning a database outage into anonymous access/401. Raw catch syntax is already restricted.

**Before**

```ts
try {
  const token = verifyToken(input);
  return await loadUser(token.subject);
} catch {
  return null;
}
```

**After**

```ts
// After P26
import { Data, Effect, Option } from "effect";

class InvalidToken extends Data.TaggedError("InvalidToken")<{}> {}

class DatabaseFailure extends Data.TaggedError("DatabaseFailure")<{}> {}

type User = { id: string };

declare const verifyAndLoad: (token: string) => Effect.Effect<User, InvalidToken | DatabaseFailure>;

const optionalUser = (token: string) =>
  verifyAndLoad(token).pipe(
    Effect.map(Option.some),
    Effect.catchTag("InvalidToken", () => Effect.succeed(Option.none<User>())),
  );
```

The adapter must classify failures honestly. DatabaseFailure and defects remain failures;
only invalid tokens become absence. Broad recovery may be legitimate at a documented host
boundary if original evidence and response policy are preserved.

**Diagnostic:** “Recovery collapses unrelated failures into one fallback. Use tagged errors and
Effect.catchTag for the recoverable case; preserve infrastructure failure and Cause evidence.”

## Lower-confidence or integration-only proposals

### P27 — Scheduler yielding is used as proof another fiber reached a point [MERGE → no-promise-microtask-barrier]

Decision: Consolidate synchronization guidance and shared helpers with the existing test-barrier policy; defer any new Effect recognizer pending an explicit scope decision.

Source-backed proof-quality risk; no flaky execution was demonstrated.

**Before**

```ts
yield * Effect.forkScoped(worker);
yield * Effect.yieldNow;
expect(started).toBe(true);
```

**After**

```ts
// After P27
import { Deferred, Effect } from "effect";

const exerciseWorker = Effect.scoped(
  Effect.gen(function* () {
    const started = yield* Deferred.make<void>();
    const release = yield* Deferred.make<void>();

    const worker = Effect.gen(function* () {
      yield* Deferred.succeed(started, undefined);
      yield* Deferred.await(release);
    });

    yield* Effect.forkScoped(worker);
    yield* Deferred.await(started);
    // Assertions about the reached point belong here.
    yield* Deferred.succeed(release, undefined);
  }),
);
```

Use TestClock for time behavior. Yielding itself is legitimate scheduler behavior; a lint
warning cannot prove a test relies on it as an acknowledgment. Require an explicit handshake
in configured concurrency proof helpers rather than banning every yield in tests.

**Diagnostic:** “A scheduler yield is not a readiness acknowledgment. Coordinate with Deferred
at the observed boundary; use TestClock for time-dependent assertions.”

### P28 — Nested membership scans create quadratic collection work [MERGE → unicorn/prefer-set-has]

Decision: Reuse the native rule first; keep uncovered variable-input cases as performance review guidance.

Source-backed algorithmic risk in older context-record comparison; not benchmarked. The newer
owner already avoids that membership scan.

**Before**

```ts
const containsAll = keys.every((key) => previousKeys.includes(key));
```

**After**

```ts
// After P28
const containsAll = (keys: string[], previousKeys: string[]) => {
  const previous = new Set(previousKeys);

  return keys.every((key) => previous.has(key));
};
```

This only establishes membership, not record equality; retain cardinality/value comparisons
where required. Small fixed vocabularies may not justify an extra Set. Effect HashSet is an
option for persistent collections or custom hashing/equality, not a mandatory replacement
for a local native Set.

**Diagnostic:** “Membership scans are nested over variable-sized collections. Build one Set
or use an appropriate Effect HashSet; preserve equality and duplicate semantics.”

### P29 — A shallow frozen publication retains a mutable payload alias [GUIDANCE]

Decision: Prove publication ownership through input/output mutation tests; the integrated producer preconditions are not yet established.

Integration obligation: direct evidence-port probing shows aliasing, but the port requires
already-owned input and the production actor/store assembly is not installed. Not a confirmed
integrated bug. Existing Object.freeze policy already rejects the surface syntax.

**Before**

```ts
const record = Object.freeze({ ...draft, store });
```

**After**

```ts
// After P29
type StoreCut = { revision: number; refs: string[] };

const copyStore = (store: StoreCut) => ({
  revision: store.revision,
  refs: [...store.refs],
});

const makeEvidence = (sequence: number, input: StoreCut) => {
  const store = copyStore(input);

  return { read: () => ({ sequence, store: copyStore(store) }) };
};
```

This finite-payload owner copies on ingress and each read, so neither input mutation nor
mutation of a returned snapshot changes its retained store. An existing public API must adapt
this ownership at its real publication boundary rather than silently changing its shape to a
read handle. Richer graphs need a reviewed copier that preserves opaque identities. Data
constructors/readonly types alone do not guarantee deep ownership. Test both mutation directions.

**Diagnostic:** “A shallow publication retains caller-owned data. Establish owned payloads
before publication and protect canonical storage from consumer mutation; freezing the shell is insufficient.”
