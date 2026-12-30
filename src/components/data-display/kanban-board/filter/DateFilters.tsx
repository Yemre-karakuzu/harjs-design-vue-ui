import { defineComponent } from "vue";
import type { DateRange, IDateFiltersProps } from "./types";
import DatePicker from "../../../form/date-picker";
import FilterPanel from "./FilterPanel";
import useTranslation from "../../../../libs/core/application/hooks/useTranslation";
import type IKanbanBoardLocale from "../../../../libs/core/application/locales/kanban-board/IKanbanBoardLocale";
import KanbanBoardTR from "../../../../libs/core/application/locales/kanban-board/tr";
import KanbanBoardEN from "../../../../libs/core/application/locales/kanban-board/en";

const DateFilters = defineComponent(
  (props: IDateFiltersProps) => {
    // hooks
    const { t } = useTranslation<IKanbanBoardLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: { ...KanbanBoardTR },
      en: { ...KanbanBoardEN },
    });

    // methods
    const setRange = (name: string, range: Partial<DateRange>) => {
      props.onFiltersChange({ ...props.filters, [name]: { ...props.filters[name], ...range } });
    };

    const renderPicker = (name: string, side: "from" | "to", placeholder: string) => (
      <DatePicker
        modelValue={props.filters[name][side]?.toISOString() ?? ""}
        onUpdate:modelValue={(value: string) => setRange(name, { [side]: value ? new Date(value) : null })}
        placeholder={placeholder}
        config={{ locale: props.config?.locale }}
      />
    );

    return () => (
      <>
        {Object.entries(props.filters).map(([name, range]) => (
          <FilterPanel
            key={name}
            name={name}
            open={props.openName === name}
            count={range.from || range.to ? 1 : 0}
            clearText={t("KanbanBoard.Search.Button.Clear.Text")}
            onOpen={props.onOpen}
            onClear={() => setRange(name, { from: null, to: null })}
          >
            {() => (
              <div class="dates">
                {renderPicker(name, "from", t("KanbanBoard.Filter.From"))}
                {renderPicker(name, "to", t("KanbanBoard.Filter.To"))}
              </div>
            )}
          </FilterPanel>
        ))}
      </>
    );
  },
  {
    name: "KanbanBoard.DateFilters",
    props: {
      filters: { type: Object as unknown as () => IDateFiltersProps["filters"], required: true },
      openName: null,
      config: null,
      onOpen: { type: Function as unknown as () => IDateFiltersProps["onOpen"], required: true },
      onFiltersChange: { type: Function as unknown as () => IDateFiltersProps["onFiltersChange"], required: true },
    },
  },
);

export default DateFilters;
