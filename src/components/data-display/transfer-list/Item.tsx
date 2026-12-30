import { defineComponent } from "vue";
import type { VNodeChild } from "vue";
import type IProps from "./IProps";
import type { ITransferListRenderInfo } from "./IProps";
import { Icon } from "../../icons";
import Checkbox from "../../form/checkbox";
import { getSelectionSummary } from "./helpers";
import type { TransferListKey, TransferListRow, TransferListSide } from "./helpers";

interface IItemProps {
  row: TransferListRow<object>;
  side: TransferListSide;
  selected: ReadonlySet<TransferListKey>;
  renderItem: (item: object, info: ITransferListRenderInfo<object>) => VNodeChild;
  icons: NonNullable<IProps<object>["config"]>["icons"];
  checkbox: boolean;
  counter: boolean;
  /** Panelde grup varsa yapraklar da ok genişliği kadar içeride başlar. */
  indent: boolean;
  disabled: boolean;
  tabbable: boolean;
  onToggle: () => void;
  onExpand: () => void;
  onItemFocus: () => void;
  onItemKeydown: (event: KeyboardEvent) => void;
}

// Kullanıcının render ettiği düğme, bağlantı gibi öğeler satırı seçmeden kendi işini yapar.
const INTERACTIVE = "a, button, input, select, textarea, label, [role='button']";

const Item = defineComponent(
  (props: IItemProps) => {
    // methods
    const handleClick = (event: MouseEvent) => {
      const interactive = (event.target as Element).closest(INTERACTIVE);
      if (interactive && (event.currentTarget as Element).contains(interactive)) return;

      props.onToggle();
    };

    const handleExpand = (event: MouseEvent) => {
      event.stopPropagation();
      props.onExpand();
    };

    return () => {
      // variables
      const { row, selected, icons } = props;
      const { node, level, index, siblings, expanded } = row;
      const summary = getSelectionSummary([node], selected);
      const isDisabled = props.disabled || summary.enabled === 0;
      const isSelected = summary.state === "all";
      const isPartial = summary.state === "some";
      const expandIcon = icons?.expand ?? <Icon icon="CaretRight" size={16} />;

      // refs
      const _itemClassName: string[] = ["item"];
      if (node.group) _itemClassName.push("is-group");
      if (expanded) _itemClassName.push("is-expanded");
      if (isSelected) _itemClassName.push("is-selected");
      if (isDisabled) _itemClassName.push("is-disabled");

      return (
        <div
          class={_itemClassName}
          role="treeitem"
          data-key={String(node.key)}
          aria-level={level + 1}
          aria-posinset={index + 1}
          aria-setsize={siblings}
          aria-expanded={node.group ? expanded : undefined}
          aria-checked={props.checkbox ? (isPartial ? "mixed" : isSelected) : undefined}
          aria-selected={props.checkbox ? undefined : isSelected}
          aria-disabled={isDisabled || undefined}
          tabindex={props.tabbable ? 0 : -1}
          style={{ "--_level": level }}
          onClick={handleClick}
          onFocus={props.onItemFocus}
          onKeydown={props.onItemKeydown}
        >
          {node.group ? (
            <span
              class={["expander", icons?.collapse ? undefined : "is-rotating"]}
              aria-hidden="true"
              onClick={handleExpand}
            >
              {expanded && icons?.collapse ? icons.collapse : expandIcon}
            </span>
          ) : props.indent ? (
            <span class="expander-space" aria-hidden="true" />
          ) : null}

          {/* Durumu satırın kendisi (aria-checked) bildirir; checkbox yalnız görünümdür, tıklamayı satır karşılar */}
          {props.checkbox ? (
            <span class="check" aria-hidden="true">
              <Checkbox
                modelValue={isSelected}
                indeterminate={isPartial}
                disabled={isDisabled}
                tabindex={-1}
                readonly
              />
            </span>
          ) : null}

          <div class="content">
            {props.renderItem(node.item, {
              index,
              side: props.side,
              level,
              group: node.group,
              expanded,
              disabled: isDisabled,
              selected: isSelected,
              indeterminate: isPartial,
              selectedCount: summary.selected,
              totalCount: summary.total,
              parents: node.parents,
            })}
          </div>

          {node.group && props.counter ? (
            <span class="counter">
              {summary.selected}/{summary.total}
            </span>
          ) : null}
        </div>
      );
    };
  },
  {
    name: "TransferList.Item",
    props: {
      row: { type: Object, required: true },
      side: { required: true },
      selected: { required: true },
      renderItem: { required: true },
      icons: null,
      checkbox: Boolean,
      counter: Boolean,
      indent: Boolean,
      disabled: Boolean,
      tabbable: Boolean,
      onToggle: { required: true },
      onExpand: { required: true },
      onItemFocus: { required: true },
      onItemKeydown: { required: true },
    },
  },
);

export default Item;
