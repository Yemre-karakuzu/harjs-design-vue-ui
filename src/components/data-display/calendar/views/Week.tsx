import { computed, defineComponent } from "vue";
import type { ICalendarViewProps } from "../IProps";
import { DEFAULT_WEEK_STARTS_ON, getWeekDays } from "../helpers";
import TimeGrid from "./TimeGrid";
import VIEW_PROPS from "./viewProps";

const Week = defineComponent(
  (props: ICalendarViewProps) => {
    // variables
    const days = computed(() => getWeekDays(props.date, props.config?.weekStartsOn ?? DEFAULT_WEEK_STARTS_ON));

    return () => <TimeGrid {...props} days={days.value} />;
  },
  { name: "Calendar.Week", props: VIEW_PROPS },
);

export default Week;
