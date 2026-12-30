import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type { IItemProps } from "./IProps";
import { isCount } from "./isCount";
import STYLE from "../../../../libs/infrastructure/shared/STYLE";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";

const Item = defineComponent(
  (props: IItemProps, { slots }) =>
    () => {
      // variables
      const { colSpan, rowSpan } = props;

      // refs
      const _itemClassName = [
        "har-grid-item",
        isCount(colSpan) ? "col-span" : undefined,
        colSpan === "full" ? "col-span-full" : undefined,
        isCount(rowSpan) ? "row-span" : undefined,
        rowSpan === "full" ? "row-span-full" : undefined,
      ];

      return (
        <div
          class={_itemClassName}
          style={STYLE.Compact({
            "--har-col-span": isCount(colSpan) ? colSpan : undefined,
            gridColumn: isCount(colSpan) || colSpan === "full" ? undefined : colSpan,
            "--har-row-span": isCount(rowSpan) ? rowSpan : undefined,
            gridRow: isCount(rowSpan) || rowSpan === "full" ? undefined : rowSpan,
          })}
        >
          {slots.default?.()}
        </div>
      );
    },
  {
    name: "GridItem",
    props: { colSpan: null, rowSpan: null },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Item;
