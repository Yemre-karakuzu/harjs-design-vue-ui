import { computed, defineComponent, provide } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/timeline/styles.css";
import Utils from "../../../libs/infrastructure/shared/Utils";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";
import { TimelineContext } from "./context";
import Item from "./Item";

const TimelineBase = defineComponent(
  (props: IProps, { slots }) => {
    // hooks
    provide(
      TimelineContext,
      computed(() => ({
        color: props.color ?? "primary",
        connectorType: props.config?.connector?.type ?? "solid",
      })),
    );

    return () => {
      // refs
      const _timelineClassName: string[] = [
        "har-timeline",
        `side-${props.config?.side ?? "end"}`,
        ...Utils.GetClassName(props.variant, undefined, undefined, props.border, props.size),
      ];
      if (props.config?.connector?.last) _timelineClassName.push("has-last-connector");

      return (
        // list-style: none, Safari'de liste rolünü kaldırdığı için rol açıkça verilir
        <ol role="list" class={_timelineClassName}>
          {slots.default?.()}
        </ol>
      );
    };
  },
  {
    name: "Timeline",
    props: {
      variant: { default: "filled" },
      color: { default: "primary" },
      size: { default: "md" },
      border: { default: () => ({ radius: "full" as const }) },
      config: null,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

const Timeline = Object.assign(TimelineBase, { Item });

export default Timeline;
