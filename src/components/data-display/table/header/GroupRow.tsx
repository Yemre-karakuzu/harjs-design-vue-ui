import { defineComponent } from "vue";
import type { ColumnGroupSegment } from "../Helpers";

interface IProps {
  groups: ColumnGroupSegment[];
  hasDnd: boolean;
  hasSelection: boolean;
  hasSubrow: boolean;
}

const GroupRow = defineComponent(
  (props: IProps) => () => (
    <tr class="column-groups">
      {props.hasDnd ? <th class="dnd-col sticky sticky-left" data-sticky-position="left" aria-hidden="true" /> : null}
      {props.hasSelection ? (
        <th class="selection-col sticky sticky-left" data-sticky-position="left" aria-hidden="true" />
      ) : null}
      {props.hasSubrow ? (
        <th class="subrow-col sticky sticky-left" data-sticky-position="left" aria-hidden="true" />
      ) : null}

      {props.groups.map((segment) => (
        <th
          key={segment.key}
          colspan={segment.colSpan}
          class={[
            "column-group",
            segment.title ? "has-title" : "is-empty",
            segment.color ? `color-${segment.color}` : undefined,
            `align-${segment.align}`,
          ]}
          scope="colgroup"
        >
          {segment.title ? <span class="column-group-title">{segment.title}</span> : null}
        </th>
      ))}
    </tr>
  ),
  {
    name: "Table.GroupRow",
    props: {
      groups: { type: Array as unknown as () => ColumnGroupSegment[], required: true },
      hasDnd: { type: Boolean, required: true },
      hasSelection: { type: Boolean, required: true },
      hasSubrow: { type: Boolean, required: true },
    },
  },
);

export default GroupRow;
