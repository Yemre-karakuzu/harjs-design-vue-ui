import { defineComponent, mergeProps, nextTick, ref, useId, watch } from "vue";
import type Props from "./Props";
import "../../../assets/css/components/form/checkbox/styles.css";
import Utils from "../../../libs/infrastructure/shared/Utils";
import useValidationScroll from "../../../libs/core/application/hooks/useValidationScroll";

const Checkbox = defineComponent(
  (props: Props, { attrs, emit, expose }) => {
    // refs
    const _input = ref<HTMLInputElement | null>(null);
    const _wrapper = ref<HTMLDivElement | null>(null);
    // Kontrolsüz çalışırken işareti tarayıcı tutar; yalnız ilk değer yazılır
    const _initial = props.defaultValue;

    // hooks
    const descriptionId = useId();
    useValidationScroll(_wrapper, () => props.validation);
    expose({ input: _input, focus: () => _input.value?.focus() });

    // methods
    // indeterminate yalnızca DOM property'si olarak ayarlanabilir; checked ile aynı anda etkin olmaz.
    const syncIndeterminate = () => {
      if (_input.value) _input.value.indeterminate = !!props.indeterminate && !_input.value.checked;
    };

    const handleChange = (event: Event) => {
      const input = event.target as HTMLInputElement;
      event.stopPropagation();
      emit("update:modelValue", input.checked);

      // Üst bileşen yeni değeri kabul etmezse tarayıcının işareti geri alınır
      nextTick(() => {
        if (props.modelValue === undefined) return;
        input.checked = props.modelValue;
        syncIndeterminate();
      });
    };

    // effects
    watch([_input, () => props.indeterminate, () => props.modelValue], syncIndeterminate, { flush: "post" });

    return () => {
      // variables
      const { label, description, validation } = props;
      const { class: className, "aria-describedby": ariaDescribedBy, ...attributes } = attrs;
      const describedBy = [ariaDescribedBy, description ? descriptionId : undefined].filter(Boolean).join(" ");

      // refs
      const _checkboxClassName = [
        "har-checkbox",
        ...Utils.GetClassName(
          props.variant,
          undefined,
          validation?.text ? "red" : props.color,
          props.border,
          props.size,
        ),
        className,
        props.disabled ? "disabled" : undefined,
      ];

      return (
        <div ref={_wrapper} class="har-checkbox-wrapper">
          <label>
            <input
              {...mergeProps({ type: "checkbox" }, attributes, { onChange: handleChange })}
              ref={_input}
              aria-describedby={describedBy || undefined}
              checked={props.modelValue ?? _initial}
              disabled={props.disabled}
            />

            <span>
              <span class={_checkboxClassName} />

              {label ? <span class="label">{props.upperCase ? label.toLocaleUpperCase() : label}</span> : null}
            </span>
          </label>

          {description ? (
            <span id={descriptionId} class="description">
              {description}
            </span>
          ) : null}

          {validation?.text ? <div class="har-validation-text">{validation.text}</div> : null}
        </div>
      );
    };
  },
  {
    name: "Checkbox",
    // Nitelikler kök yerine input'a, class ise görünen kutuya gider
    inheritAttrs: false,
    props: {
      modelValue: { type: Boolean, default: undefined },
      defaultValue: Boolean,
      label: null,
      description: null,
      indeterminate: Boolean,
      variant: { default: "filled" },
      color: { default: "primary" },
      border: { default: () => ({ radius: "4" as const }) },
      size: { default: "sm" },
      upperCase: Boolean,
      disabled: Boolean,
      validation: null,
    },
    emits: { "update:modelValue": (_value: boolean) => true },
  },
);

export default Checkbox;
