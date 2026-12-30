import { defineComponent } from "vue";
import type { ISelectFiltersProps } from "./types";
import Checkbox from "../../../form/checkbox";
import FilterPanel from "./FilterPanel";
import useTranslation from "../../../../libs/core/application/hooks/useTranslation";
import type IKanbanBoardLocale from "../../../../libs/core/application/locales/kanban-board/IKanbanBoardLocale";
import KanbanBoardTR from "../../../../libs/core/application/locales/kanban-board/tr";
import KanbanBoardEN from "../../../../libs/core/application/locales/kanban-board/en";

const SelectFilters = defineComponent(
  (props: ISelectFiltersProps) => {
    // hooks
    const { t } = useTranslation<IKanbanBoardLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: { ...KanbanBoardTR },
      en: { ...KanbanBoardEN },
    });

    // methods
    const toggle = (name: string, value: string | null) => {
      const next = new Set(props.selected[name] ?? []);
      if (!next.delete(value)) next.add(value);
      props.onSelectedChange({ ...props.selected, [name]: next });
    };

    const clear = (name: string) => {
      const next = { ...props.selected };
      delete next[name];
      props.onSelectedChange(next);
    };

    return () => (
      <>
        {Object.entries(props.filters).map(([name, values]) => (
          <FilterPanel
            key={name}
            name={name}
            open={props.openName === name}
            count={props.selected[name]?.size ?? 0}
            clearText={t("KanbanBoard.Search.Button.Clear.Text")}
            onOpen={props.onOpen}
            onClear={() => clear(name)}
          >
            {() => (
              <div class="options">
                {values.map((value) => (
                  <Checkbox
                    key={String(value)}
                    label={String(value ?? "-")}
                    modelValue={props.selected[name]?.has(value) ?? false}
                    onUpdate:modelValue={() => toggle(name, value)}
                  />
                ))}
              </div>
            )}
          </FilterPanel>
        ))}
      </>
    );
  },
  {
    name: "KanbanBoard.SelectFilters",
    props: {
      filters: { type: Object as unknown as () => ISelectFiltersProps["filters"], required: true },
      selected: { type: Object as unknown as () => ISelectFiltersProps["selected"], required: true },
      openName: null,
      config: null,
      onOpen: { type: Function as unknown as () => ISelectFiltersProps["onOpen"], required: true },
      onSelectedChange: {
        type: Function as unknown as () => ISelectFiltersProps["onSelectedChange"],
        required: true,
      },
    },
  },
);

export default SelectFilters;
