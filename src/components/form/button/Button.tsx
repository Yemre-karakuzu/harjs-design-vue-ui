import { defineComponent, ref } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/form/button/styles.css";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import Utils from "../../../libs/infrastructure/shared/Utils";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

const Button = defineComponent(
  (props: IProps, { slots }) => {
    // refs
    const _button = ref<HTMLButtonElement | null>(null);

    // methods
    const handleClick = () => {
      const _current = _button.value;
      const addClass = "active";

      // Disabled veya loading durumunda düğme native olarak disabled'dır, click hiç gelmez.
      if (!_current || _current.classList.contains(addClass)) return;

      _current.classList.add(addClass);
      setTimeout(() => _current.classList.remove(addClass), 750);
    };

    return () => {
      // variables
      const children = slots.default?.();
      const text = SLOTS.GetText(children);
      const iconAtEnd = !props.loading && props.icon?.position === "end";

      const _buttonClassName: string[] = [
        "har-button",
        ...Utils.GetClassName(
          props.variant,
          undefined,
          props.color,
          props.border,
          props.size,
          props.loading ? undefined : props.icon,
        ),
      ];

      if (SLOTS.IsEmpty(children)) _buttonClassName.push("no-content");
      if (props.fullWidth) _buttonClassName.push("full-width");
      if (props.align) _buttonClassName.push(`align-${props.align}`);
      if (props.shape) _buttonClassName.push("shape", props.shape);
      if (props.position) _buttonClassName.push(props.position.type, ...props.position.inset);
      if (props.disabled) _buttonClassName.push("disabled");
      if (props.loading) _buttonClassName.push("loading", "icon", "icon-start");
      if (!props.loading && props.config?.endIcon) _buttonClassName.push("has-end-icon");

      const graphic = props.loading ? (
        <span class="har-button-spinner">{props.spinner ?? <span class="har-button-spinner-track" />}</span>
      ) : (
        props.icon?.element
      );
      const label = props.shape ? null : (
        <span>{props.upperCase && text !== undefined ? text.toLocaleUpperCase() : children}</span>
      );

      return (
        <button
          ref={_button}
          type="button"
          class={_buttonClassName}
          disabled={props.disabled || props.loading}
          onClick={handleClick}
        >
          <span class="text">
            {iconAtEnd ? [label, graphic] : [graphic, label, props.loading ? null : props.config?.endIcon]}
          </span>
        </button>
      );
    };
  },
  {
    name: "Button",
    props: {
      variant: { default: "filled" },
      shape: null,
      color: { default: "primary" },
      border: { default: () => ({ radius: "4" as const }) },
      size: { default: "md" },
      position: null,
      align: null,
      fullWidth: Boolean,
      icon: null,
      upperCase: Boolean,
      loading: Boolean,
      disabled: Boolean,
      spinner: null,
      config: null,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Button;
