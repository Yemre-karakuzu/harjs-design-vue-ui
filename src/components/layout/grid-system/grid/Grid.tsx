import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import Item from "./Item";
import { isCount } from "./isCount";
import STYLE from "../../../../libs/infrastructure/shared/STYLE";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";

const GridBase = defineComponent(
  (props: IProps, { slots }) =>
    () => {
      // variables
      const { columns, rows } = props;

      // refs
      const _gridClassName = [
        "har-grid",
        props.inline ? "inline-grid" : "grid",
        isCount(columns) ? "grid-columns" : undefined,
        isCount(rows) ? "grid-rows" : undefined,
        props.autoFlow ? `grid-auto-flow-${String(props.autoFlow).replace(/\s+/g, "-")}` : undefined,
        props.justifyItems ? `justify-items-${props.justifyItems}` : undefined,
        props.alignItems ? `align-items-${props.alignItems}` : undefined,
        props.justifyContent ? `justify-content-${props.justifyContent}` : undefined,
        props.alignContent ? `align-content-${props.alignContent}` : undefined,
      ];

      return (
        <div
          class={_gridClassName}
          style={STYLE.Compact({
            "--har-grid-cols": isCount(columns) ? columns : undefined,
            "--har-grid-rows": isCount(rows) ? rows : undefined,
            gridTemplateColumns: isCount(columns) ? undefined : columns,
            gridTemplateRows: isCount(rows) ? undefined : rows,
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
    name: "Grid",
    props: {
      columns: null,
      rows: null,
      autoFlow: null,
      justifyItems: null,
      alignItems: null,
      justifyContent: null,
      alignContent: null,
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

const Grid = Object.assign(GridBase, { Item });

export default Grid;
