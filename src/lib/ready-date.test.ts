import { test } from "node:test";
import assert from "node:assert/strict";
import { estimatedReadyFriday } from "./ready-date";
import { vancouverToEpoch } from "./deadline";

const ready = (local: string) =>
  estimatedReadyFriday(new Date(vancouverToEpoch(local))).toISOString().slice(0, 10);

test("normal weeks keep the Sunday cut-off rule", () => {
  assert.equal(ready("2026-12-05 12:00"), "2026-12-11"); // Sat → coming Friday
  assert.equal(ready("2026-12-13 23:59"), "2026-12-18"); // last order before the holidays
});

test("Plamod holiday closures push orders to Fri, Jan 8", () => {
  assert.equal(ready("2026-12-14 00:00"), "2027-01-08"); // Fri Dec 25 closed, Fri Jan 1 closed
  assert.equal(ready("2026-12-24 10:00"), "2027-01-08");
  assert.equal(ready("2027-01-03 23:59"), "2027-01-08");
  assert.equal(ready("2027-01-04 09:00"), "2027-01-15"); // back to normal
});
