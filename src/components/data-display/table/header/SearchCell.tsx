import { defineComponent, ref } from "vue";
import type { Column, Config, Row } from "../IProps";
import type { TableSearch } from "../state/useTableSearch";
import DatePicker from "../../../form/date-picker";
import { Icon } from "../../../icons";
import { ExtractKey } from "../Helpers";
import { DATE } from "../../../../libs/infrastructure/shared";
import useTranslation from "../../../../libs/core/application/hooks/useTranslation";
import type ITableLocale from "../../../../libs/core/application/locales/table/ITableLocale";
import TableTR from "../../../../libs/core/application/locales/table/tr";
import TableEN from "../../../../libs/core/application/locales/table/en";

interface IProps {
  column: Column;
  config: Config<Row>;
  search: TableSearch;
  /** Arama satırı açık mı; kapalıyken alanlar klavyeyle erişilemez. */
  open: boolean;
  onFilter: (column: Column, trigger: HTMLElement) => void;
  onFocusCell: () => void;
}

/** Arama satırında tek sütunun alanı: metin, tarih ya da filtre menüsünü açan seçim düğmesi. */
const SearchCell = defineComponent(
  (props: IProps) => {
    // refs
    const _input = ref<HTMLInputElement | null>(null);

    // hooks
    const { t } = useTranslation<ITableLocale>(() => String(props.config.locale ?? "tr"), {
      tr: { ...TableTR },
      en: { ...TableEN },
    });

    // methods
    const formatDate = (value: string) => {
      if (!value || !DATE.IsValid(value)) return "";

      const date = new Date(value.includes("T") ? value : `${value}T00:00:00`);
      return props.column.filterDataType === "datetime-local-multiple"
        ? DATE.VerboseWithTime(date, String(props.config.locale ?? "tr"))
        : DATE.DMY(date);
    };

    const renderSelect = (key: string, title: string) => {
      // variables
      const { filters = [] } = props.column;
      const selected = props.search.getOptions(key);
      const text =
        selected.length > 0 && selected.length === filters.length
          ? t("Table.Filters.All.Text")
          : selected
              .map(
                ({ value }) => filters.find((option) => String(option.value) === String(value))?.text ?? String(value),
              )
              .join(", ");

      return (
        <div class="search-select">
          <button
            type="button"
            class={["trigger", selected.length > 0 ? "has-value" : undefined]}
            tabindex={props.open ? undefined : -1}
            title={text || undefined}
            aria-haspopup="dialog"
            aria-label={`${title}: ${text || t("Table.Filters.Boolean.Placeholder")}`}
            onClick={(event: MouseEvent) => {
              event.preventDefault();
              event.stopPropagation();
              props.onFilter(props.column, event.currentTarget as HTMLElement);
            }}
          >
            <span>{text || t("Table.Filters.Boolean.Placeholder")}</span>
            <Icon icon="ChevronDown" size={16} />
          </button>
          {selected.length > 0 ? (
            <button
              type="button"
              class="search-clear"
              tabindex={props.open ? undefined : -1}
              aria-label={t("Table.Search.Clear")}
              onClick={() => props.search.setOptions(key, [])}
            >
              <Icon icon="X" size={16} />
            </button>
          ) : null}
        </div>
      );
    };

    const renderInput = (key: string, title: string) => {
      // variables
      const value = props.search.getParam(key)?.value;
      const range = typeof value === "object" ? value : undefined;
      const isDateRange = ["date-multiple", "datetime-local-multiple"].includes(props.column.filterDataType ?? "");
      // Tarih ve sayı aralığı filtre menüsünden gelir, alan yalnız gösterir
      const isReadOnly = isDateRange || range !== undefined;
      const text =
        range && "start" in range
          ? [formatDate(range.start), formatDate(range.end)].filter(Boolean).join(" - ")
          : range
            ? `${range.min ?? ""} – ${range.max ?? ""}`.trim()
            : String(value ?? "");
      const label = t("Table.Search.Column.Placeholder", title);

      return (
        <div class="search-wrap">
          <input
            ref={_input}
            type="search"
            tabindex={props.open ? undefined : -1}
            value={text}
            title={isReadOnly && text ? text : undefined}
            placeholder={isDateRange ? t("Table.Filters.DateRange.Placeholder") : label}
            aria-label={label}
            name={key}
            autocomplete="off"
            readonly={isReadOnly}
            onClick={props.onFocusCell}
            onInput={(event: Event) => props.search.search(key, (event.target as HTMLInputElement).value)}
          />
          {text && !isDateRange ? (
            <button
              type="button"
              class="search-clear"
              tabindex={props.open ? undefined : -1}
              aria-label={t("Table.Search.Clear")}
              // Odak alanda kalsın: blur olursa alan daralır ve tıklama düğmeyi kaçırır
              onMousedown={(event: MouseEvent) => event.preventDefault()}
              onClick={() => {
                props.search.search(key, "");
                _input.value?.focus();
              }}
            >
              <Icon icon="X" size={16} />
            </button>
          ) : null}
        </div>
      );
    };

    const renderDate = (key: string) => {
      // variables
      const { config, filterDataType } = props.column;
      const value = props.search.getParam(key)?.value;

      return (
        <DatePicker
          color="white"
          variant="outlined"
          size="md"
          name={key}
          modelValue={typeof value === "string" ? value : ""}
          onUpdate:modelValue={(next: string) => props.search.search(key, next, filterDataType)}
          onClick={props.onFocusCell}
          config={{
            locale: props.config.locale,
            isClock: filterDataType === "datetime-local",
            isFooterButton: true,
            step: { minutes: config?.step?.minutes },
          }}
        />
      );
    };

    return () => {
      // variables
      const { column } = props;
      const { alignContent, sticky } = column.config ?? {};
      const key = String(ExtractKey<Row>(column.key) ?? "");
      const title = column.title ?? key;
      const isDate = ["date", "datetime-local"].includes(column.filterDataType ?? "");
      const isSelect = Boolean(column.filters?.length) || column.filterDataType === "boolean";

      return (
        <th
          class={[
            sticky ? `sticky sticky-${sticky}` : undefined,
            alignContent ? `align-content-${alignContent}` : undefined,
          ]}
          data-sticky-position={sticky}
        >
          <div class="search-collapse">
            <div class="search-inner">
              {!column.key
                ? null
                : isDate
                  ? renderDate(key)
                  : isSelect
                    ? renderSelect(key, title)
                    : renderInput(key, title)}
            </div>
          </div>
        </th>
      );
    };
  },
  {
    name: "Table.SearchCell",
    props: {
      column: { type: Object as unknown as () => Column, required: true },
      config: { type: Object as unknown as () => IProps["config"], required: true },
      search: { type: Object as unknown as () => TableSearch, required: true },
      open: { type: Boolean, required: true },
      onFilter: { type: Function as unknown as () => IProps["onFilter"], required: true },
      onFocusCell: { type: Function as unknown as () => IProps["onFocusCell"], required: true },
    },
  },
);

export default SearchCell;
