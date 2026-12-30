import { computed, defineComponent, ref } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { CalendarEvent, ICalendarSlots, ICalendarViewProps } from "./IProps";
import "../../../assets/css/components/data-display/calendar/styles.css";
import type { View } from "../../../libs/infrastructure/types";
import type {
  GenericContext,
  GenericInstance,
  GenericProps,
} from "../../../libs/infrastructure/types/IGenericComponent";
import Header from "./Header";
import Day from "./views/Day";
import Month from "./views/Month";
import Week from "./views/Week";
import Year from "./views/Year";
import { DEFAULT_VIEW } from "./helpers";
import STYLE from "../../../libs/infrastructure/shared/STYLE";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ICalendarLocale from "../../../libs/core/application/locales/calendar/ICalendarLocale";
import CalendarTR from "../../../libs/core/application/locales/calendar/tr";
import CalendarEN from "../../../libs/core/application/locales/calendar/en";

const VIEW_COMPONENTS = { Day, Week, Month, Year } as const;

const CalendarBase = defineComponent(
  (props: IProps<object>, { emit, slots }) => {
    // states
    const innerDate = ref<Date>(props.defaultDate ?? new Date());
    const innerView = ref<View>(props.defaultView ?? DEFAULT_VIEW);

    // hooks
    const { t } = useTranslation<ICalendarLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: { ...CalendarTR },
      en: { ...CalendarEN },
    });

    // variables
    const date = computed(() => props.currentDate ?? innerDate.value);
    const view = computed(() => props.view ?? innerView.value);

    // methods
    const renderItem = (item: CalendarEvent, index: number) =>
      slots.item ? slots.item({ item, index }) : props.renderItem?.(item, index);

    const setDate = (next: Date) => {
      innerDate.value = next;
      emit("update:currentDate", next);
    };

    const setView = (next: View) => {
      innerView.value = next;
      emit("update:view", next);
    };

    const handleOpen = (nextDate: Date, nextView: View) => {
      setDate(nextDate);
      setView(nextView);
    };

    return () => {
      // variables
      const CurrentView = VIEW_COMPONENTS[view.value] ?? Week;
      const viewProps: ICalendarViewProps = {
        trackedBy: props.trackedBy,
        data: props.data,
        renderItem,
        date: date.value,
        config: props.config,
        onOpen: handleOpen,
        onEventClick: (item, index) => emit("eventClick", item, index),
      };

      return (
        <div
          class="har-calendar"
          role="region"
          aria-label={t("Calendar.Label")}
          style={props.height != null ? { height: STYLE.ToLength(props.height) } : undefined}
        >
          <Header
            date={date.value}
            view={view.value}
            config={props.config}
            onDateChange={setDate}
            onViewChange={setView}
          />
          <CurrentView {...viewProps} />
        </div>
      );
    };
  },
  {
    name: "Calendar",
    props: {
      trackedBy: { type: String as unknown as () => never, required: true },
      data: { type: Array as unknown as () => CalendarEvent[], default: () => [] },
      renderItem: null,
      currentDate: null,
      defaultDate: null,
      view: null,
      defaultView: null,
      height: null,
      config: null,
    },
    emits: {
      "update:currentDate": (_date: Date) => true,
      "update:view": (_view: View) => true,
      eventClick: (_item: CalendarEvent, _index: number) => true,
    },
    slots: Object as SlotsType<ICalendarSlots<object>>,
  },
);

const Calendar = CalendarBase as unknown as <T extends object>(
  props: GenericProps<IProps<T>>,
  context?: GenericContext<ICalendarSlots<T>>,
) => GenericInstance<IProps<T>, ICalendarSlots<T>>;

export default Calendar;
