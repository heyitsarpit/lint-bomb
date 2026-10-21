// A read-only carrier lookup is safe to repeat. A mutation would need a separate idempotency contract.
// The carrier adapter owns wire decoding; this module accepts its trusted domain values and errors.
import { Clock, Context, Data, Effect, Schedule } from "effect";

export class CarrierUnavailable extends Data.TaggedError("CarrierUnavailable")<{
  trackingId: string;
}> {}

export class ParcelNotFound extends Data.TaggedError("ParcelNotFound")<{
  trackingId: string;
}> {}

export class TrackingDeadline extends Data.TaggedError("TrackingDeadline")<{
  trackingId: string;
}> {}

export class ParcelStatus extends Data.Class<{
  trackingId: string;
  location: string;
}> {}

// Service is the foreign capability seam, not a second owner of retry counters or timers.
export class Carrier extends Context.Service<
  Carrier,
  {
    lookup: (
      trackingId: string,
    ) => Effect.Effect<ParcelStatus, CarrierUnavailable | ParcelNotFound>;
  }
>()("lint-bomb/examples/tracking/Carrier") {}

// Schedule.min selects the shorter delay: exponential backoff capped at 400ms.
// Both component schedules continue indefinitely; upTo bounds the combined policy to four retries.
// Schedule owns each execution's progress; reusing this value does not share mutable retry state.
const retryPolicy = Schedule.min([
  Schedule.exponential("100 millis"),
  Schedule.spaced("400 millis"),
]).pipe(Schedule.upTo({ times: 4 }));

export const trackParcel = Effect.fn("trackParcel")(function* (trackingId: string) {
  const carrier = yield* Carrier;

  // The deadline surrounds the WHOLE retry operation, including a hanging adapter and backoff.
  // A Schedule elapsed-time bound alone cannot interrupt a lookup that never completes.
  const status = yield* carrier.lookup(trackingId).pipe(
    Effect.retry({
      schedule: retryPolicy,
      while: (error) => error._tag === "CarrierUnavailable",
    }),
    Effect.timeoutOrElse({
      duration: "2 seconds",
      orElse: () => Effect.fail(new TrackingDeadline({ trackingId })),
    }),
  );

  // Read injectable time only after success; do not capture Date.now() at module construction.
  const observedAt = yield* Clock.currentTimeMillis;

  return { status, observedAt };
});
