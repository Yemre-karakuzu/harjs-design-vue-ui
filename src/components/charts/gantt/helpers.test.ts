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

test("day snap shifts whole days and leaves the clock alone", () => {
  // 5 Ocak 2026 pazartesi; görev günün başından 7 Ocak'ın sonuna kadar sürer
  const base = {
    start: new Date(2026, 0, 5),
    end: new Date(2026, 0, 7, 23, 59),
    snap: "day" as const,
    minDurationMs: 15 * 60_000,
  };
  const drop = (mode: "move" | "resize-start" | "resize-end", days: number, from = base) =>
    resolveDraggedRange({ ...from, mode, deltaMs: days * 24 * HOUR });

  assert.deepEqual(drop("move", 1.2), { start: new Date(2026, 0, 6), end: new Date(2026, 0, 8, 23, 59) });
  assert.deepEqual(drop("move", 0.3), { start: base.start, end: base.end });
  assert.deepEqual(drop("resize-end", 1), { start: base.start, end: new Date(2026, 0, 8, 23, 59) });
  assert.deepEqual(drop("resize-start", 1), { start: new Date(2026, 0, 6), end: base.end });

  // Hafta sonu: başlangıç pazartesiye, bitiş cumaya gider
  assert.deepEqual(drop("move", 5), { start: new Date(2026, 0, 12), end: new Date(2026, 0, 14, 23, 59) });
  assert.deepEqual(drop("resize-end", 3), { start: base.start, end: new Date(2026, 0, 9, 23, 59) });

  // Gece yarısında biten görev cumartesi 00:00'a uzayabilir
  const midnight = { ...base, end: new Date(2026, 0, 8) };
  assert.deepEqual(drop("resize-end", 2, midnight), { start: base.start, end: new Date(2026, 0, 10) });

  // Kenarlar birbirini geçmez
  assert.deepEqual(drop("resize-end", -10), { start: base.start, end: new Date(2026, 0, 5, 23, 59) });
  assert.deepEqual(drop("resize-start", 10), { start: new Date(2026, 0, 7), end: base.end });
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
