import { computed, defineComponent, ref } from "vue";
import type { Column, Config, NumberRangeValue, Row } from "../IProps";
import { VALUELESS_OPERATORS } from "../state/useTableSearch";
import type { TableSearch } from "../state/useTableSearch";
import type { DateRangeValue } from "../../../form/date-picker/Props";
import Button from "../../../form/button";
import Checkbox from "../../../form/checkbox";
import DatePicker from "../../../form/date-picker";
import Input from "../../../form/input";
import SearchField from "../../../form/search-field";
import Select from "../../../form/select";
import Flex from "../../../layout/grid-system/flex/Flex";
import { ExtractKey } from "../Helpers";
import { FilterOperator } from "../../../../libs/infrastructure/shared/Enums";
import type { FilterDataType, Option } from "../../../../libs/infrastructure/types";
import useTranslation from "../../../../libs/core/application/hooks/useTranslation";
import type ITableLocale from "../../../../libs/core/application/locales/table/ITableLocale";
import TableTR from "../../../../libs/core/application/locales/table/tr";
import TableEN from "../../../../libs/core/application/locales/table/en";

const OPERATORS = [
  [FilterOperator.Contains, "Table.Filters.Where.Input.Item.1.Text"],
  [FilterOperator.DoesNotContains, "Table.Filters.Where.Input.Item.2.Text"],
  [FilterOperator.Equals, "Table.Filters.Where.Input.Item.3.Text"],
  [FilterOperator.DoesNotEquals, "Table.Filters.Where.Input.Item.4.Text"],
  [FilterOperator.BeginsWith, "Table.Filters.Where.Input.Item.5.Text"],
  [FilterOperator.EndsWith, "Table.Filters.Where.Input.Item.6.Text"],
  [FilterOperator.Blank, "Table.Filters.Where.Input.Item.7.Text"],
  [FilterOperator.NotBlank, "Table.Filters.Where.Input.Item.8.Text"],
] as const;

interface IProps {
  column: Column;
  dataType: FilterDataType;
  config: Config<Row>;
  search: TableSearch;
}

/** Filtre menüsünün içi; sütunun veri tipine göre koşul, sayı aralığı, tarih aralığı ya da seçenek listesi. */
const FilterContent = defineComponent(
  (props: IProps) => {
    // states
    const optionText = ref("");

    // hooks
    const { t } = useTranslation<ITableLocale>(() => String(props.config.locale ?? "tr"), {
      tr: { ...TableTR },
      en: { ...TableEN },
    });

    // variables
    const key = computed(() => String(ExtractKey<Row>(props.column.key) ?? ""));
    const value = computed(() => props.search.getParam(key.value)?.value);
    const operatorOptions = computed<Option[]>(() =>
      OPERATORS.map(([operator, text]) => ({ value: operator, text: t(text) })),
    );

    // methods
    const handleRange = (edge: keyof NumberRangeValue, text: string | number) => {
      const range = (
        typeof value.value === "object" && !("start" in value.value) ? value.value : {}
      ) as NumberRangeValue;
      const number = String(text).trim() === "" ? undefined : Number(text);
      props.search.search(key.value, { ...range, [edge]: Number.isNaN(number) ? undefined : number }, props.dataType);
    };

    const handleClear = () => {
      optionText.value = "";
      props.search.clear(key.value);
    };

    const renderText = () => {
      // variables
      const operator = props.search.getOperator(key.value);
      const [defaultOption] = operatorOptions.value;
      const selected = operatorOptions.value.find((option) => option.value === operator) ?? defaultOption;

      return (
        <Flex flexDirection="column" gap="var(--space-8)">
          {() => [
            <Select
              modelValue={selected}
              options={operatorOptions.value}
              // Çarpı koşulu temizler: varsayılana (İçerir) döner
              onUpdate:modelValue={(option: Option | undefined) =>
                props.search.setOperator(key.value, (option ?? defaultOption).value as FilterOperator)
              }
              placeholder={t("Table.Filters.Where.Input.Placeholder")}
              // Varsayılan koşul seçiliyken temizlenecek bir şey yok, çarpı gösterilmez
              config={{ clear: selected !== defaultOption, locale: props.config.locale }}
            />,
            <Input
              modelValue={typeof value.value === "object" ? "" : String(value.value ?? "")}
              onUpdate:modelValue={(text: string) => props.search.search(key.value, text, props.dataType)}
              placeholder={t("Table.Filters.Search.Input.Placeholder")}
              disabled={VALUELESS_OPERATORS.includes(operator)}
            />,
          ]}
        </Flex>
      );
    };

    const renderNumber = () => {
      // variables
      const range = (typeof value.value === "object" ? value.value : {}) as NumberRangeValue;

      const renderEdge = (edge: keyof NumberRangeValue, label: string) => (
        <Input
          type="number"
          inputmode="decimal"
          modelValue={range[edge] ?? ""}
          onUpdate:modelValue={(text: string | number) => handleRange(edge, text)}
          placeholder={label}
          aria-label={label}
        />
      );

      return (
        <Flex gap="var(--space-8)" alignItems="center" class="number-range">
          {() => [
            renderEdge("min", t("Table.Filters.Number.Min.Placeholder")),
            <span class="range-separator" aria-hidden="true">
              –
            </span>,
            renderEdge("max", t("Table.Filters.Number.Max.Placeholder")),
          ]}
        </Flex>
      );
    };

    const renderDateRange = () => (
      <DatePicker
        variant="filled"
        color="white"
        modelValue={typeof value.value === "object" && "start" in value.value ? value.value : { start: "", end: "" }}
        onUpdate:modelValue={(range: DateRangeValue) => props.search.search(key.value, range, props.dataType)}
        direction="row"
        multiple
        config={{
          locale: props.config.locale,
          isClock: props.dataType === "datetime-local-multiple",
          isFooterButton: true,
          step: { minutes: props.column.config?.step?.minutes },
        }}
      />
    );

    const renderOptions = () => {
      // variables
      const locale = props.config.locale as string | undefined;
      const checked = new Set(props.search.getOptions(key.value).map((option) => String(option.value)));
      const options = (props.column.filters ?? []).filter((option) =>
        option.text.toLocaleLowerCase(locale).includes(optionText.value.toLocaleLowerCase(locale)),
      );
      const placeholder = t("Table.Filters.Search.Input.Placeholder");

      return (
        <Flex flexDirection="column" gap="var(--space-8)">
          {() => [
            <SearchField
              size="sm"
              modelValue={optionText.value}
              onUpdate:modelValue={(text) => (optionText.value = text)}
              placeholder={placeholder}
              aria-label={placeholder}
              config={{ locale: props.config.locale }}
            />,
            <div class="checkboxes-field" role="group" aria-label={props.column.title}>
              <Flex flexDirection="column" gap="var(--space-8)">
                {() =>
                  options.length > 0 ? (
                    options.map((option) => (
                      <Checkbox
                        key={`filter-check-${String(option.value)}`}
                        variant="filled"
                        color="primary"
                        size="xs"
                        label={option.text}
                        name={key.value}
                        value={String(option.value)}
                        modelValue={checked.has(String(option.value))}
                        onUpdate:modelValue={(isChecked) =>
                          props.search.toggleOption(key.value, String(option.value), isChecked)
                        }
                      />
                    ))
                  ) : (
                    <span class="empty">{t("Table.Filters.Empty.Text")}</span>
                  )
                }
              </Flex>
            </div>,
          ]}
        </Flex>
      );
    };

    const renderFilter = () => {
      switch (props.dataType) {
        case "string":
          return renderText();
        case "number":
          return renderNumber();
        case "date-multiple":
        case "datetime-local-multiple":
          return renderDateRange();
        case "object":
        case "boolean":
          return renderOptions();
        default:
          return null;
      }
    };

    return () => (
      <div class="content">
        <div class="filter-header">
          <span class="title">{props.column.title}</span>
          <Button
            variant="borderless"
            color="primary"
            size="xs"
            disabled={value.value === undefined && props.search.getOptions(key.value).length === 0}
            onClick={handleClear}
          >
            {() => t("Table.Filters.Clear.Text")}
          </Button>
        </div>
        {renderFilter()}
      </div>
    );
  },
  {
    name: "Table.FilterContent",
    props: {
      column: { type: Object as unknown as () => Column, required: true },
      dataType: { type: String as unknown as () => FilterDataType, required: true },
      config: { type: Object as unknown as () => IProps["config"], required: true },
      search: { type: Object as unknown as () => TableSearch, required: true },
    },
  },
);

export default FilterContent;
