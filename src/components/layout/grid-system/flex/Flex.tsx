import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import STYLE from "../../../../libs/infrastructure/shared/STYLE";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";

const Flex = defineComponent(
  (props: IProps, { slots }) =>
    () => {
      // refs
      const _flexClassName = [
        "har-flex",
        props.inline ? "inline-flex" : "flex",
        props.flexDirection ? `flex-direction-${props.flexDirection}` : undefined,
        props.flexWrap ? `flex-wrap-${props.flexWrap}` : undefined,
        props.justifyContent ? `justify-content-${props.justifyContent}` : undefined,
        props.alignItems ? `align-items-${props.alignItems}` : undefined,
        props.alignContent ? `align-content-${props.alignContent}` : undefined,
        props.alignSelf ? `align-self-${props.alignSelf}` : undefined,
      ];

      return (
        <div
          class={_flexClassName}
          style={STYLE.Compact({
            flex: props.flex,
            flexGrow: props.flexGrow,
            flexShrink: props.flexShrink,
            flexBasis: STYLE.ToLength(props.flexBasis),
            gap: STYLE.ToLength(props.gap),
            rowGap: STYLE.ToLength(props.rowGap),
            columnGap: STYLE.ToLength(props.columnGap),
            width: STYLE.ToLength(props.width),
            height: STYLE.ToLength(props.height),
          })}
        >
          {slots.default?.()}
        </div>
      );
    },
  {
    name: "Flex",
    props: {
      flexDirection: { default: "row" },
      flexWrap: { default: "nowrap" },
      justifyContent: { default: "flex-start" },
      alignItems: { default: "stretch" },
      alignContent: null,
      alignSelf: null,
      flex: null,
      flexGrow: null,
      flexShrink: null,
      flexBasis: null,
      gap: null,
      rowGap: null,
      columnGap: null,
      width: null,
      height: null,
      inline: Boolean,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Flex;
