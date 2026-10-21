// Behavior checks drive the same JSON workflow and real in-memory owner as the executable demo.
import assert from "node:assert/strict";
import { test } from "vite-plus/test";
import { Cause, Deferred, Effect, Exit, Fiber, Result, Schema } from "effect";
import { BookingLedger, bookWorkshop, encodeReceipt } from "./booking.ts";

// Controlled fixtures stay independent of the implementation's parser and pricing calculation.
const request = (requestId: string, seats: number, budgetCents: number) =>
  `{"requestId":"${requestId}","customerId":"alice","seats":${seats},"budgetCents":${budgetCents}}`;

test("invalid input and an unaffordable quote leave the owner unchanged", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const ledger = yield* BookingLedger;

      for (const input of [
        "{",
        request("negative", -1, 100_000),
        request("fraction", 1.5, 100_000),
        request("too-many", 5, 100_000),
        request("budget", 1, 0),
        request("extra", 1, 100_000).replace('"customerId"', '"unexpected":true,"customerId"'),
      ]) {
        const result = yield* Effect.result(bookWorkshop(input));

        assert(Result.isFailure(result));
        assert.equal(result.failure._tag, "InvalidBooking");
      }

      const unaffordable = yield* Effect.result(bookWorkshop(request("cheap", 2, 20_000)));

      assert(Result.isFailure(unaffordable));
      assert.equal(unaffordable.failure._tag, "BudgetExceeded");
      assert.deepEqual(yield* ledger.availability, { remaining: 5, bookings: 0 });
    }).pipe(Effect.provide(BookingLedger.layer)),
  );
});

test("cancellation before admission cannot reserve seats", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const ledger = yield* BookingLedger;

      const exit = yield* Effect.exit(
        Effect.interrupt.pipe(Effect.andThen(bookWorkshop(request("not-started", 2, 100_000)))),
      );

      assert(Exit.isFailure(exit));
      assert(Cause.hasInterrupts(exit.cause));
      assert.deepEqual(yield* ledger.availability, { remaining: 5, bookings: 0 });
    }).pipe(Effect.provide(BookingLedger.layer)),
  );
});

test("a receipt round-trips; an identical normalized request replays without consuming seats", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const ledger = yield* BookingLedger;
      const input = request("repeat", 2, 100_000);
      const first = yield* bookWorkshop(input);
      const replay = yield* bookWorkshop(input.replace('"seats"', '"note":null,"seats"'));
      const wire = yield* encodeReceipt(first);
      const parsed = yield* Schema.decodeEffect(Schema.fromJsonString(Schema.Unknown))(wire);

      assert.deepEqual(first, {
        requestId: "repeat",
        customerId: "alice",
        seats: 2,
        totalCents: 25_000,
      });
      assert.deepEqual(replay, first);
      assert.deepEqual(parsed, first);
      assert.deepEqual(yield* ledger.availability, { remaining: 3, bookings: 1 });
    }).pipe(Effect.provide(BookingLedger.layer)),
  );
});

test("changed request details conflict without replacing the original receipt", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const ledger = yield* BookingLedger;
      const first = yield* bookWorkshop(request("conflict", 2, 100_000));
      const changed = yield* Effect.result(bookWorkshop(request("conflict", 1, 100_000)));

      assert(Result.isFailure(changed));
      assert.equal(changed.failure._tag, "RequestConflict");
      assert.deepEqual(yield* bookWorkshop(request("conflict", 2, 100_000)), first);
      assert.deepEqual(yield* ledger.availability, { remaining: 3, bookings: 1 });
    }).pipe(Effect.provide(BookingLedger.layer)),
  );
});

test("competing reservations cannot oversell; concurrent duplicates consume seats once", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const ledger = yield* BookingLedger;

      const results = yield* Effect.forEach(
        [request("alice", 3, 100_000), request("bob", 3, 100_000)],
        (input) => Effect.result(bookWorkshop(input)),
        { concurrency: 2 },
      );

      assert.equal(results.filter(Result.isSuccess).length, 1);
      assert.equal(results.filter(Result.isFailure).length, 1);
      assert.deepEqual(yield* ledger.availability, { remaining: 2, bookings: 1 });

      const duplicates = yield* Effect.forEach(
        [request("shared", 2, 100_000), request("shared", 2, 100_000)],
        bookWorkshop,
        { concurrency: 2 },
      );

      assert.deepEqual(duplicates[0], duplicates[1]);
      assert.deepEqual(yield* ledger.availability, { remaining: 0, bookings: 2 });
    }).pipe(Effect.provide(BookingLedger.layer)),
  );
});

test("a full ledger rejects new IDs but retains replay evidence", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const ledger = yield* BookingLedger;
      const first = yield* bookWorkshop(request("first", 1, 100_000));

      yield* bookWorkshop(request("second", 1, 100_000));
      yield* bookWorkshop(request("third", 1, 100_000));

      const full = yield* Effect.result(bookWorkshop(request("fourth", 1, 100_000)));

      assert(Result.isFailure(full));
      assert.equal(full.failure._tag, "LedgerFull");
      assert.deepEqual(yield* bookWorkshop(request("first", 1, 100_000)), first);
      assert.deepEqual(yield* ledger.availability, { remaining: 2, bookings: 3 });
    }).pipe(Effect.provide(BookingLedger.layer)),
  );
});

test("cancellation after commitment preserves the receipt for a later retry", async () => {
  await Effect.runPromise(
    Effect.gen(function* () {
      const ledger = yield* BookingLedger;
      const committed = yield* Deferred.make();

      const worker = yield* Effect.forkScoped(
        Effect.gen(function* () {
          yield* bookWorkshop(request("cancelled", 2, 100_000));
          yield* Deferred.succeed(committed, undefined);
          yield* Effect.never;
        }),
      );

      yield* Deferred.await(committed);

      yield* Fiber.interrupt(worker);

      const exit = yield* Fiber.await(worker);

      assert(Exit.isFailure(exit));
      assert(Cause.hasInterrupts(exit.cause));
      assert.equal((yield* bookWorkshop(request("cancelled", 2, 100_000))).totalCents, 25_000);
      assert.deepEqual(yield* ledger.availability, { remaining: 3, bookings: 1 });
    }).pipe(Effect.scoped, Effect.provide(BookingLedger.layer)),
  );
});

test("independent Layer builds do not share workshop state", async () => {
  const observe = Effect.gen(function* () {
    const ledger = yield* BookingLedger;

    yield* bookWorkshop(request("isolated", 1, 100_000));

    return yield* ledger.availability;
  }).pipe(Effect.provide(BookingLedger.layer));

  assert.deepEqual(await Effect.runPromise(observe), { remaining: 4, bookings: 1 });
  assert.deepEqual(await Effect.runPromise(observe), { remaining: 4, bookings: 1 });
});
