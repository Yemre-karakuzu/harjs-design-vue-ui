import { Teleport, defineComponent, ref } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import "../../../../assets/css/components/form/button-action/styles.css";
import SLOTS from "../../../../libs/infrastructure/shared/SLOTS";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";
import { Icon } from "../../../icons";
import Button from "../Button";
import useMenu from "./useMenu";

const ButtonAction = defineComponent(
  (props: IProps, { slots }) => {
    // refs
    const _trigger = ref<HTMLDivElement | null>(null);

    // hooks
    const { _list, open, menuId, toggle, handleMenuKeyDown, renderItem } = useMenu(_trigger, () =>
      _trigger.value?.querySelector("button"),
    );

    return () => {
      // variables
      const { title, icon, size, upperCase } = props;
      const defaults = { color: props.color ?? "gray", size, upperCase, icon };

      return (
        <div class="har-button-action">
          <div ref={_trigger}>
            <Button
              variant={props.variant}
              color={props._color}
              icon={props._icon ?? { element: <Icon icon="DotsThree" size={20} /> }}
              shape={title ? undefined : "square"}
              aria-haspopup="menu"
              aria-expanded={open.value}
              aria-controls={open.value ? menuId : undefined}
              onClick={toggle}
            >
              {() => title}
            </Button>
          </div>

          {open.value ? (
            <Teleport to="body">
              <div ref={_list} id={menuId} class="har-action-buttons" role="menu" onKeydown={handleMenuKeyDown}>
                {SLOTS.GetElements(slots.default?.()).map((child) => renderItem(child, defaults))}
              </div>
            </Teleport>
          ) : null}
        </div>
      );
    };
  },
  {
    name: "ButtonAction",
    props: {
      title: null,
      variant: { default: "outlined" },
      color: null,
      size: null,
      upperCase: Boolean,
      icon: null,
      _color: { default: "gray" },
      _icon: null,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default ButtonAction;
