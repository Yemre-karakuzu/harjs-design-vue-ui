import { computed, defineComponent, onBeforeUnmount, onMounted, ref, shallowRef } from "vue";
import type { CalendarEvent, ICalendarViewProps } from "../IProps";
import HoverTooltip from "../HoverTooltip";
import {
  CELL_HEIGHT,
  HOURS_IN_DAY,
  computeEventLayout,
  endOfDay,
  eventsInRange,
  getEventColor,
  getTimeOffset,
  isSameDay,
  startOfDay,
} from "../helpers";
import VIEW_PROPS from "./viewProps";

interface IProps extends ICalendarViewProps {
  days: Date[];
}

const HOURS = Array.from({ length: HOURS_IN_DAY }, (_, hour) => hour);

const TimeGrid = defineComponent(
  (props: IProps) => {
    // refs
    const _scroll = ref<HTMLDivElement | null>(null);
    let _timer: ReturnType<typeof setInterval> | undefined;

    // states
    // Sunucunun saati tarayıcınınkinden farklı olabilir; şimdiki an yalnız tarayıcıda işaretlenir
    const now = shallowRef<Date | null>(null);
    const tooltip = shallowRef<{ item: CalendarEvent; index: number; x: number; y: number } | null>(null);

    // variables
    const columns = computed(() => Math.max(props.days.length, 1));
    const eventsByDay = computed(() =>
      props.days.map((day) => {
        const dayStart = startOfDay(day).getTime();
        const dayEnd = endOfDay(day).getTime();
        return computeEventLayout<object>(eventsInRange(props.data, dayStart, dayEnd), dayStart, dayEnd);
      }),
    );
    const todayIndex = computed(() => props.days.findIndex((day) => isToday(day)));

    // methods
    const isToday = (day: Date) => now.value !== null && isSameDay(day, now.value);

    // effects
    onMounted(() => {
      now.value = new Date();
      _timer = setInterval(() => (now.value = new Date()), 60_000);

      // Açılışta günün başı değil, içinde bulunulan saat görünür
      const node = _scroll.value;
      if (node) node.scrollTop = Math.max(0, getTimeOffset(new Date()) - node.clientHeight / 3);
    });
    onBeforeUnmount(() => clearInterval(_timer));

    return () => {
      // variables
      const locale = props.config?.locale ?? "tr";
      const width = 100 / columns.value;

      return (
        <>
          <div
            class={["har-calendar-time-grid", columns.value === 1 ? "is-day" : "is-week"]}
            style={{ "--calendar-columns": String(columns.value) }}
          >
            <div class="head">
              <div class="gutter" aria-hidden="true" />
              <div class="days">
                {props.days.map((day) => {
                  const today = isToday(day);
                  return (
                    <div
                      key={day.toISOString()}
                      class={["item", today ? "is-today" : undefined]}
                      role="columnheader"
                      aria-current={today ? "date" : undefined}
                    >
                      <span class="day-name">
                        {day.toLocaleString(locale, { weekday: "short" }).toLocaleUpperCase(String(locale))}
                      </span>
                      <span class="date">{day.getDate()}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div ref={_scroll} class="body">
              <div class="clocks" aria-hidden="true">
                {HOURS.map((hour) => (
                  <div key={hour} class={["clock", hour === 0 ? "is-first" : undefined]}>
                    <span>{String(hour).padStart(2, "0")}:00</span>
                  </div>
                ))}
              </div>

              <div class="board" role="grid">
                <div class="lines">
                  {HOURS.map((hour) => (
                    <div key={hour} class={["hour-row", hour === 0 ? "is-first" : undefined]} role="row">
                      {props.days.map((day) => (
                        <div key={day.toISOString()} class="cell" role="gridcell" />
                      ))}
                    </div>
                  ))}
                </div>

                <div class="events-layer">
                  {now.value && todayIndex.value >= 0 ? (
                    <div
                      key="now"
                      class="now-line"
                      style={{
                        top: `${getTimeOffset(now.value)}px`,
                        left: `${width * todayIndex.value}%`,
                        width: `${width}%`,
                      }}
                    />
                  ) : null}

                  {eventsByDay.value.flatMap((positionedEvents, dayIndex) =>
                    positionedEvents.map(({ event, layout, originalIndex }) => {
                      const uniqueValue = Reflect.get(event, props.trackedBy) as string | number;
                      const eventColor = getEventColor(uniqueValue);

                      return (
                        <div
                          key={`${String(uniqueValue)}-${dayIndex}`}
                          class="event-box"
                          onMouseenter={(mouse: MouseEvent) => {
                            tooltip.value = { item: event, index: originalIndex, x: mouse.clientX, y: mouse.clientY };
                          }}
                          onMouseleave={() => (tooltip.value = null)}
                          onClick={() => props.onEventClick(event, originalIndex)}
                          style={{
                            backgroundColor: eventColor.bg,
                            borderColor: eventColor.border,
                            top: `${layout.top}px`,
                            height: `${layout.height}px`,
                            left: `calc(${width * dayIndex}% + ${(layout.column * width) / layout.totalColumns}% + var(--space-2))`,
                            width: `calc(${width / layout.totalColumns}% - var(--space-4))`,
                          }}
                        >
                          {layout.height > CELL_HEIGHT / 3 ? props.renderItem(event, originalIndex) : null}
                        </div>
                      );
                    }),
                  )}
                </div>
              </div>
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
  {
    name: "Calendar.TimeGrid",
    props: { ...VIEW_PROPS, days: { type: Array as unknown as () => Date[], required: true } },
  },
);

export default TimeGrid;
