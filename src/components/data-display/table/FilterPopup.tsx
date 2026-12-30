import { Teleport, defineComponent, ref } from "vue";
import type { SlotsType } from "vue";
import useAnchoredPosition from "./popup/useAnchoredPosition";
import usePopupDismiss from "./popup/usePopupDismiss";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

interface IProps {
  open: boolean;
  coordinate: { x: number; y: number };
  label: string;
  content: () => HTMLElement | null;
  /** Panelin tetikleyicisi; yeniden basılınca panel kapanıp açılmaz. */
  trigger: () => Element | null;
  onClose: () => void;
}

const FilterPopup = defineComponent(
  (props: IProps, { slots }) => {
    // refs
    const _popup = ref<HTMLDivElement | null>(null);

    // hooks
    const position = useAnchoredPosition(
      () => props.open,
      () => props.coordinate,
      _popup,
    );
    usePopupDismiss({
      open: () => props.open,
      content: () => props.content(),
      inside: () => [_popup.value, props.trigger()],
      portals: ".har-date-calendar, .har-select-options",
      close: () => props.onClose(),
    });

    return () =>
      props.open ? (
        <Teleport to="body">
          <div
            ref={_popup}
            class="har-table-filter-popup"
            role="dialog"
            aria-label={props.label}
            style={{ top: `${position.value.y}px`, left: `${position.value.x}px` }}
          >
            {slots.default?.()}
          </div>
        </Teleport>
      ) : null;
  },
  {
    name: "Table.FilterPopup",
    props: {
      open: { type: Boolean, required: true },
      coordinate: { type: Object as unknown as () => IProps["coordinate"], required: true },
      label: { type: String, required: true },
      content: { type: Function as unknown as () => IProps["content"], required: true },
      trigger: { type: Function as unknown as () => IProps["trigger"], required: true },
      onClose: { type: Function as unknown as () => IProps["onClose"], required: true },
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default FilterPopup;
