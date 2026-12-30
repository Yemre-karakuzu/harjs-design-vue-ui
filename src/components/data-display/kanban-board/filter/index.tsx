import { defineComponent, onBeforeUnmount, ref, watch } from "vue";
import type { IFilterProps } from "./types";
import Input from "../../../form/input";
import DateFilters from "./DateFilters";
import SelectFilters from "./SelectFilters";
import useTranslation from "../../../../libs/core/application/hooks/useTranslation";
import type IKanbanBoardLocale from "../../../../libs/core/application/locales/kanban-board/IKanbanBoardLocale";
import KanbanBoardTR from "../../../../libs/core/application/locales/kanban-board/tr";
import KanbanBoardEN from "../../../../libs/core/application/locales/kanban-board/en";

const SEARCH_DELAY = 750;

const Filter = defineComponent(
  (props: IFilterProps) => {
    // refs
    const _root = ref<HTMLDivElement | null>(null);
    let _searchTimer: ReturnType<typeof setTimeout> | undefined;

    // states
    const openName = ref<string | null>(null);

    // hooks
    const { t } = useTranslation<IKanbanBoardLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: { ...KanbanBoardTR },
      en: { ...KanbanBoardEN },
    });

    // methods
    const handleOpen = (name: string) => {
      openName.value = openName.value === name ? null : name;
    };

    const handleSearch = (event: Event) => {
      const { value } = event.target as HTMLInputElement;

      clearTimeout(_searchTimer);
      _searchTimer = setTimeout(() => props.onSearch(value.toLocaleLowerCase()), SEARCH_DELAY);
    };

    const handleClickOutside = (event: PointerEvent) => {
      const path = event.composedPath();
      if (_root.value && path.includes(_root.value)) return;
      // DatePicker'ın takvimi body'ye taşınır; oradaki tıklama paneli kapatmaz
      if (path.some((node) => node instanceof Element && node.matches(".har-date-calendar, .har-date-picker"))) return;

      openName.value = null;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") openName.value = null;
    };

    // effects
    // Panel açıkken dışarı tıklama ve Escape dinlenir
    watch(openName, (name, _previous, onCleanup) => {
      if (!name) return;

      document.addEventListener("pointerdown", handleClickOutside);
      window.addEventListener("keydown", handleKeyDown);
      onCleanup(() => {
        document.removeEventListener("pointerdown", handleClickOutside);
        window.removeEventListener("keydown", handleKeyDown);
      });
    });

    onBeforeUnmount(() => clearTimeout(_searchTimer));

    return () => (
      <div ref={_root} class="har-kanban-filters" role="search" aria-label={t("KanbanBoard.Filters.Label")}>
        <div class="search">
          <Input
            variant="outlined"
            size="md"
            border={{ radius: "6" }}
            onInput={handleSearch}
            placeholder={t("KanbanBoard.Search.Input.Placeholder")}
          />
        </div>

        <div class="groups">
          <DateFilters
            filters={props.dateFilters}
            openName={openName.value}
            config={props.config}
            onOpen={handleOpen}
            onFiltersChange={props.onDateFiltersChange}
          />
          <SelectFilters
            filters={props.selectFilters}
            selected={props.selectedFilters}
            openName={openName.value}
            config={props.config}
            onOpen={handleOpen}
            onSelectedChange={props.onSelectedFiltersChange}
          />
        </div>
      </div>
    );
  },
  {
    name: "KanbanBoard.Filter",
    props: {
      dateFilters: { type: Object as unknown as () => IFilterProps["dateFilters"], required: true },
      selectFilters: { type: Object as unknown as () => IFilterProps["selectFilters"], required: true },
      selectedFilters: { type: Object as unknown as () => IFilterProps["selectedFilters"], required: true },
      config: null,
      onSearch: { type: Function as unknown as () => IFilterProps["onSearch"], required: true },
      onDateFiltersChange: { type: Function as unknown as () => IFilterProps["onDateFiltersChange"], required: true },
      onSelectedFiltersChange: {
        type: Function as unknown as () => IFilterProps["onSelectedFiltersChange"],
        required: true,
      },
    },
  },
);

export default Filter;
