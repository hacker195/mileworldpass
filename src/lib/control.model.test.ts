import { describe, it as test } from "node:test";
import assert from "node:assert/strict";
import { buildVisitRows } from "./control.model";
import { EVENT_START, EVENT_TIME } from "./event";

describe("Invitation visit rules", () => {
  test("ranking preserves each guest's count and last visit", () => {
    const rows = buildVisitRows(["Sofia", "Lucas"], [
      { guest_name: "Sofia", visits: 5, last_visit: "2026-11-20T18:40:00-03:00" },
      { guest_name: "Lucas", visits: 1, last_visit: "2026-11-20T17:00:00-03:00" },
    ]);
    assert.deepEqual(rows[0], { name: "Sofia", visits: 5, lastVisit: "2026-11-20T18:40:00-03:00" });
    assert.equal(rows.reduce((sum, row) => sum + row.visits, 0), 6);
  });
  test("pending includes guests with no recorded visits", () => {
    const rows = buildVisitRows(["Sofia", "Lucas"], [{ guest_name: "Sofia", visits: 5, last_visit: "2026-11-20T18:40:00-03:00" }]);
    assert.deepEqual(rows.filter((row) => row.visits === 0), [{ name: "Lucas", visits: 0, lastVisit: null }]);
    assert.equal(rows.filter((row) => row.visits > 0).length, 1);
    assert.equal(rows.length, 2);
  });
  test("event starts at 20:00 Paraguay time", () => {
    assert.equal(EVENT_TIME, "20:00 hs");
    assert.equal(new Date(EVENT_START).toISOString(), "2027-01-01T23:00:00.000Z");
  });
});