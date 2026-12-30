import type { CalendarEvent, ICalendarViewProps } from "../IProps";

/** Dört görünüm aynı prop'ları alır; bildirimleri tek yerde durur. */
const VIEW_PROPS = {
  trackedBy: { type: String, required: true },
  data: { type: Array as unknown as () => CalendarEvent[], required: true },
  renderItem: { type: Function as unknown as () => ICalendarViewProps["renderItem"], required: true },
  date: { type: Date, required: true },
  config: null,
  onOpen: { type: Function as unknown as () => ICalendarViewProps["onOpen"], required: true },
  onEventClick: { type: Function as unknown as () => ICalendarViewProps["onEventClick"], required: true },
} as const;

export default VIEW_PROPS;
