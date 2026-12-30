import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type { IRibbonProps } from "./IProps";
import Utils from "../../../libs/infrastructure/shared/Utils";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

const BadgeRibbon = defineComponent(
  (props: IRibbonProps, { slots }) =>
    () => {
      // refs
      const _ribbonClassName: string[] = [
        "har-badge-ribbon-host",
        `placement-${props.placement}`,
        ...Utils.GetClassName(undefined, props.color ? undefined : props.status, props.color),
      ];
      if (props.disabled) _ribbonClassName.push("disabled");

      return (
        <div class={_ribbonClassName}>
          {slots.default?.()}
          <span class="har-badge-ribbon">{props.text}</span>
        </div>
      );
    },
  {
    name: "BadgeRibbon",
    props: {
      text: { required: true },
      status: { default: "danger" },
      color: null,
      placement: { default: "end" },
      disabled: Boolean,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default BadgeRibbon;
