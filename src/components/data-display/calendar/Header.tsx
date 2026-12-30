import { computed, defineComponent } from "vue";
import type { CalendarConfig } from "./IProps";
import Button from "../../form/button";
import SegmentedControl from "../../form/segmented-control";
import { Icon } from "../../icons";
import Flex from "../../layout/grid-system/flex/Flex";
import { DEFAULT_WEEK_STARTS_ON, VIEWS, formatCalendarTitle, shiftDate } from "./helpers";
import type { View } from "../../../libs/infrastructure/types";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ICalendarLocale from "../../../libs/core/application/locales/calendar/ICalendarLocale";
import CalendarTR from "../../../libs/core/application/locales/calendar/tr";
import CalendarEN from "../../../libs/core/application/locales/calendar/en";

interface IProps {
  date: Date;
  view: View;
  config?: CalendarConfig;
  onDateChange: (date: Date) => void;
  onViewChange: (view: View) => void;
}

const Header = defineComponent(
  (props: IProps) => {
    // hooks
    const { t } = useTranslation<ICalendarLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: { ...CalendarTR },
      en: { ...CalendarEN },
    });

    // variables
    const title = computed(() =>
      formatCalendarTitle(
        props.date,
        props.view,
        props.config?.locale ?? "tr",
        props.config?.weekStartsOn ?? DEFAULT_WEEK_STARTS_ON,
      ),
    );

    return () => (
      <div class="header">
        <Flex alignItems="center" gap="var(--space-8)" class="nav">
          {() => [
            <Button variant="outlined" color="gray" size="md" onClick={() => props.onDateChange(new Date())}>
              {() => t("Calendar.Today")}
            </Button>,
            <Button
              variant="borderless"
              color="gray"
              border={{ radius: "full" }}
              shape="square"
              size="sm"
              aria-label={t("Calendar.Previous")}
              icon={{ element: <Icon icon="CaretLeft" size={16} fill="currentColor" /> }}
              onClick={() => props.onDateChange(shiftDate(props.date, props.view, -1))}
            />,
            <Button
              variant="borderless"
              color="gray"
              border={{ radius: "full" }}
              shape="square"
              size="sm"
              aria-label={t("Calendar.Next")}
              icon={{ element: <Icon icon="CaretRight" size={16} fill="currentColor" /> }}
              onClick={() => props.onDateChange(shiftDate(props.date, props.view, 1))}
            />,
            <h2 class="title">{title.value}</h2>,
          ]}
        </Flex>

        {/* Figma: görünüm seçimi Segmented Control ile yapılır */}
        <SegmentedControl
          size="sm"
          aria-label={t("Calendar.View")}
          modelValue={props.view}
          options={VIEWS.map((item) => ({
            value: item,
            label: t(`Calendar.View.${item}` as Extract<keyof ICalendarLocale, string>),
          }))}
          onUpdate:modelValue={(next: string) => props.onViewChange(next as View)}
        />
      </div>
    );
  },
  {
    name: "Calendar.Header",
    props: {
      date: { type: Date, required: true },
      view: { type: String as unknown as () => View, required: true },
      config: null,
      onDateChange: { type: Function as unknown as () => IProps["onDateChange"], required: true },
      onViewChange: { type: Function as unknown as () => IProps["onViewChange"], required: true },
    },
  },
);

export default Header;
