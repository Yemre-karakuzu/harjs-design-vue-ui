import { defineComponent, nextTick, ref, shallowRef, useId, watch } from "vue";
import type { ComponentPublicInstance } from "vue";
import type IProps from "./IProps";
import type { IInputExposed } from "../IProps";
import Input from "../Input";
import Flex from "../../../layout/grid-system/flex/Flex";
import useValidationScroll from "../../../../libs/core/application/hooks/useValidationScroll";

// Bildirilmeyen boolean nitelik şablonda boş metin olarak gelir
const isRequired = (value: unknown) => value !== undefined && value !== false;

const Pin = defineComponent(
  (props: IProps, { attrs, emit }) => {
    // refs
    const _pin = ref<HTMLDivElement | null>(null);
    const _inputs = new Map<number, IInputExposed>();

    // methods
    const toDigits = (value?: string) =>
      Array.from({ length: props.character }, (_, index) => String(value ?? "")[index] ?? "");

    // states
    const digits = shallowRef(toDigits(props.modelValue));

    // hooks
    const generatedId = useId();
    useValidationScroll(_pin, () => props.validation);

    // methods
    const setInput = (index: number) => (instance: Element | ComponentPublicInstance | null) => {
      if (instance) _inputs.set(index, instance as unknown as IInputExposed);
      else _inputs.delete(index);
    };

    // Kutu seçili kalır ki basılan rakam eskisinin yerine geçsin; seçim, değer yazıldıktan sonra yapılır
    const focusInput = (index: number) => {
      const input = _inputs.get(index);
      input?.focus();
      setTimeout(() => input?.select(), 0);
    };

    const syncDigits = () => {
      if ((props.modelValue ?? "") !== digits.value.join("")) digits.value = toDigits(props.modelValue);
    };

    const changeDigits = (next: string[]) => {
      digits.value = next;
      emit("update:modelValue", next.join(""));

      // Üst bileşen yeni değeri kabul etmezse kutular geri alınır
      nextTick(() => {
        if (props.modelValue !== undefined) syncDigits();
      });
    };

    const handleKeyDown = (index: number, event: KeyboardEvent) => {
      if (props.disabled) return;
      const { key } = event;

      if (key === "ArrowDown" || key === "ArrowLeft") {
        event.preventDefault();
        if (index > 0) focusInput(index - 1);
      } else if (key === "ArrowUp" || key === "ArrowRight") {
        event.preventDefault();
        if (index < props.character - 1) focusInput(index + 1);
      } else if (key === "Backspace") {
        event.preventDefault();
        // Dolu kutu temizlenir; boş kutuda bir önceki temizlenip ona geçilir
        const target = digits.value[index] !== "" ? index : index - 1;
        if (target < 0) return;
        changeDigits(digits.value.map((digit, order) => (order === target ? "" : digit)));
        if (target !== index) focusInput(target);
      } else if (key.length === 1 && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        if (!/[0-9]/.test(key)) return;
        changeDigits(digits.value.map((digit, order) => (order === index ? key : digit)));
        focusInput(Math.min(index + 1, props.character - 1));
      }
    };

    // Mobil klavyeler tuş bildirmez; rakam alanın kendisinden okunur
    const handleInput = (index: number, value: string) => {
      const typed = value.replace(/\D/g, "").slice(-1);
      if (!typed && value) return;
      changeDigits(digits.value.map((digit, order) => (order === index ? typed : digit)));
      if (typed) focusInput(Math.min(index + 1, props.character - 1));
    };

    const handlePaste = (index: number, event: ClipboardEvent) => {
      event.preventDefault();
      if (props.disabled) return;

      const pasted = event.clipboardData?.getData("text").trim() ?? "";
      if (!/^\d+$/.test(pasted)) return;

      const next = [...digits.value];
      const added = pasted.slice(0, props.character - index).split("");
      added.forEach((digit, order) => {
        next[index + order] = digit;
      });

      changeDigits(next);
      focusInput(Math.min(index + added.length, props.character - 1));
    };

    // effects
    watch(() => props.modelValue, syncDigits);
    watch(
      () => props.character,
      () => {
        digits.value = toDigits(props.modelValue);
      },
    );

    return () => {
      // variables
      const { id, autofocus, ...attributes } = attrs;
      const { label, validation } = props;
      const inputId = (id as string | undefined) ?? generatedId;
      const labelId = `${generatedId}-label`;
      const errorId = `${generatedId}-error`;

      // Etiket ve hata metni kutuların değil, kodun tamamınındır; bir kez yazılır
      const field = (
        <Flex gap="var(--space-10)" alignItems="center" justifyContent={label ? "flex-start" : "center"}>
          {() =>
            digits.value.map((digit, index) => (
              <Input
                key={index}
                {...attributes}
                ref={setInput(index)}
                id={index === 0 ? inputId : undefined}
                autofocus={index === 0 && autofocus !== undefined && autofocus !== false ? true : undefined}
                class={["pin-input", attributes.class]}
                color={validation?.text ? "red" : props.color}
                disabled={props.disabled}
                placeholder={digit === "" ? (props.placeholder ?? "○") : undefined}
                modelValue={digit}
                onUpdate:modelValue={(value: string) => handleInput(index, value)}
                onKeydown={(event: KeyboardEvent) => handleKeyDown(index, event)}
                onPaste={(event: ClipboardEvent) => handlePaste(index, event)}
                onFocus={(event: FocusEvent) => (event.target as HTMLInputElement).select()}
                onClick={(event: MouseEvent) => (event.currentTarget as HTMLInputElement).select()}
                autocomplete="off"
                inputmode="numeric"
              />
            ))
          }
        </Flex>
      );

      return (
        <div
          ref={_pin}
          class={["har-input-pin", { "har-input-field": label }]}
          role="group"
          aria-labelledby={label ? labelId : undefined}
          aria-describedby={validation?.text ? errorId : undefined}
        >
          {label ? (
            <label id={labelId} class="har-input-label" for={inputId}>
              {label}
              {validation || isRequired(attributes.required) ? (
                <span class="required" aria-hidden="true">
                  {" *"}
                </span>
              ) : null}
            </label>
          ) : null}
          {field}
          {validation?.text ? (
            <span id={errorId} class="har-validation-text">
              {validation.text}
            </span>
          ) : null}
        </div>
      );
    };
  },
  {
    name: "Input.Pin",
    // Nitelikler kök yerine her kutuya gider
    inheritAttrs: false,
    props: {
      character: null,
      modelValue: null,
      label: null,
      color: null,
      placeholder: null,
      validation: null,
      disabled: Boolean,
    },
    emits: { "update:modelValue": (_value: string) => true },
  },
);

export default Pin;
