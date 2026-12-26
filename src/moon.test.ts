import { expect, test } from "bun:test";
import { moonPhase } from "./moon";

// Published instants (UTC). An hour of the 29.5-day cycle is about 0.0014.
test.each([
  ["2026-02-17T12:01Z", 0],
  ["2026-03-03T11:38Z", 0.5],
  ["2026-08-12T17:37Z", 0],
  ["2026-08-28T04:18Z", 0.5],
])("matches the published phase at %s", (instant, expected) => {
  const error = moonPhase(new Date(instant)) - expected;
  expect(Math.abs(error - Math.round(error))).toBeLessThan(0.0014);
});
