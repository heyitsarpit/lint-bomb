// Run: nub run demo. Verify: nub run check:demo.
//
// COMPOSITION: name concerns, then connect them through values with established meaning.
// JSON -> BookingRequest (valid fields) -> BookingQuote (affordable) -> BookingReceipt (committed).
// Parsing knows wire rules, pricing knows price policy, and the ledger owns changing state.
// Each boundary exposes its result, failures, and dependencies; ordering stays in bookWorkshop.
// A protocol is shared unchanged unless its meaning changes; layers do not each need a new DTO.
//
// CORRECTNESS: value validity belongs at construction; changing-state facts belong to their owner.
// One ledger owns the invariant: remaining seats + seats in retained receipts = five.
// It also owns: nonnegative availability, at most three receipts, and no duplicate debit.
// Every rejected transition leaves both seat availability and receipts unchanged.
// Ref.modify publishes the debit and receipt together; typed errors describe rejected transitions.
//
// COVERAGE: admission, pure policy, atomic ownership, retry identity, bounded retention,
// error translation, exhaustive presentation, bounded concurrent calls, and isolated Layer builds.
// Behavior checks cover rejection, replay, competition, and cancellation before/after commitment.
//
// NOT COVERED:
// - Durable storage, restart recovery, distributed transactions, payments, or outbox reconciliation.
// - HTTP/authentication, transport byte limits, or admission limits for an unbounded caller population.
// - Resource acquisition/finalizers, cleanup failure, long-lived host runtimes, or background workers.
// - Time/retry schedules, queues/backpressure, streams, caching, or dynamic dependency graphs.
// - Branded IDs, relational schema filters, schema-owned variants, or configuration/secrets.
// This is an in-memory owner for one fixed-price workshop; its retry guarantee lasts one Layer build.
// Trusted internal protocols are not security capabilities; Data constructors do not validate them.
import { NodeRuntime } from "@effect/platform-node";
import { Context, Data, Effect, HashMap, Layer, Option, Ref, Result, Schema, Tuple } from "effect";

// CONCERN: admission. Schema validates the earliest facts the boundary can establish.
// Struct/check carry field and numeric bounds inward, so pricing does not repeat those checks.
// OptionFromOptionalNullOr normalizes equivalent absence forms into one domain representation.
// Availability is deliberately absent here: another booking can change it before reservation.
const BookingRequest = Schema.Struct({
  requestId: Schema.NonEmptyString.check(Schema.isMaxLength(80)),
  customerId: Schema.NonEmptyString.check(Schema.isMaxLength(80)),
  seats: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 4 })),
  budgetCents: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 100_000 })),
  note: Schema.OptionFromOptionalNullOr(Schema.String.check(Schema.isMaxLength(200))),
});

type BookingRequest = typeof BookingRequest.Type;

// PROTOCOL: a receipt means reservation committed, not merely that the request was affordable.
// Schema owns its wire representation; the ledger's transition establishes the commitment fact.
const BookingReceipt = Schema.Struct({
  requestId: Schema.NonEmptyString,
  customerId: Schema.NonEmptyString,
  seats: Schema.Int,
  totalCents: Schema.Int,
});

type BookingReceipt = typeof BookingReceipt.Type;

// fromJsonString composes syntax and payload admission; one parser reports either failure.
// Reject excess fields deliberately. Keep the reusable parser outside the per-request workflow.
const decodeBooking = Schema.decodeEffect(Schema.fromJsonString(BookingRequest), {
  onExcessProperty: "error",
});

export const encodeReceipt = Schema.encodeEffect(Schema.fromJsonString(BookingReceipt));

// RETRY IDENTITY: compare admitted domain values, including normalized notes and budget.
// toType removes wire transformations; toEquivalence derives comparison from the same contract.
// The receipt alone lacks facts needed to detect changed requests, so retain the original quote.
const sameRequest = Schema.toEquivalence(Schema.toType(BookingRequest));

// FAILURE CONTRACT: Data.TaggedError gives expected failures stable tags and useful recovery fields.
// These errors stay inside the process; no serialized error schema is needed.
// InvalidBooking retains the structured parser cause instead of destroying diagnostic evidence.
export class InvalidBooking extends Data.TaggedError("InvalidBooking")<{
  cause: Schema.SchemaError;
}> {}

export class BudgetExceeded extends Data.TaggedError("BudgetExceeded")<{
  requiredCents: number;
  budgetCents: number;
}> {}

export class SoldOut extends Data.TaggedError("SoldOut")<{
  requested: number;
  remaining: number;
}> {}

export class RequestConflict extends Data.TaggedError("RequestConflict")<{
  requestId: string;
}> {}

export class LedgerFull extends Data.TaggedError("LedgerFull")<{
  limit: number;
}> {}

// ESTABLISHED FACT: quoteBooking accepted the current fixed price within this request's budget.
// Preserve the admitted request unchanged; adding a price changes meaning and justifies a quote.
// Data.Class is a trusted value container. Its constructor itself does not enforce affordability.
class BookingQuote extends Data.Class<{
  request: BookingRequest;
  totalCents: number;
}> {}

// CONCERN: pricing policy. It needs no state, I/O, or injected capability, so use a plain function.
// Result preserves an expected refusal as data; the caller chooses how to compose it with execution.
// Input bounds make multiplication safe: at most four seats, priced at 12,500 cents each.
const quoteBooking = (request: BookingRequest) => {
  const totalCents = request.seats * 12_500;

  if (totalCents > request.budgetCents) {
    return Result.fail(
      new BudgetExceeded({ requiredCents: totalCents, budgetCents: request.budgetCents }),
    );
  }

  return Result.succeed(new BookingQuote({ request, totalCents }));
};

type ReservationFailure = SoldOut | RequestConflict | LedgerFull;

type LedgerState = {
  remaining: number;
  bookings: HashMap.HashMap<string, { quote: BookingQuote; receipt: BookingReceipt }>;
};

// A pure transition keeps reservation policy readable. Only the owner calls it, inside Ref.modify.
const decideReservation = (current: LedgerState, quote: BookingQuote) => {
  const previous = HashMap.get(current.bookings, quote.request.requestId);

  // Replays precede capacity checks: a full ledger must still honor an existing receipt.
  // Option distinguishes a missing identity; it does not confuse absence with lookup failure.
  if (Option.isSome(previous)) {
    const result = sameRequest(previous.value.quote.request, quote.request)
      ? Result.succeed(previous.value.receipt)
      : Result.fail(new RequestConflict({ requestId: quote.request.requestId }));

    return Tuple.make(result, current);
  }

  if (HashMap.size(current.bookings) >= 3) {
    return Tuple.make(Result.fail(new LedgerFull({ limit: 3 })), current);
  }

  // RECHECK AT USE: only the atomic owner can establish current seat availability.
  if (quote.request.seats > current.remaining) {
    return Tuple.make(
      Result.fail(
        new SoldOut({
          requested: quote.request.seats,
          remaining: current.remaining,
        }),
      ),
      current,
    );
  }

  const receipt = BookingReceipt.make({
    requestId: quote.request.requestId,
    customerId: quote.request.customerId,
    seats: quote.request.seats,
    totalCents: quote.totalCents,
  });

  // PUBLICATION: observers cannot see a seat debit without its retry receipt, or vice versa.
  // Tuple expresses Ref.modify's result/next-state protocol; all refusal paths keep current.
  // No external effects belong here: local atomicity cannot make payment or email atomic.
  return Tuple.make(Result.succeed(receipt), {
    remaining: current.remaining - receipt.seats,
    bookings: HashMap.set(current.bookings, receipt.requestId, { quote, receipt }),
  });
};

// OWNER: availability and retry evidence must change together, so give them one service and one Ref.
// Context.Service exposes domain operations and an explicit dependency, not the private state cell.
// Layer.effect allocates a fresh owner when built; importing the module allocates no application state.
// HashMap supports keyed lookup and persistent updates without leaking a mutable registry.
// It is not inherently bounded: the explicit three-receipt admission check supplies that guarantee.
// Retention policy rejects new IDs rather than evicting evidence and weakening retry guarantees.
export class BookingLedger extends Context.Service<
  BookingLedger,
  {
    reserve: (quote: BookingQuote) => Effect.Effect<BookingReceipt, ReservationFailure>;
    availability: Effect.Effect<{ remaining: number; bookings: number }>;
  }
>()("demo/BookingLedger") {
  static layer = Layer.effect(
    this,
    Effect.gen(function* () {
      const state = yield* Ref.make<LedgerState>({ remaining: 5, bookings: HashMap.empty() });

      return BookingLedger.of({
        reserve: (quote) =>
          Ref.modify<LedgerState, Result.Result<BookingReceipt, ReservationFailure>>(
            state,
            (current) => decideReservation(current, quote),
          ).pipe(Effect.flatMap(Effect.fromResult)),
        // Publish derived observations, not the Ref or registry; callers cannot perform half-updates.
        availability: Ref.get(state).pipe(
          Effect.map(({ remaining, bookings }) => ({
            remaining,
            bookings: HashMap.size(bookings),
          })),
        ),
      });
    }),
  );
}

// COMPOSITE CONTRACT: JSON -> Receipt; fails with admission, budget, or reservation errors;
// requires BookingLedger. Callers need not coordinate parsing, pricing, and mutation themselves.
// Effect.fn composes execution and names the trace span; fromResult lifts only the pure decision.
// mapError translates parser vocabulary into this workflow's vocabulary while retaining the cause.
// A failure before reservation changes nothing. After commitment, retry the identical request ID.
// Cancellation cannot split Ref.modify, but it can prevent a caller from observing a committed receipt.
export const bookWorkshop = Effect.fn("bookWorkshop")(function* (json: string) {
  const request = yield* decodeBooking(json).pipe(
    Effect.mapError((cause) => new InvalidBooking({ cause })),
  );

  const quote = yield* Effect.fromResult(quoteBooking(request));
  const ledger = yield* BookingLedger;

  return yield* ledger.reserve(quote);
});

// PRESENTATION PROTOCOL: confirmed and rejected carry different facts, so use closed Data variants.
// These are trusted host values; Schema already owns the serialized receipt contract.
// TaggedEnum/$match require explicit handling of every case without synchronized status flags.
type BookingOutcome = Data.TaggedEnum<{
  Confirmed: { receipt: BookingReceipt };
  Rejected: { message: string };
}>;

const BookingOutcome = Data.taggedEnum<BookingOutcome>();

// At the host boundary, turn understood business failures into displayable outcomes.
// catchTags handles only named expected errors; defects and interruption retain their meaning.
const submitBooking = (json: string) =>
  bookWorkshop(json).pipe(
    Effect.map((receipt) => BookingOutcome.Confirmed({ receipt })),
    Effect.catchTags({
      InvalidBooking: ({ cause }) =>
        Effect.succeed(BookingOutcome.Rejected({ message: cause.message })),
      BudgetExceeded: ({ requiredCents }) =>
        Effect.succeed(
          BookingOutcome.Rejected({
            message: `Budget must cover ${requiredCents} cents`,
          }),
        ),
      SoldOut: ({ remaining }) =>
        Effect.succeed(
          BookingOutcome.Rejected({
            message: `Only ${remaining} seats remain`,
          }),
        ),
      RequestConflict: ({ requestId }) =>
        Effect.succeed(
          BookingOutcome.Rejected({
            message: `Request ${requestId} was already used for different booking details`,
          }),
        ),
      LedgerFull: () =>
        Effect.succeed(BookingOutcome.Rejected({ message: "Booking ledger is full" })),
    }),
  );

// The host encodes successful receipts; expected rejections become human-readable messages here.
const displayOutcome = BookingOutcome.$match({
  Confirmed: ({ receipt }) =>
    encodeReceipt(receipt).pipe(Effect.map((json) => `Confirmed: ${json}`)),
  Rejected: ({ message }) => Effect.succeed(`Rejected: ${message}`),
});

// COMPOSITION ROOT: provide the Layer once so every booking in this run shares the same owner.
export const runDemo = Effect.gen(function* () {
  const firstRequest = `{"requestId":"booking-1","customerId":"alice","seats":3,"budgetCents":40000}`;
  const competingRequest = `{"requestId":"booking-2","customerId":"bob","seats":3,"budgetCents":40000}`;

  // CONCURRENCY POLICY: forEach bounds this batch to two calls and preserves input result order.
  // It does not enforce seat availability; the service does. Either contender may win.
  const outcomes = yield* Effect.forEach([firstRequest, competingRequest], submitBooking, {
    concurrency: 2,
  });

  for (const outcome of outcomes) {
    const message = yield* displayOutcome(outcome);

    yield* Effect.logInfo(message);
  }

  // Each contender retries the same request; only the winner has a retained receipt to replay.
  for (const request of [firstRequest, competingRequest]) {
    const outcome = yield* submitBooking(request);
    const message = yield* displayOutcome(outcome);

    yield* Effect.logInfo(`Retry: ${message}`);
  }

  const overBudget = yield* submitBooking(
    `{"requestId":"booking-3","customerId":"carol","seats":1,"budgetCents":100}`,
  );

  const ledger = yield* BookingLedger;

  yield* Effect.logInfo(yield* displayOutcome(overBudget));
  yield* Effect.logInfo(yield* ledger.availability);
}).pipe(Effect.provide(BookingLedger.layer));

// HOST OWNERSHIP: NodeRuntime runs the assembled Effect at the process edge, never inside a service.
// Importing this file for behavior checks does not run the program.
if (import.meta.main) {
  NodeRuntime.runMain(runDemo);
}
