import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildTaskTreeRows,
  collectCollapsedIds,
  resolveDraggedRange,
  resolveGanttLanguage,
  restoreSchedule,
  toLocaleTag,
} from "./helpers.ts";

const at = (value: string) => new Date(`2026-10-${value}:00`);
const drag = { start: at("01T09:10"), end: at("01T11:00"), snap: "30min" as const, minDurationMs: 900_000 };
const HOUR = 3_600_000;

test("toLocaleTag maps short language codes", () => {
  assert.equal(toLocaleTag(), "tr-TR");
  assert.equal(toLocaleTag("tr"), "tr-TR");
  assert.equal(toLocaleTag("TR"), "tr-TR");
  assert.equal(toLocaleTag("tr-TR"), "tr-TR");
  assert.equal(toLocaleTag("tr_TR"), "tr-TR");
  assert.equal(toLocaleTag("en"), "en-US");
  assert.equal(toLocaleTag("en-GB"), "en-GB");
});

test("resolveGanttLanguage keeps Turkish tags on the tr dictionary", () => {
  assert.equal(resolveGanttLanguage(), "tr");
  assert.equal(resolveGanttLanguage("tr"), "tr");
  assert.equal(resolveGanttLanguage("tr-TR"), "tr");
  assert.equal(resolveGanttLanguage("TR"), "tr");
  assert.equal(resolveGanttLanguage("en"), "en");
  assert.equal(resolveGanttLanguage("en-US"), "en");
});

test("collectCollapsedIds lets the user open a row that starts collapsed", () => {
  const tasks = [
    { id: 1, name: "Order", start: "2026-10-01", end: "2026-10-02", collapsed: true },
    { id: 2, parentId: 1, name: "Cut", start: "2026-10-01", end: "2026-10-02" },
  ];
  const rows = (toggled: string[], open: string[] = []) =>
    buildTaskTreeRows(tasks, collectCollapsedIds(tasks, new Set(toggled), new Set(open))).length;

  assert.equal(rows([]), 1);
  assert.equal(rows(["1"]), 2);
  assert.equal(rows([], ["1"]), 2);
});

test("resolveDraggedRange snaps only the dragged edge", () => {
  const calendar = { workingDays: [0, 1, 2, 3, 4, 5, 6], shifts: [{ start: "00:00", end: "24:00" }] };
  const end = resolveDraggedRange({ ...drag, calendar, mode: "resize-end", deltaMs: HOUR });
  assert.deepEqual(end, { start: drag.start, end: at("01T12:00") });

  const start = resolveDraggedRange({ ...drag, calendar, mode: "resize-start", deltaMs: 5 * HOUR });
  assert.deepEqual(start, { start: at("01T10:45"), end: drag.end });

  const move = resolveDraggedRange({ ...drag, calendar, mode: "move", deltaMs: HOUR });
  assert.deepEqual(move, { start: at("01T10:00"), end: at("01T11:50") });
});

test("resolveDraggedRange keeps a milestone without duration", () => {
  const move = resolveDraggedRange({ ...drag, end: drag.start, mode: "move", deltaMs: HOUR });
  assert.equal(move.start.getTime(), move.end.getTime());
});

test("moving a task keeps its duration across days off", () => {
  // 1 Ocak 2026 perşembe
  const base = {
    start: new Date(2026, 0, 1, 11),
    end: new Date(2026, 0, 2, 11),
    snap: "15min" as const,
    minDurationMs: 15 * 60_000,
  };

  const starts = [1, 2, 3, 4].map((days) => {
    const range = resolveDraggedRange({ ...base, mode: "move", deltaMs: days * 24 * HOUR });
    assert.equal(range.end.getTime() - range.start.getTime(), 24 * HOUR);
    return range.start.getDate();
  });
  assert.deepEqual(starts, [2, 5, 5, 5]);
});

test("restoreSchedule keeps new tasks and other fields", () => {
  const before = [{ id: 1, name: "Old", start: "2026-10-01", end: "2026-10-02" }];
  const current = [
    { id: 1, name: "Renamed", start: "2026-10-03", end: "2026-10-04" },
    { id: 2, name: "New", start: "2026-10-01", end: "2026-10-02" },
  ];
  const restored = restoreSchedule(current, before);

  assert.equal(restored[0].name, "Renamed");
  assert.equal(restored[0].start, "2026-10-01");
  assert.equal(restored[1], current[1]);
});
