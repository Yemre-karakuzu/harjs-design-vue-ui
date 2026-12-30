import { computed, defineComponent, nextTick, ref, watch } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { IInputExposed, IInputSlots } from "../IProps";
import Input from "../Input";
import NUMBER from "../../../../libs/infrastructure/shared/NUMBER";
import Utils from "../../../../libs/infrastructure/shared/Utils";

const FormattedDecimal = defineComponent(
  (props: IProps, { emit, expose, slots }) => {
    // refs
    const _input = ref<IInputExposed | null>(null);

    // states
    const text = ref("");

    // hooks
    expose({
      input: computed(() => _input.value?.input ?? null),
      focus: () => _input.value?.focus(),
      select: () => _input.value?.select(),
    });

    // variables
    const formatter = computed(() => NUMBER.Decimal(props.locale, props.digits));
    const separators = computed(() => {
      const parts = new Intl.NumberFormat(props.locale).formatToParts(1000.1);
      return {
        group: parts.find((part) => part.type === "group")?.value ?? ",",
        decimal: parts.find((part) => part.type === "decimal")?.value ?? ".",
      };
    });

    // methods
    const syncText = (value: string | number | undefined) => {
      text.value = Utils.IsNullOrEmpty(value) ? "" : formatter.value.format(Number(value));
    };

    // Bir karakter seçili durur; basılan rakam metni kaydırmadan onun yerine geçer
    const selectCharacter = (start: number) => _input.value?.input?.setSelectionRange(start, start + 1);

    const handleClick = () => selectCharacter(_input.value?.input?.selectionStart ?? 0);

    const handleKeyUp = (event: KeyboardEvent) => {
      const caret = _input.value?.input?.selectionStart ?? 0;

      if (event.code === "ArrowLeft" && caret > 0) selectCharacter(caret - 1);
      else if (["ArrowRight", "ArrowUp", "ArrowDown"].includes(event.code)) selectCharacter(caret);
    };

    const handleChange = (value: string) => {
      const { group, decimal } = separators.value;
      // Yerele göre izin verilen karakterler kalır; ondalık ayırıcı gönderilen değerde hep noktadır
      const cleaned = value.replace(new RegExp(`[^0-9\\${group}\\${decimal}]`, "g"), "");
      const normalized = cleaned.replace(new RegExp(`\\${group}`, "g"), "").replace(decimal, ".");
      const parsed = parseFloat(normalized);

      text.value = cleaned === "" ? "" : formatter.value.format(Number.isNaN(parsed) ? 0 : parsed);
      emit("update:modelValue", normalized as never);

      // Üst bileşen yeni değeri kabul etmezse yazılan metin geri alınır
      nextTick(() => {
        if (props.modelValue !== undefined) syncText(props.modelValue);
      });
    };

    // effects
    watch([() => props.modelValue, formatter], () => syncText(props.modelValue));
    syncText(props.modelValue ?? props.defaultValue);

    return () => (
      <Input
        ref={_input}
        type="text"
        inputmode="decimal"
        disabled={props.disabled}
        modelValue={text.value}
        onUpdate:modelValue={handleChange}
        onClick={handleClick}
        onKeyup={handleKeyUp}
      >
        {slots}
      </Input>
    );
  },
  {
    name: "Input.FormattedDecimal",
    props: {
      modelValue: null,
      modelModifiers: null,
      defaultValue: null,
      locale: { default: "tr-TR" },
      digits: null,
      disabled: Boolean,
    },
    emits: { "update:modelValue": (_value: never) => true },
    slots: Object as SlotsType<IInputSlots>,
  },
);

export default FormattedDecimal;
