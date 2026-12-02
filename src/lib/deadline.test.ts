import { test } from "node:test";
import assert from "node:assert/strict";
import { activeDeadline, vancouverToEpoch, windows } from "./deadline";
import { ORDER_DEADLINES } from "../config/deadlines";

test("Vancouver time converts with the real offset", () => {
  assert.equal(
    new Date(vancouverToEpoch("2026-12-13 23:59")).toISOString(),
    "2026-12-14T06:59:00.000Z",
  );
});

test("a deadline shows inside its window and disappears after", () => {
  const list = windows([
    { id: "x", start: "2026-12-03 00:00", end: "2026-12-13 23:59", title: "t", detail: "d" },
  ]);
  assert.equal(activeDeadline(vancouverToEpoch("2026-12-02 23:00"), list), null);
  assert.equal(activeDeadline(vancouverToEpoch("2026-12-13 23:59") + 30_000, list)?.id, "x");
  assert.equal(activeDeadline(vancouverToEpoch("2026-12-14 00:00"), list), null);
});

test("every configured deadline has valid times", () => {
  for (const w of windows(ORDER_DEADLINES)) assert.ok(w.endMs > w.startMs, w.id);
});
