import { computed, defineComponent, onMounted, shallowRef } from "vue";
import type { ICalendarViewProps } from "../IProps";
import Button from "../../../form/button";
import {
  DEFAULT_WEEK_STARTS_ON,
  endOfDay,
  eventsInRange,
  getMonthGrid,
  getWeekDays,
  isSameDay,
  isSameMonth,
  startOfDay,
} from "../helpers";
import VIEW_PROPS from "./viewProps";

const Year = defineComponent(
  (props: ICalendarViewProps) => {
    // states
    // Bugün yalnız tarayıcının saatine göre işaretlenir
    const today = shallowRef<Date | null>(null);

    // variables
    const weekStartsOn = computed(() => props.config?.weekStartsOn ?? DEFAULT_WEEK_STARTS_ON);
    const year = computed(() => props.date.getFullYear());
    const weekdays = computed(() => getWeekDays(new Date(year.value, 0, 4), weekStartsOn.value));
    const months = computed(() =>
      Array.from({ length: 12 }, (_, index) => {
        const month = new Date(year.value, index, 1);
        const days = getMonthGrid(month, weekStartsOn.value).map((day) => {
          const inMonth = isSameMonth(day, month);
          const hasEvents =
            inMonth && eventsInRange(props.data, startOfDay(day).getTime(), endOfDay(day).getTime()).length > 0;
          return { day, inMonth, hasEvents };
        });

        return { month, days };
      }),
    );

    // effects
    onMounted(() => (today.value = new Date()));

    return () => {
      // variables
      const locale = props.config?.locale ?? "tr";

      return (
        <div class="har-calendar-year-view">
          {months.value.map(({ month, days }) => (
            <div key={month.toISOString()} class="month" onClick={() => props.onOpen(startOfDay(month), "Month")}>
              {/* Düğmenin tıklaması ay kutusuna çıkar; ay bir kez açılsın diye burada ayrıca dinlenmez */}
              <Button class="title">{() => month.toLocaleDateString(locale, { month: "long" })}</Button>
              <div class="weekdays">
                {weekdays.value.map((day) => (
                  <span key={day.toISOString()}>{day.toLocaleString(locale, { weekday: "narrow" })}</span>
                ))}
              </div>
              <div class="days">
                {days.map(({ day, inMonth, hasEvents }) => (
                  <button
                    key={day.toISOString()}
                    type="button"
                    class={[
                      "day",
                      inMonth ? undefined : "is-outside",
                      today.value !== null && isSameDay(day, today.value) ? "is-today" : undefined,
                      hasEvents ? "has-events" : undefined,
                    ]}
                    disabled={!inMonth}
                    onClick={(event: MouseEvent) => {
                      event.stopPropagation();
                      props.onOpen(startOfDay(day), "Day");
                    }}
                  >
                    {inMonth ? day.getDate() : ""}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    };
  },
  { name: "Calendar.Year", props: VIEW_PROPS },
);

export default Year;
