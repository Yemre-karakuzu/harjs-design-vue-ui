/** Matches Layout’s mobile breakpoint, plus coarse pointers (phones / tablets). */
export const NATIVE_DATE_PICKER_QUERY = "(max-width: 767px), (hover: none) and (pointer: coarse)";

export const CALENDAR_VIEWPORT_PADDING = 8;

export type CalendarDay = {
  year: number;
  /** 0-indexed month (Date.getMonth). */
  month: number;
  day: number;
};

export type ClockTime = {
  hours: number;
  minutes: number;
};

export const isMobileUserAgent = (userAgent: string): boolean =>
  /android/i.test(userAgent) || /iphone|ipad|ipod/i.test(userAgent);

export const shouldUseNativeDatePicker = (userAgent: string, mediaMatches: boolean): boolean =>
  isMobileUserAgent(userAgent) || mediaMatches;

export const clampCalendarPosition = (
  left: number,
  top: number,
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
  scrollX: number,
  scrollY: number,
  padding: number = CALENDAR_VIEWPORT_PADDING,
): { left: number; top: number } => {
  const minLeft = padding + scrollX;
  const maxLeft = scrollX + viewportWidth - width - padding;
  const minTop = padding + scrollY;
  const maxTop = scrollY + viewportHeight - height - padding;

  return {
    left: Math.min(Math.max(left, minLeft), Math.max(minLeft, maxLeft)),
    top: Math.min(Math.max(top, minTop), Math.max(minTop, maxTop)),
  };
};

export const dayTimestamp = ({ year, month, day }: CalendarDay): number => Date.UTC(year, month, day);

export const isDayBefore = (day: CalendarDay, minDay: CalendarDay): boolean => dayTimestamp(day) < dayTimestamp(minDay);

export const isSameCalendarDay = (a: CalendarDay, b: CalendarDay): boolean =>
  a.year === b.year && a.month === b.month && a.day === b.day;

/** `yyyy-MM-dd[THH:mm]` değerinde yıl henüz dört haneye ulaşmadıysa true döner (0002, 0020, 0202). */
export const isIncompleteYear = (value: string): boolean => {
  if (!value) return false;

  return Number(value.split("-")[0]) < 1000;
};

export const timeToMinutes = ({ hours, minutes }: ClockTime): number => hours * 60 + minutes;

export const isTimeBefore = (time: ClockTime, minTime: ClockTime): boolean =>
  timeToMinutes(time) < timeToMinutes(minTime);

/** When end shares the start day (or clock-only), hours before start are disabled. */
export const shouldDisableEndHour = (hour: number, minTime: ClockTime | null): boolean => {
  if (!minTime) return false;
  return hour < minTime.hours;
};

/** When end hour equals start hour (under time constraint), earlier minutes are disabled. */
export const shouldDisableEndMinute = (minute: number, selectedHours: number, minTime: ClockTime | null): boolean => {
  if (!minTime) return false;
  if (selectedHours < minTime.hours) return true;
  if (selectedHours > minTime.hours) return false;
  return minute < minTime.minutes;
};

/**
 * End clock is constrained to start time for clock-only ranges,
 * or when end day equals start day on a datetime range.
 */
export const getEndTimeMinConstraint = (options: {
  isOnlyClock: boolean;
  startDay: CalendarDay | null;
  endDay: CalendarDay | null;
  startTime: ClockTime;
}): ClockTime | null => {
  const { isOnlyClock, startDay, endDay, startTime } = options;
  if (isOnlyClock) return startTime;
  if (!startDay || !endDay) return null;
  if (!isSameCalendarDay(startDay, endDay)) return null;
  return startTime;
};

/** Full end datetime must not be strictly before start. */
export const isEndBeforeStart = (
  end: CalendarDay & ClockTime,
  start: CalendarDay & ClockTime,
  withTime: boolean,
): boolean => {
  const dayDiff = dayTimestamp(end) - dayTimestamp(start);
  if (dayDiff !== 0) return dayDiff < 0;
  if (!withTime) return false;
  return isTimeBefore(end, start);
};

/** Seçim: gün seçilmemişse `day` null olur, yıl ve ay takvimin açılacağı yeri gösterir. */
export type Moment = ClockTime & { year: number; month: number; day: number | null };

export type MomentMode = { isClock: boolean; isOnlyClock: boolean };

export type Shortcut =
  "today" | "yesterday" | "last7days" | "last30days" | "thisWeek" | "thisMonth" | "lastMonth" | "thisYear";

export const emptyMoment = (now: Date = new Date()): Moment => ({
  year: now.getFullYear(),
  month: now.getMonth(),
  day: null,
  hours: 0,
  minutes: 0,
});

export const toMoment = (date: Date): Moment => ({
  year: date.getFullYear(),
  month: date.getMonth(),
  day: date.getDate(),
  hours: date.getHours(),
  minutes: date.getMinutes(),
});

export const toCalendarDay = ({ year, month, day }: Moment): CalendarDay | null =>
  day === null ? null : { year, month, day };

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

/** Saat dilimi taşıyan metin: `...T14:00:00.000Z` ya da `...T17:00+03:00`. */
const ZONED_TIME = /T.*(?:Z|[+-]\d{2}(?::?\d{2})?)$/i;

/**
 * Saatli değerin kullanıcıya görünen metni: "yyyy-MM-ddTHH:mm". Saat dilimi taşıyan değer yerel saate çevrilir;
 * taşımayan zaten yerel saattir. Yalnız tarih ya da yalnız saat seçilen alanda değer olduğu gibi kalır.
 */
export const toLocalValue = (value: string, { isClock, isOnlyClock }: MomentMode): string => {
  if (!isClock || isOnlyClock || !ZONED_TIME.test(value)) return value;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const day = [pad(date.getFullYear(), 4), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** Boş ya da okunamayan değerde null döner. */
export const parseMoment = (value: string | undefined, { isClock, isOnlyClock }: MomentMode): Moment | null => {
  if (!value) return null;

  const local = toLocalValue(value, { isClock, isOnlyClock });
  const [date, time] = local.includes("T") ? local.split("T") : isOnlyClock ? ["", local] : [local, ""];
  const [hours, minutes] = isClock || isOnlyClock ? (time ?? "").split(":").map(Number) : [0, 0];
  const clock: ClockTime = { hours: hours || 0, minutes: minutes || 0 };
  if (isOnlyClock) return { ...toMoment(new Date()), ...clock };

  const [year, month, day] = date.split("-").map(Number);
  if (![year, month, day].every(Number.isFinite)) return null;

  return { year, month: month - 1, day, ...clock };
};

/**
 * Dışarı bildirilen metin: "HH:mm", ISO tarih ya da gün seçilmemişse boş metin. Saatli değer seçilen yerel saatin
 * gerçek anıdır. Yalnız tarih seçilince saat dilimi günü kaydırmasın diye gün UTC gece yarısı olarak yazılır.
 */
export const formatMoment = (moment: Moment, { isClock, isOnlyClock }: MomentMode): string => {
  const { year, month, day, hours, minutes } = moment;
  if (isOnlyClock) return `${pad(hours)}:${pad(minutes)}`;
  if (day === null) return "";

  return new Date(isClock ? new Date(year, month, day, hours, minutes) : Date.UTC(year, month, day)).toISOString();
};

/** `min` öncesinde kalan seçimi `min` değerine çeker; gün seçilmemişse dokunmaz. */
export const clampMoment = (moment: Moment, min: Moment | null, { isClock, isOnlyClock }: MomentMode): Moment => {
  if (!min) return moment;
  if (isOnlyClock) return isTimeBefore(moment, min) ? { ...moment, hours: min.hours, minutes: min.minutes } : moment;

  const day = toCalendarDay(moment);
  const minDay = toCalendarDay(min);
  if (!day || !minDay) return moment;
  if (!isEndBeforeStart({ ...moment, ...day }, { ...min, ...minDay }, isClock)) return moment;

  return isClock ? { ...min } : { ...moment, ...minDay };
};

/** Hızlı seçimin başlangıç ve bitiş günleri; hafta pazartesi başlar. */
export const shortcutRange = (shortcut: Shortcut, now: Date = new Date()): { start: Date; end: Date } => {
  const start = new Date(now);
  const end = new Date(now);
  const [year, month] = [now.getFullYear(), now.getMonth()];

  switch (shortcut) {
    case "yesterday":
      start.setDate(start.getDate() - 1);
      end.setDate(end.getDate() - 1);
      break;
    case "last7days":
      start.setDate(start.getDate() - 6);
      break;
    case "last30days":
      start.setDate(start.getDate() - 29);
      break;
    case "thisWeek": {
      const weekday = now.getDay() === 0 ? 7 : now.getDay();
      start.setDate(now.getDate() - (weekday - 1));
      end.setDate(now.getDate() + (7 - weekday));
      break;
    }
    case "thisMonth":
      return { start: new Date(year, month, 1), end: new Date(year, month + 1, 0) };
    case "lastMonth":
      return { start: new Date(year, month - 1, 1), end: new Date(year, month, 0) };
    case "thisYear":
      return { start: new Date(year, 0, 1), end: new Date(year, 11, 31) };
  }

  return { start, end };
};
