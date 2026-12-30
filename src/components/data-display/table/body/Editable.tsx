import { computed, defineComponent, ref, watch } from "vue";
import type { Column, Config, Row } from "../IProps";
import Checkbox from "../../../form/checkbox";
import DatePicker from "../../../form/date-picker";
import Input from "../../../form/input";
import Select from "../../../form/select";
import { ExtractKey, GetColumnValue, PatchColumnValue } from "../Helpers";
import type { Option } from "../../../../libs/infrastructure/types";

type CellValue = string | number | boolean | undefined;

interface IProps {
  column: Column;
  item: Row;
  trackByValue: string;
  config: Config<Row>;
  onEditable: (item: Row, trackByValue: string, currentKey?: keyof Row | null) => void;
}

const Editable = defineComponent(
  (props: IProps) => {
    // variables
    const itemValue = computed(() => GetColumnValue(props.item, props.column.key));
    const editor = computed(() => props.column.editable?.(props.item));

    // states
    // Yazılan değer, üst bileşen satırı güncelleyene kadar hücrede kalır
    const cellValue = ref(itemValue.value as CellValue);

    // methods
    const commit = (value: unknown) => {
      props.onEditable(
        PatchColumnValue(props.item, props.column.key, value),
        props.trackByValue,
        ExtractKey<Row>(props.column.key),
      );
    };

    const handleChange = (value: CellValue, patch: unknown = value) => {
      cellValue.value = value;
      commit(patch);
    };

    // effects
    watch(itemValue, (value) => (cellValue.value = value as CellValue));

    return () => {
      if (!editor.value) return null;

      // variables
      const { type, options = [], method, where } = editor.value;
      const { locale, validation } = props.config;
      const name = String(ExtractKey<Row>(props.column.key) ?? "");
      const common = {
        validation: {
          text: (validation?.errors as Record<string, string> | undefined)?.[`${name}_${props.trackByValue}`],
        },
        disabled: Boolean(where),
      };
      const text = String(cellValue.value ?? "");
      const value = itemValue.value;

      switch (type) {
        case "string":
          return (
            <Input
              {...common}
              variant="borderless"
              modelValue={text}
              onUpdate:modelValue={(next: string) => handleChange(next)}
            />
          );
        case "number":
          return (
            <Input
              {...common}
              variant="borderless"
              modelValue={text}
              onUpdate:modelValue={(next: string) => handleChange(Number(next))}
            />
          );
        case "boolean":
          return (
            <Checkbox
              {...common}
              variant="outlined"
              color="blue"
              modelValue={Boolean(cellValue.value)}
              onUpdate:modelValue={(next) => handleChange(next)}
            />
          );
        case "decimal":
          return (
            <Input.Decimal
              {...common}
              variant="borderless"
              name={name}
              modelValue={text}
              onUpdate:modelValue={(next: string) => handleChange(next, Number(next))}
              locale={locale}
            />
          );
        case "input-formatted-decimal":
          return (
            <Input.FormattedDecimal
              {...common}
              variant="borderless"
              name={name}
              modelValue={text}
              onUpdate:modelValue={(next: string) => handleChange(next, Number(next))}
              locale={locale}
            />
          );
        case "date-picker":
          return (
            <DatePicker
              {...common}
              variant="borderless"
              modelValue={text}
              onUpdate:modelValue={(next: string) => handleChange(next)}
              config={{ locale }}
            />
          );
        case "single-select":
          return (
            <Select
              {...common}
              variant="borderless"
              modelValue={options.find((option) => option.value === value)}
              options={options}
              onClick={() => void method?.()}
              onUpdate:modelValue={(option: Option | undefined) => commit(option?.value)}
              config={{ clear: true, locale }}
            />
          );
        case "multiple-select":
          return (
            <Select
              {...common}
              variant="borderless"
              modelValue={Array.isArray(value) ? options.filter((option) => value.includes(option.value)) : []}
              options={options}
              onClick={() => void method?.()}
              onUpdate:modelValue={(selected: Option[]) => commit(selected.map((option) => option.value))}
              config={{ clear: true, locale }}
              multiple
            />
          );
        default:
          return null;
      }
    };
  },
  {
    name: "Table.Editable",
    props: {
      column: { type: Object as unknown as () => Column, required: true },
      item: { type: Object as unknown as () => Row, required: true },
      trackByValue: { type: String, required: true },
      config: { type: Object as unknown as () => IProps["config"], required: true },
      onEditable: { type: Function as unknown as () => IProps["onEditable"], required: true },
    },
  },
);

export default Editable;
