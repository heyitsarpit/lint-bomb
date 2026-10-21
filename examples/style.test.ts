import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "vite-plus/test";
import { Cause, Effect, Result, Schema } from "effect";
import { Quantity, defineSetting, readTextFile } from "./style.ts";

test("settings preserve the concrete codec and validate decoded defaults", () => {
  const setting = defineSetting(Schema.NumberFromString, 2);

  assert(Result.isSuccess(setting));
  assert.equal(Schema.encodeSync(setting.success.schema)(setting.success.defaultValue), "2");
  assert(Result.isFailure(defineSetting(Quantity, 0)));

  // @ts-expect-error Defaults must already use the decoded number representation.
  const invalidDefault = defineSetting(Schema.NumberFromString, "2");

  assert(Result.isFailure(invalidDefault));
});

test("the filesystem adapter reads real text and retains the foreign failure cause", async () => {
  const directory = mkdtempSync(join(tmpdir(), "lint-bomb-style-"));
  const path = join(directory, "message.txt");
  const text = "Checkout degraded\nNotify the on-call team";

  try {
    writeFileSync(path, text);

    assert.equal(await Effect.runPromise(readTextFile(path)), text);

    rmSync(path);

    const missing = await Effect.runPromise(Effect.result(readTextFile(path)));

    assert(Result.isFailure(missing));
    assert.equal(missing.failure.path, path);
    assert(Cause.isUnknownError(missing.failure.cause));
    assert(missing.failure.cause.cause instanceof Error);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
