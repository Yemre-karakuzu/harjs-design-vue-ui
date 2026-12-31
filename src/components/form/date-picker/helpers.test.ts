import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clampMoment,
  emptyMoment,
  formatMoment,
  getEndTimeMinConstraint,
  isDayBefore,
  isEndBeforeStart,
  isIncompleteYear,
  isSameCalendarDay,
  isTimeBefore,
  parseMoment,
  shouldDisableEndHour,
  shouldDisableEndMinute,
  shortcutRange,
  toLocalValue,
} from "./helpers.ts";

test("isDayBefore: earlier calendar day", () => {
  assert.equal(isDayBefore({ year: 2026, month: 0, day: 10 }, { year: 2026, month: 0, day: 11 }), true);
  assert.equal(isDayBefore({ year: 2026, month: 0, day: 11 }, { year: 2026, month: 0, day: 11 }), false);
  assert.equal(isDayBefore({ year: 2026, month: 0, day: 12 }, { year: 2026, month: 0, day: 11 }), false);
});

test("isSameCalendarDay", () => {
  assert.equal(isSameCalendarDay({ year: 2026, month: 5, day: 1 }, { year: 2026, month: 5, day: 1 }), true);
  assert.equal(isSameCalendarDay({ year: 2026, month: 5, day: 1 }, { year: 2026, month: 5, day: 2 }), false);
});

test("isTimeBefore", () => {
  assert.equal(isTimeBefore({ hours: 9, minutes: 0 }, { hours: 9, minutes: 30 }), true);
  assert.equal(isTimeBefore({ hours: 9, minutes: 30 }, { hours: 9, minutes: 30 }), false);
  assert.equal(isTimeBefore({ hours: 10, minutes: 0 }, { hours: 9, minutes: 30 }), false);
});

test("shouldDisableEndHour / shouldDisableEndMinute under constraint", () => {
  const min = { hours: 14, minutes: 15 };
  assert.equal(shouldDisableEndHour(13, min), true);
  assert.equal(shouldDisableEndHour(14, min), false);
  assert.equal(shouldDisableEndHour(15, min), false);
  assert.equal(shouldDisableEndHour(13, null), false);

  assert.equal(shouldDisableEndMinute(10, 14, min), true);
  assert.equal(shouldDisableEndMinute(15, 14, min), false);
  assert.equal(shouldDisableEndMinute(0, 15, min), false);
  assert.equal(shouldDisableEndMinute(0, 13, min), true);
  assert.equal(shouldDisableEndMinute(10, 14, null), false);
});

test("getEndTimeMinConstraint: clock-only and same-day datetime", () => {
  const startTime = { hours: 8, minutes: 0 };
  const startDay = { year: 2026, month: 2, day: 10 };
  const sameEnd = { year: 2026, month: 2, day: 10 };
  const laterEnd = { year: 2026, month: 2, day: 11 };

  assert.deepEqual(getEndTimeMinConstraint({ isOnlyClock: true, startDay: null, endDay: null, startTime }), startTime);
  assert.deepEqual(getEndTimeMinConstraint({ isOnlyClock: false, startDay, endDay: sameEnd, startTime }), startTime);
  assert.equal(getEndTimeMinConstraint({ isOnlyClock: false, startDay, endDay: laterEnd, startTime }), null);
  assert.equal(getEndTimeMinConstraint({ isOnlyClock: false, startDay, endDay: null, startTime }), null);
});

test("isEndBeforeStart: date-only vs with time", () => {
  const start = { year: 2026, month: 0, day: 10, hours: 12, minutes: 0 };
  const sameDayEarlier = { year: 2026, month: 0, day: 10, hours: 9, minutes: 0 };
  const earlierDay = { year: 2026, month: 0, day: 9, hours: 23, minutes: 0 };
  const laterDay = { year: 2026, month: 0, day: 11, hours: 0, minutes: 0 };

  assert.equal(isEndBeforeStart(earlierDay, start, false), true);
  assert.equal(isEndBeforeStart(sameDayEarlier, start, false), false);
  assert.equal(isEndBeforeStart(sameDayEarlier, start, true), true);
  assert.equal(isEndBeforeStart(laterDay, start, true), false);
  assert.equal(isEndBeforeStart(start, start, true), false);
});

test("isIncompleteYear: yıl dört haneye ulaşana kadar true", () => {
  for (const value of ["0002-10-11", "0020-10-11", "0202-10-11", "0020-10-11T09:30"]) {
    assert.equal(isIncompleteYear(value), true);
  }

  for (const value of ["2025-10-11", "1925-10-11", "2025-10-11T09:30", ""]) {
    assert.equal(isIncompleteYear(value), false);
  }
});

const DATE_MODE = { isClock: false, isOnlyClock: false };
const CLOCK_MODE = { isClock: true, isOnlyClock: false };
const TIME_MODE = { isClock: true, isOnlyClock: true };
const at = (day: number | null, hours = 0, minutes = 0) => ({ year: 2025, month: 2, day, hours, minutes });

/** Testi verilen saat diliminde çalıştırır; sonuç testin koştuğu makineye bağlı kalmaz. */
const inZone = (zone: string, run: () => void) => {
  const previous = process.env.TZ;
  process.env.TZ = zone;
  try {
    run();
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
};

test("saatli değer seçilen yerel saatin gerçek anıdır", () => {
  const cases = [
    ["Europe/Istanbul", "2025-03-14T14:05:00.000Z"],
    ["UTC", "2025-03-14T17:05:00.000Z"],
    ["America/New_York", "2025-03-14T21:05:00.000Z"],
  ] as const;

  for (const [zone, iso] of cases) {
    inZone(zone, () => {
      assert.equal(formatMoment(at(14, 17, 5), CLOCK_MODE), iso);
      assert.equal(new Date(iso).getHours(), 17);
      assert.deepEqual(parseMoment(iso, CLOCK_MODE), at(14, 17, 5));
    });
  }
});

test("saatli değer yerel saatte ertesi güne geçebilir", () => {
  inZone("Europe/Istanbul", () => {
    assert.deepEqual(parseMoment("2025-03-14T22:30:00.000Z", CLOCK_MODE), at(15, 1, 30));
    assert.equal(formatMoment(at(15, 1, 30), CLOCK_MODE), "2025-03-14T22:30:00.000Z");
  });
});

test("toLocalValue yalnız saat dilimi taşıyan saatli değeri çevirir", () => {
  inZone("Europe/Istanbul", () => {
    assert.equal(toLocalValue("2025-03-14T14:00:00.000Z", CLOCK_MODE), "2025-03-14T17:00");
    assert.equal(toLocalValue("2025-03-14T14:00+00:00", CLOCK_MODE), "2025-03-14T17:00");
    assert.equal(toLocalValue("2025-03-14T17:00:00", CLOCK_MODE), "2025-03-14T17:00:00");
    assert.equal(toLocalValue("2025-03-14", CLOCK_MODE), "2025-03-14");
    assert.equal(toLocalValue("2025-13-40T25:00Z", CLOCK_MODE), "2025-13-40T25:00Z");
    assert.equal(toLocalValue("2025-03-14T00:00:00.000Z", DATE_MODE), "2025-03-14T00:00:00.000Z");
    assert.equal(toLocalValue("07:30", TIME_MODE), "07:30");
  });
});

test("yalnız tarih seçilince gün hiçbir saat diliminde kaymaz", () => {
  for (const zone of ["Europe/Istanbul", "America/New_York"]) {
    inZone(zone, () => {
      assert.equal(formatMoment(at(14, 9, 5), DATE_MODE), "2025-03-14T00:00:00.000Z");
      assert.deepEqual(parseMoment("2025-03-14T00:00:00.000Z", DATE_MODE), at(14));
    });
  }
  assert.equal(formatMoment(parseMoment("07:30", TIME_MODE)!, TIME_MODE), "07:30");
});

test("boş ve okunamayan değerler seçim sayılmaz", () => {
  assert.equal(parseMoment("", DATE_MODE), null);
  assert.equal(parseMoment("abc", DATE_MODE), null);
  assert.equal(formatMoment(emptyMoment(), DATE_MODE), "");
});

test("clampMoment sınırdan önceki seçimi sınıra çeker", () => {
  assert.deepEqual(clampMoment(at(10), at(12), DATE_MODE), at(12));
  assert.deepEqual(clampMoment(at(12, 8), at(12, 9, 30), CLOCK_MODE), at(12, 9, 30));
  assert.deepEqual(clampMoment(at(12, 8), at(12, 9), DATE_MODE), at(12, 8));
  assert.deepEqual(clampMoment(at(null), at(12), DATE_MODE), at(null));
  assert.deepEqual(clampMoment(at(1, 7), at(20, 9), TIME_MODE), at(1, 9));
});

test("shortcutRange haftayı pazartesi başlatır, ay ve yıl sınırlarını bulur", () => {
  const days = (shortcut: Parameters<typeof shortcutRange>[0], now: Date) => {
    const { start, end } = shortcutRange(shortcut, now);
    return [start, end].map((date) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`);
  };
  const sunday = new Date(2025, 2, 2);

  assert.deepEqual(days("thisWeek", sunday), ["2025-2-24", "2025-3-2"]);
  assert.deepEqual(days("yesterday", new Date(2025, 0, 1)), ["2024-12-31", "2024-12-31"]);
  assert.deepEqual(days("last7days", sunday), ["2025-2-24", "2025-3-2"]);
  assert.deepEqual(days("lastMonth", sunday), ["2025-2-1", "2025-2-28"]);
  assert.deepEqual(days("thisYear", sunday), ["2025-1-1", "2025-12-31"]);
});
