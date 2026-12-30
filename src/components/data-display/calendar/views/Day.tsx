import { computed, defineComponent } from "vue";
import type { ICalendarViewProps } from "../IProps";
import { startOfDay } from "../helpers";
import TimeGrid from "./TimeGrid";
import VIEW_PROPS from "./viewProps";

const Day = defineComponent(
  (props: ICalendarViewProps) => {
    // variables
    const days = computed(() => [startOfDay(props.date)]);

    return () => <TimeGrid {...props} days={days.value} />;
  },
  { name: "Calendar.Day", props: VIEW_PROPS },
);

export default Day;
