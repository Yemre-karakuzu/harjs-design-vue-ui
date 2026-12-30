"use client";

import { computed, defineComponent, ref, useId, watch } from "vue";
import type { ComponentPublicInstance, VNodeChild } from "vue";
import type Props from "./Props";
import type { ITreeViewRenderInfo, TreeViewSize } from "./Props";
import type { Color } from "../../../libs/infrastructure/types";
import { Icon } from "../../icons";
import Button from "../../form/button";
import Checkbox from "../../form/checkbox";
import Spinner from "../../feedback/spinner";
import type { TreeViewKey, TreeViewNode, TreeViewSummary } from "./helpers";

/** Bütün düğümlerin paylaştığı durum ve işleyiciler. */
export interface ITreeViewShared {
  renderItem: (item: object, info: ITreeViewRenderInfo<object>) => VNodeChild;
  size: TreeViewSize;
  color: Color;
  disabled: boolean;
  checkbox: boolean;
  animation: boolean;
  icons: NonNullable<Props<object>["config"]>["icons"];
  /** Ağaçta grup varsa uç öğeler de ok genişliği kadar içeride başlar. */
  hasGroup: boolean;
  tabbableKey?: TreeViewKey;
  selected: ReadonlySet<TreeViewKey>;
  summaries: ReadonlyMap<TreeViewKey, TreeViewSummary>;
  status: ReadonlyMap<TreeViewKey, "loading" | "error">;
  texts: { groupEmpty: VNodeChild; loadError: string; retry: string };
  isExpanded: (key: TreeViewKey) => boolean;
  register: (key: TreeViewKey, element: Element | ComponentPublicInstance | null) => void;
  onClick: (event: MouseEvent, node: TreeViewNode<object>) => void;
  onKeyDown: (event: KeyboardEvent, node: TreeViewNode<object>) => void;
  onFocus: (key: TreeViewKey) => void;
  onExpand: (node: TreeViewNode<object>) => void;
  onCheck: (node: TreeViewNode<object>) => void;
  onRetry: (node: TreeViewNode<object>) => void;
}

interface INodeProps {
  node: TreeViewNode<object>;
  level: number;
  index: number;
  siblings: number;
  shared: ITreeViewShared;
}

const ICON_SIZE = { xs: 12, sm: 16, md: 16, lg: 20 } as const;
const CHECKBOX_SIZE = { xs: "xs", sm: "xs", md: "sm", lg: "md" } as const;

const Node = defineComponent(
  (props: INodeProps) => {
    // variables
    const failed = computed(() => props.shared.status.get(props.node.key) === "error");
    // Yüklenmemiş grup, alt öğeleri (ya da hata mesajı) gelene kadar kapalı görünür
    const open = computed(
      () => props.node.group && props.shared.isExpanded(props.node.key) && (!props.node.lazy || failed.value),
    );
    // İlk render'da zaten açık olan grup animasyonsuz görünür
    const openedOnMount = open.value;

    // states
    // Kapanma animasyonu için bir kez açılan grubun içeriği DOM'da kalır
    const mounted = ref(open.value);

    // hooks
    const subitemsId = useId();

    // methods
    const handleExpand = (event: MouseEvent) => {
      event.stopPropagation();
      props.shared.onExpand(props.node);
    };

    const handleCheck = (event: MouseEvent) => {
      event.stopPropagation();
      props.shared.onCheck(props.node);
    };

    const renderExpander = (isOpen: boolean, loading: boolean) => {
      const { icons, size } = props.shared;
      if (loading) return <Spinner size="xs" label="" />;
      if (isOpen && icons?.collapse) return icons.collapse;

      return icons?.expand ?? <Icon icon="CaretRight" size={ICON_SIZE[size]} />;
    };

    // effects
    watch(open, (value) => {
      if (value) mounted.value = true;
    });

    return () => {
      // variables
      const { node, level, index, siblings, shared } = props;
      const { icons, checkbox, size } = shared;
      const { key, group } = node;
      const loading = shared.status.get(key) === "loading";
      const summary = shared.summaries.get(key);
      const isDisabled = shared.disabled || node.disabled;
      const isSelected = checkbox ? summary?.state === "all" : shared.selected.has(key);
      const isPartial = checkbox && summary?.state === "some";
      const hasSubitems = open.value || (shared.animation && mounted.value);

      // refs
      const _itemClassName = ["item", open.value ? "is-expanded" : undefined, isDisabled ? "is-disabled" : undefined];
      const _subitemsClassName = [
        "subitems",
        open.value ? "is-open" : undefined,
        shared.animation && !openedOnMount ? "is-entering" : undefined,
      ];

      return (
        <div class="node" role="none" style={{ "--_level": level }}>
          <div
            ref={(element) => shared.register(key, element)}
            class={_itemClassName}
            role="treeitem"
            aria-level={level + 1}
            aria-posinset={index + 1}
            aria-setsize={siblings}
            aria-expanded={group ? open.value : undefined}
            aria-owns={open.value ? subitemsId : undefined}
            aria-busy={loading || undefined}
            aria-checked={checkbox ? (isPartial ? "mixed" : isSelected) : undefined}
            aria-selected={checkbox ? undefined : isSelected}
            aria-disabled={isDisabled || undefined}
            tabindex={key === shared.tabbableKey ? 0 : -1}
            onClick={(event: MouseEvent) => shared.onClick(event, node)}
            onFocus={() => shared.onFocus(key)}
            onKeydown={(event: KeyboardEvent) => shared.onKeyDown(event, node)}
          >
            {group ? (
              <span
                class={["expander", icons?.collapse || loading ? undefined : "is-rotating"]}
                aria-hidden="true"
                onClick={handleExpand}
              >
                {renderExpander(open.value, loading)}
              </span>
            ) : shared.hasGroup ? (
              <span class="expander-space" aria-hidden="true" />
            ) : null}

            {/* Durumu satırın kendisi (aria-checked) bildirir; checkbox yalnız görünümdür */}
            {checkbox ? (
              <span class="check" aria-hidden="true" onClick={handleCheck}>
                <Checkbox
                  size={CHECKBOX_SIZE[size]}
                  color={shared.color}
                  modelValue={isSelected}
                  indeterminate={isPartial}
                  disabled={isDisabled}
                  tabindex={-1}
                  readonly
                />
              </span>
            ) : null}

            <div class="content">
              {shared.renderItem(node.item, {
                index,
                level,
                group,
                expanded: open.value,
                loading,
                disabled: isDisabled,
                selected: isSelected,
                indeterminate: isPartial,
                selectedCount: summary?.selected ?? 0,
                totalCount: summary?.total ?? 0,
                parents: node.parents,
              })}
            </div>
          </div>

          {hasSubitems ? (
            <div id={subitemsId} class={_subitemsClassName} role="group">
              <div class="subitems-body" role="none">
                {node.children.map((child, childIndex) => (
                  <Node
                    key={child.key}
                    node={child}
                    level={level + 1}
                    index={childIndex}
                    siblings={node.children.length}
                    shared={shared}
                  />
                ))}

                {failed.value ? (
                  <div class="message is-error">
                    {shared.texts.loadError}
                    <Button variant="borderless" color="red" size="xs" onClick={() => shared.onRetry(node)}>
                      {() => shared.texts.retry}
                    </Button>
                  </div>
                ) : node.children.length === 0 && !node.lazy ? (
                  <div class="message">{shared.texts.groupEmpty}</div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      );
    };
  },
  {
    name: "TreeView.Node",
    props: {
      node: { type: Object, required: true },
      level: { type: Number, required: true },
      index: { type: Number, required: true },
      siblings: { type: Number, required: true },
      shared: { type: Object, required: true },
    },
  },
);

export default Node;
