import { test } from "node:test";
import assert from "node:assert/strict";
import { estimatedPickupDate, estimatedShipDate } from "./ready-date";
import { vancouverToEpoch } from "./deadline";

const at = (local: string) => new Date(vancouverToEpoch(local));
const ship = (local: string) => estimatedShipDate(at(local)).toISOString().slice(0, 10);
const pickup = (local: string) => estimatedPickupDate(at(local)).toISOString().slice(0, 10);

test("ships in 1–3 business days", () => {
  assert.equal(ship("2027-01-11 10:00"), "2027-01-14"); // Mon → Thu
  assert.equal(ship("2027-01-15 10:00"), "2027-01-20"); // Fri → Wed
  assert.equal(ship("2027-01-16 10:00"), "2027-01-20"); // Sat → Wed
});

test("Dec 2026 pickup days: Mon, Tue, Fri, Sat, Sun", () => {
  assert.equal(pickup("2026-12-07 10:00"), "2026-12-11"); // Mon → Thu → Fri
});

test("from Jan 2027 pickup days: Mon – Sat (closed Sunday)", () => {
  assert.equal(pickup("2027-01-11 10:00"), "2027-01-14"); // Mon → Thu
  assert.equal(pickup("2027-01-13 10:00"), "2027-01-18"); // Wed → Mon
  assert.equal(pickup("2027-01-14 10:00"), "2027-01-19"); // Thu → Tue
});

test("holiday cut-off: order by Thu Dec 17 to ship / pick up Tue Dec 22", () => {
  assert.equal(ship("2026-12-17 23:00"), "2026-12-22");
  assert.equal(pickup("2026-12-17 23:00"), "2026-12-22");
  assert.equal(ship("2026-12-18 09:00"), "2026-12-28"); // Dec 23–27 closed
  assert.equal(pickup("2026-12-18 09:00"), "2026-12-28");
  assert.equal(ship("2026-12-30 09:00"), "2027-01-05"); // Jan 1–3 closed
});
