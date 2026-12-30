import { computed, defineComponent, mergeProps, nextTick, ref, useId } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/form/switch/styles.css";
import Utils from "../../../libs/infrastructure/shared/Utils";
import useValidationScroll from "../../../libs/core/application/hooks/useValidationScroll";

const Switch = defineComponent(
  (props: IProps, { attrs, emit, expose }) => {
    // refs
    const _input = ref<HTMLInputElement | null>(null);
    const _wrapper = ref<HTMLDivElement | null>(null);

    // states
    const uncontrolled = ref(props.defaultValue ?? false);

    // hooks
    const descriptionId = useId();
    useValidationScroll(_wrapper, () => props.validation);
    expose({ input: _input, focus: () => _input.value?.focus() });

    // variables
    // modelValue prop'u geldiyse kontrollü çalış.
    const isChecked = computed(() => props.modelValue ?? uncontrolled.value);

    // methods
    const handleChange = (event: Event) => {
      const input = event.target as HTMLInputElement;
      event.stopPropagation();

      if (props.modelValue === undefined) uncontrolled.value = input.checked;
      emit("update:modelValue", input.checked);

      // Üst bileşen yeni değeri kabul etmezse tarayıcının işareti geri alınır
      nextTick(() => {
        input.checked = isChecked.value;
      });
    };

    return () => {
      // variables
      const { icon, label, description, validation, border } = props;
      const { class: className, "aria-describedby": ariaDescribedBy, ...attributes } = attrs;
      const describedBy = [ariaDescribedBy, description ? descriptionId : undefined].filter(Boolean).join(" ");

      // refs
      const _switchClassName = [
        "har-switch",
        ...Utils.GetClassName(props.variant, undefined, validation?.text ? "red" : props.color, border, props.size),
        props.disabled ? "disabled" : undefined,
        icon?.checked || icon?.unchecked ? "has-icon" : undefined,
        className,
      ];

      return (
        <div ref={_wrapper} class="har-switch-wrapper">
          <label>
            <input
              {...mergeProps(attributes, { onChange: handleChange })}
              ref={_input}
              type="checkbox"
              aria-describedby={describedBy || undefined}
              class={isChecked.value ? "checked" : "unchecked"}
              checked={isChecked.value}
              disabled={props.disabled}
            />

            <span class={_switchClassName}>
              {icon?.checked ? (
                <span class="icon checked" aria-hidden="true">
                  {icon.checked}
                </span>
              ) : null}
              <span class={["handle", `radius-${border?.radius ?? "full"}`]} />
              {icon?.unchecked ? (
                <span class="icon unchecked" aria-hidden="true">
                  {icon.unchecked}
                </span>
              ) : null}
            </span>

            {label ? <span class="label">{props.upperCase ? label.toLocaleUpperCase() : label}</span> : null}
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
    name: "Switch",
    // Nitelikler kök yerine input'a, class ise görünen anahtara gider
    inheritAttrs: false,
    props: {
      modelValue: { type: Boolean, default: undefined },
      defaultValue: Boolean,
      label: null,
      description: null,
      variant: { default: "filled" },
      color: { default: "primary" },
      border: { default: () => ({ radius: "full" as const }) },
      size: null,
      upperCase: Boolean,
      disabled: Boolean,
      validation: null,
      icon: null,
    },
    emits: { "update:modelValue": (_value: boolean) => true },
  },
);

export default Switch;
