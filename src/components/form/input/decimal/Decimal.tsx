import { computed, defineComponent, nextTick, ref, watch } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { IInputExposed, IInputSlots } from "../IProps";
import Input from "../Input";
import Utils from "../../../../libs/infrastructure/shared/Utils";

const Decimal = defineComponent(
  (props: IProps, { emit, expose, slots }) => {
    // refs
    const _input = ref<IInputExposed | null>(null);
    let _lastEmitted: string | null = null;

    // states
    const text = ref("");

    // hooks
    expose({
      input: computed(() => _input.value?.input ?? null),
      focus: () => _input.value?.focus(),
      select: () => _input.value?.select(),
    });

    // variables
    const decimalSeparator = computed(
      () =>
        new Intl.NumberFormat(props.locale).formatToParts(1.1).find((part) => part.type === "decimal")?.value ?? ".",
    );

    // methods
    const syncText = (value: string | number | undefined) => {
      if (Utils.IsNullOrEmpty(value)) {
        text.value = "";
        return;
      }

      // Üst bileşen az önce gönderilen değeri (farklı biçimde de olsa) yansıtıyorsa yazılmakta olan metin ezilmez.
      if (_lastEmitted !== null && !Number.isNaN(Number(value)) && Number(value) === Number(_lastEmitted)) return;

      text.value = String(value).replace(".", decimalSeparator.value);
    };

    const handleChange = (value: string) => {
      const separator = decimalSeparator.value;
      let next = value.replace(new RegExp(`[^0-9\\${separator}-]`, "g"), "");
      if (next.includes("-")) next = (next.startsWith("-") ? "-" : "") + next.replace(/-/g, "");

      const parts = next.split(separator);
      if (parts.length > 2) next = parts[0] + separator + parts.slice(1).join("");

      text.value = next;
      _lastEmitted = next.replace(separator, ".");
      emit("update:modelValue", _lastEmitted as never);

      // Üst bileşen yeni değeri kabul etmezse yazılan metin geri alınır
      nextTick(() => {
        if (props.modelValue !== undefined) syncText(props.modelValue);
      });
    };

    // effects
    watch([() => props.modelValue, decimalSeparator], () => syncText(props.modelValue));
    syncText(props.modelValue ?? props.defaultValue);

    return () => (
      <Input
        ref={_input}
        type="text"
        inputmode="decimal"
        disabled={props.disabled}
        modelValue={text.value}
        onUpdate:modelValue={handleChange}
      >
        {slots}
      </Input>
    );
  },
  {
    name: "Input.Decimal",
    props: {
      modelValue: null,
      modelModifiers: null,
      defaultValue: null,
      locale: { default: "tr-TR" },
      disabled: Boolean,
    },
    emits: { "update:modelValue": (_value: never) => true },
    slots: Object as SlotsType<IInputSlots>,
  },
);

export default Decimal;
