import { Context, Data, Effect, FileSystem, Layer, Schema } from "effect";
import type { PlatformError } from "effect/PlatformError";

export class AnnouncementUnavailable extends Data.TaggedError("AnnouncementUnavailable")<{
  cause: PlatformError;
}> {}

// The contract is a capability to read wire text, not a promise that the content is valid.
// Memory is useful for embedded configuration/tests; files support deployment-managed content.
export class AnnouncementSource extends Context.Service<
  AnnouncementSource,
  { read: Effect.Effect<string, AnnouncementUnavailable> }
>()("lint-bomb/examples/announcements/AnnouncementSource") {}

// Named implementations each expose .layer; consumers only depend on AnnouncementSource.
export const AnnouncementMemory = {
  layer: (text: string) => Layer.succeed(AnnouncementSource)({ read: Effect.succeed(text) }),
};

export const AnnouncementFile = {
  // Capture the capability, not file contents: each read observes the current file.
  // FileSystem remains a construction requirement until the application provides its Layer.
  layer: (path: string) =>
    Layer.effect(
      AnnouncementSource,
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem;

        return AnnouncementSource.of({
          read: fs
            .readFileString(path)
            .pipe(Effect.mapError((cause) => new AnnouncementUnavailable({ cause }))),
        });
      }),
    ),
};

const Announcement = Schema.Struct({
  title: Schema.NonEmptyString.check(Schema.isMaxLength(80)),
  message: Schema.NonEmptyString.check(Schema.isMaxLength(500)),
});

const decodeAnnouncement = Schema.decodeEffect(Schema.fromJsonString(Announcement), {
  onExcessProperty: "error",
});

// The consumer only requires AnnouncementSource. It cannot select or inspect an implementation.
// Schema establishes content validity once, after either source crosses the wire boundary.
export const announcementBanner = Effect.fn("announcementBanner")(function* () {
  const source = yield* AnnouncementSource;
  const text = yield* source.read;
  const announcement = yield* decodeAnnouncement(text);

  return `${announcement.title}: ${announcement.message}`;
});
