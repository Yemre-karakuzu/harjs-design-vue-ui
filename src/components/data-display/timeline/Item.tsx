import { defineComponent } from "vue";
import type { SlotsType, VNodeChild } from "vue";
import type { ITimelineItemProps, ITimelineItemSlots } from "./IProps";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import Utils from "../../../libs/infrastructure/shared/Utils";
import { useTimeline } from "./context";

// 0 geçerli bir içeriktir; yalnız Vue'nun render etmediği değerler boş sayılır
const hasContent = (node: VNodeChild) => node != null && typeof node !== "boolean" && node !== "";

const Item = defineComponent(
  (props: ITimelineItemProps, { slots }) => {
    // hooks
    const timeline = useTimeline();

    return () => {
      // variables
      const title = SLOTS.Resolve(slots.title, props.title);
      const description = SLOTS.Resolve(slots.description, props.description);
      const opposite = SLOTS.Resolve(slots.opposite, props.opposite);
      const indicator = SLOTS.Resolve(slots.indicator, props.indicator);
      const isDot = !hasContent(indicator);
      const connectorType = props.config?.connector?.type ?? timeline.value.connectorType;

      // refs
      const _itemClassName: string[] = ["item"];
      if (props.config?.side) _itemClassName.push(`side-${props.config.side}`);
      _itemClassName.push(...Utils.GetClassName(undefined, undefined, props.color ?? timeline.value.color));

      return (
        <li class={_itemClassName}>
          {hasContent(opposite) ? <div class="opposite">{opposite}</div> : null}

          <div class="axis">
            <div class={["indicator", isDot ? "is-dot" : undefined]} aria-hidden={isDot || undefined}>
              {indicator}
            </div>
            <span class={["connector", connectorType]} aria-hidden="true" />
          </div>

          <div class="content">
            {hasContent(title) ? <div class="title">{title}</div> : null}
            {hasContent(description) ? <div class="description">{description}</div> : null}
            {slots.default?.()}
          </div>
        </li>
      );
    };
  },
  {
    name: "TimelineItem",
    props: {
      title: null,
      description: null,
      opposite: null,
      indicator: null,
      color: null,
      config: null,
    },
    slots: Object as SlotsType<ITimelineItemSlots>,
  },
);

export default Item;
