import { computed, defineComponent, nextTick, ref, watch } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { IInputExposed, IInputSlots } from "../IProps";
import Input from "../Input";
import { formatDecimalText } from "../helpers";
import type { IDecimalFormat } from "../helpers";
import NUMBER from "../../../../libs/infrastructure/shared/NUMBER";
import Utils from "../../../../libs/infrastructure/shared/Utils";

const FormattedDecimal = defineComponent(
  (props: IProps, { emit, expose, slots }) => {
    // refs
    const _input = ref<IInputExposed | null>(null);
    /** Son yazılan değer; üst bileşen aynısını geri verirse yazılmakta olan metin bozulmaz. */
    let _typed: string | undefined;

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
    const decimalFormat = computed<IDecimalFormat>(() => {
      const integerFormatter = new Intl.NumberFormat(props.locale, { maximumFractionDigits: 0 });
      const parts = new Intl.NumberFormat(props.locale).formatToParts(1000.1);
      const { minimumFractionDigits, maximumFractionDigits } = formatter.value.resolvedOptions();

      return {
        group: parts.find((part) => part.type === "group")?.value ?? ",",
        decimal: parts.find((part) => part.type === "decimal")?.value ?? ".",
        digits: { minimum: minimumFractionDigits ?? 0, maximum: maximumFractionDigits ?? 2 },
        formatInteger: (integer) => integerFormatter.format(BigInt(integer)),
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

    const isTyped = (value: string | number | undefined) =>
      _typed !== undefined && String(value ?? "") !== "" && _typed !== "" && Number(value) === Number(_typed);

    const handleChange = (raw: string) => {
      const input = _input.value?.input;
      const next = formatDecimalText(raw, input?.selectionStart ?? raw.length, decimalFormat.value, text.value);

      _typed = next.value;
      text.value = next.text;
      emit("update:modelValue", next.value as never);

      nextTick(() => {
        // Üst bileşen yeni değeri kabul etmezse yazılan metin geri alınır
        if (props.modelValue !== undefined && !isTyped(props.modelValue)) syncText(props.modelValue);
        if (!input || text.value !== next.text) return;

        // Metin yeniden yazılınca tarayıcı imleci sona atar
        input.value = next.text;
        if (document.activeElement === input) input.setSelectionRange(next.caret, next.caret);
      });
    };

    // Alandan çıkınca yarım kalan metin ("12,") düzgün biçimini alır
    const handleBlur = () => {
      const value = _typed;
      _typed = undefined;
      if (value !== undefined) syncText(props.modelValue ?? value);
    };

    // effects
    watch([() => props.modelValue, formatter], ([value, nextFormatter], [, previousFormatter]) => {
      if (nextFormatter === previousFormatter && isTyped(value)) return;
      syncText(value);
    });
    syncText(props.modelValue ?? props.defaultValue);

    return () => (
      <Input
        ref={_input}
        type="text"
        inputmode="decimal"
        disabled={props.disabled}
        modelValue={text.value}
        onUpdate:modelValue={handleChange}
        onBlur={handleBlur}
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
