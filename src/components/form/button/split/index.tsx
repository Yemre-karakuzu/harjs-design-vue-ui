import { Teleport, defineComponent, mergeProps, ref } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import "../../../../assets/css/components/form/button-action/styles.css";
import "../../../../assets/css/components/form/button-split/styles.css";
import SLOTS from "../../../../libs/infrastructure/shared/SLOTS";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";
import { Icon } from "../../../icons";
import Button from "../Button";
import useMenu from "../action/useMenu";

const ButtonSplit = defineComponent(
  (props: IProps, { attrs, slots }) => {
    // refs
    const _wrapper = ref<HTMLDivElement | null>(null);

    // hooks
    const { _list, open, menuId, close, toggle, handleMenuKeyDown, renderItem } = useMenu(_wrapper, () =>
      _wrapper.value?.querySelector<HTMLButtonElement>(".split-trigger"),
    );

    return () => {
      // variables
      const { variant, color, size, border, upperCase, loading, disabled } = props;
      const { class: className, ...attributes } = attrs;
      // Slot'taki düğmeler menüye, geri kalan içerik ana düğmenin etiketine gider
      const nodes = SLOTS.Flatten(slots.default?.());
      const items = nodes.filter((node) => node.type === Button);
      const label = nodes.filter((node) => node.type !== Button);

      return (
        <div ref={_wrapper} class={["har-button-split", props.fullWidth ? "full-width" : undefined, className]}>
          <Button
            {...mergeProps({ onClick: close }, attributes)}
            class="split-main"
            variant={variant}
            color={color}
            size={size}
            border={border}
            icon={props.icon}
            upperCase={upperCase}
            loading={loading}
            spinner={props.spinner}
            disabled={disabled}
            align={props.align}
            config={props.config}
          >
            {() => label}
          </Button>

          <Button
            class="split-trigger"
            variant={variant}
            color={color}
            size={size}
            border={border}
            disabled={disabled || loading}
            shape="square"
            aria-haspopup="menu"
            aria-expanded={open.value}
            aria-controls={open.value ? menuId : undefined}
            icon={{ element: <Icon icon="ChevronDown" size={20} /> }}
            onClick={toggle}
          />

          {open.value ? (
            <Teleport to="body">
              <div ref={_list} id={menuId} class="har-action-buttons" role="menu" onKeydown={handleMenuKeyDown}>
                {items.map((child) => renderItem(child, { color: "gray", size, upperCase }))}
              </div>
            </Teleport>
          ) : null}
        </div>
      );
    };
  },
  {
    name: "ButtonSplit",
    // Nitelikler ana düğmeye, class köke gider
    inheritAttrs: false,
    props: {
      variant: { default: "outlined" },
      color: { default: "gray" },
      size: null,
      border: null,
      icon: null,
      upperCase: Boolean,
      loading: Boolean,
      spinner: null,
      disabled: Boolean,
      fullWidth: Boolean,
      align: null,
      config: null,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default ButtonSplit;
