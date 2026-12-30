import { computed, defineComponent, onMounted, shallowRef } from "vue";
import type { CalendarEvent, ICalendarViewProps } from "../IProps";
import HoverTooltip from "../HoverTooltip";
import {
  DAYS_IN_WEEK,
  DEFAULT_WEEK_STARTS_ON,
  endOfDay,
  eventsInRange,
  getMonthGrid,
  getWeekDays,
  isSameDay,
  isSameMonth,
  startOfDay,
} from "../helpers";
import useTranslation from "../../../../libs/core/application/hooks/useTranslation";
import type ICalendarLocale from "../../../../libs/core/application/locales/calendar/ICalendarLocale";
import CalendarTR from "../../../../libs/core/application/locales/calendar/tr";
import CalendarEN from "../../../../libs/core/application/locales/calendar/en";
import VIEW_PROPS from "./viewProps";

const MAX_VISIBLE_EVENTS = 3;

const Month = defineComponent(
  (props: ICalendarViewProps) => {
    // states
    // Bugün yalnız tarayıcının saatine göre işaretlenir
    const today = shallowRef<Date | null>(null);
    const tooltip = shallowRef<{ item: CalendarEvent; index: number; x: number; y: number } | null>(null);

    // hooks
    const { t } = useTranslation<ICalendarLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: { ...CalendarTR },
      en: { ...CalendarEN },
    });

    // variables
    const weekStartsOn = computed(() => props.config?.weekStartsOn ?? DEFAULT_WEEK_STARTS_ON);
    const weekdays = computed(() => getWeekDays(props.date, weekStartsOn.value));
    const weeks = computed(() => {
      const days = getMonthGrid(props.date, weekStartsOn.value).map((day) => {
        const events = eventsInRange(props.data, startOfDay(day).getTime(), endOfDay(day).getTime());
        const visible = events.slice(0, MAX_VISIBLE_EVENTS);
        return { day, visible, hidden: events.length - visible.length };
      });

      return Array.from({ length: days.length / DAYS_IN_WEEK }, (_, week) =>
        days.slice(week * DAYS_IN_WEEK, (week + 1) * DAYS_IN_WEEK),
      );
    });

    // effects
    onMounted(() => (today.value = new Date()));

    return () => {
      // variables
      const locale = props.config?.locale ?? "tr";

      return (
        <>
          <div class="har-calendar-month-view" role="grid">
            <div class="weekdays" role="row">
              {weekdays.value.map((day) => (
                <span key={day.toISOString()} role="columnheader">
                  {day.toLocaleString(locale, { weekday: "short" })}
                </span>
              ))}
            </div>

            <div class="days">
              {weeks.value.map((week, weekIndex) => (
                <div key={weekIndex} class="week" role="row">
                  {week.map(({ day, visible, hidden }) => {
                    const todayCell = today.value !== null && isSameDay(day, today.value);

                    return (
                      <div
                        key={day.toISOString()}
                        class={[
                          "day",
                          isSameMonth(day, props.date) ? undefined : "is-outside",
                          todayCell ? "is-today" : undefined,
                        ]}
                        role="gridcell"
                        aria-current={todayCell ? "date" : undefined}
                        onClick={() => props.onOpen(startOfDay(day), "Day")}
                      >
                        <span class="date">{day.getDate()}</span>
                        <div class="events">
                          {visible.map(({ event, originalIndex }) => (
                            <button
                              key={`${String(Reflect.get(event, props.trackedBy))}-${originalIndex}`}
                              type="button"
                              class="event"
                              onMouseenter={(mouse: MouseEvent) => {
                                tooltip.value = {
                                  item: event,
                                  index: originalIndex,
                                  x: mouse.clientX,
                                  y: mouse.clientY,
                                };
                              }}
                              onMouseleave={() => (tooltip.value = null)}
                              onClick={(click: MouseEvent) => {
                                click.stopPropagation();
                                props.onEventClick(event, originalIndex);
                              }}
                            >
                              {props.renderItem(event, originalIndex)}
                            </button>
                          ))}
                          {hidden > 0 ? (
                            <span class="more">{t("Calendar.More").replace("{count}", String(hidden))}</span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {tooltip.value ? (
            <HoverTooltip x={tooltip.value.x} y={tooltip.value.y}>
              {() => tooltip.value && props.renderItem(tooltip.value.item, tooltip.value.index)}
            </HoverTooltip>
          ) : null}
        </>
      );
    };
  },
  { name: "Calendar.Month", props: VIEW_PROPS },
);

export default Month;
