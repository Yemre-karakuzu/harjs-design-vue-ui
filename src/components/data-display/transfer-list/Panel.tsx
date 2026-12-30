import { computed, defineComponent, ref, shallowRef, useId } from "vue";
import type { VNodeChild } from "vue";
import type IProps from "./IProps";
import type { ITransferListRenderInfo } from "./IProps";
import Checkbox from "../../form/checkbox";
import SearchField from "../../form/search-field";
import Item from "./Item";
import { collectLeaves, flattenRows, getEnabledKeys, getSelectionSummary, resolveSide, searchTree } from "./helpers";
import type { TransferListKey, TransferListNode, TransferListRow, TransferListSide } from "./helpers";
import { getDefaultSearchText, normalizeText } from "../../../libs/infrastructure/shared/SEARCH";
import type ITransferListLocale from "../../../libs/core/application/locales/transfer-list/ITransferListLocale";

interface IPanelProps extends Pick<IProps<object>, "searchText" | "config" | "disabled"> {
  side: TransferListSide;
  nodes: TransferListNode<object>[];
  selected: ReadonlySet<TransferListKey>;
  t: (key: keyof ITransferListLocale, ...args: unknown[]) => string;
  renderItem: (item: object, info: ITransferListRenderInfo<object>) => VNodeChild;
  onToggle: (keys: TransferListKey[]) => void;
}

const Panel = defineComponent(
  (props: IPanelProps) => {
    // refs
    const _list = ref<HTMLDivElement | null>(null);

    // states
    const search = ref("");
    const activeKey = ref<TransferListKey>();
    // states -> Varsayılan durumundan çevrilmiş gruplar; aramada ayrı tutulur ki arama bitince eski görünüm dönsün
    const toggled = shallowRef<ReadonlySet<TransferListKey>>(new Set());
    const searchToggled = shallowRef<ReadonlySet<TransferListKey>>(new Set());

    // hooks
    const titleId = useId();

    // variables
    const hasSearch = computed(() => resolveSide(props.config?.search, props.side));
    const searching = computed(() => hasSearch.value && search.value.trim().length > 0);
    const result = computed(() => {
      if (!searching.value) return { nodes: props.nodes, opened: new Set<TransferListKey>() };

      const locale = String(props.config?.locale ?? "tr");
      const needle = normalizeText(search.value.trim(), locale);
      return searchTree(props.nodes, ({ item, key }) =>
        normalizeText(props.searchText?.(item) ?? getDefaultSearchText(item, key), locale).includes(needle),
      );
    });
    const rows = computed(() =>
      flattenRows(result.value.nodes, (key) =>
        searching.value
          ? result.value.opened.has(key) !== searchToggled.value.has(key)
          : (props.config?.defaultExpanded ?? false) !== toggled.value.has(key),
      ),
    );

    // methods
    const handleSearch = (text: string) => {
      search.value = text;
      searchToggled.value = new Set();
    };

    const handleExpand = (key: TransferListKey) => {
      const target = searching.value ? searchToggled : toggled;
      const next = new Set(target.value);
      if (!next.delete(key)) next.add(key);
      target.value = next;
    };

    const handleToggle = (row: TransferListRow<object>) => {
      if (!props.disabled) props.onToggle(getEnabledKeys([row.node]));
    };

    const focusRow = (index: number) => {
      const element = _list.value?.children[index];
      if (element instanceof HTMLElement) element.focus();
    };

    const handleKeyDown = (event: KeyboardEvent, row: TransferListRow<object>, index: number) => {
      // Satır içindeki özel bir input ya da düğmenin tuşlarına karışma
      if (event.target !== event.currentTarget) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const { node, expanded, parentKey } = row;

      switch (event.key) {
        case "ArrowDown":
          focusRow(index + 1);
          break;
        case "ArrowUp":
          focusRow(index - 1);
          break;
        case "Home":
          focusRow(0);
          break;
        case "End":
          focusRow(rows.value.length - 1);
          break;
        case "ArrowRight":
          if (node.group && !expanded) handleExpand(node.key);
          else if (expanded) focusRow(index + 1);
          break;
        case "ArrowLeft":
          if (expanded) handleExpand(node.key);
          else if (parentKey !== undefined) focusRow(rows.value.findIndex((other) => other.node.key === parentKey));
          break;
        case "Enter":
          if (node.group) handleExpand(node.key);
          else handleToggle(row);
          break;
        case " ":
          handleToggle(row);
          break;
        default:
          return;
      }

      event.preventDefault();
    };

    return () => {
      // variables
      const { side, config } = props;
      const panel = config?.[side];
      const icons = config?.icons;
      const summary = getSelectionSummary(result.value.nodes, props.selected);
      const count = collectLeaves(props.nodes).length;
      const hasCheckbox = resolveSide(config?.checkbox, side);
      const hasGroup = result.value.nodes.some((node) => node.group);
      // Tab ile listeye tek durakta girilir; son odaklanan satır taşındıysa ilk satıra dönülür
      const tabbableKey = rows.value.some((row) => row.node.key === activeKey.value)
        ? activeKey.value
        : rows.value[0]?.node.key;
      const searchPlaceholder =
        panel?.searchPlaceholder ??
        props.t(side === "source" ? "TransferList.Source.Search" : "TransferList.Target.Search");
      const title =
        typeof panel?.title === "function"
          ? panel.title(count)
          : (panel?.title ??
            (side === "source" ? props.t("TransferList.Source.Title") : props.t("TransferList.Target.Title", count)));
      const countLabel =
        panel?.countLabel?.(summary.total) ??
        props.t(summary.total === 1 ? "TransferList.Count.One" : "TransferList.Count", summary.total);

      return (
        <div class={["panel", `is-${side}`]} role="group" aria-labelledby={titleId}>
          <div class="title" id={titleId}>
            {title}
          </div>

          {hasSearch.value ? (
            <SearchField
              size="sm"
              modelValue={search.value}
              onUpdate:modelValue={handleSearch}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              icon={icons?.search}
              disabled={props.disabled}
              config={{ locale: config?.locale }}
            />
          ) : null}

          {rows.value.length > 0 && resolveSide(config?.selectAll, side) ? (
            <div class="select-all">
              <Checkbox
                label={panel?.selectAllLabel ?? props.t("TransferList.SelectAll")}
                modelValue={summary.state === "all"}
                indeterminate={summary.state === "some"}
                disabled={props.disabled || summary.enabled === 0}
                onUpdate:modelValue={() => props.onToggle(getEnabledKeys(result.value.nodes))}
              />
              <span class="count">{countLabel}</span>
            </div>
          ) : null}

          {rows.value.length > 0 ? (
            <div
              ref={_list}
              class="list"
              role="tree"
              aria-labelledby={titleId}
              aria-multiselectable="true"
              aria-disabled={props.disabled || undefined}
            >
              {rows.value.map((row, index) => (
                <Item
                  key={row.node.key}
                  row={row}
                  side={side}
                  selected={props.selected}
                  renderItem={props.renderItem}
                  icons={icons}
                  checkbox={hasCheckbox}
                  counter={resolveSide(config?.counter, side)}
                  indent={hasGroup}
                  disabled={Boolean(props.disabled)}
                  tabbable={row.node.key === tabbableKey}
                  onToggle={() => handleToggle(row)}
                  onExpand={() => handleExpand(row.node.key)}
                  onItemFocus={() => {
                    activeKey.value = row.node.key;
                  }}
                  onItemKeydown={(event: KeyboardEvent) => handleKeyDown(event, row, index)}
                />
              ))}
            </div>
          ) : (
            <div class="empty">
              {searching.value && props.nodes.length > 0
                ? props.t("TransferList.NoResults")
                : (panel?.empty ?? props.t("TransferList.Empty"))}
            </div>
          )}
        </div>
      );
    };
  },
  {
    name: "TransferList.Panel",
    props: {
      side: { required: true },
      nodes: { type: Array, required: true },
      selected: { required: true },
      t: { required: true },
      renderItem: { required: true },
      searchText: null,
      config: null,
      disabled: Boolean,
      onToggle: { required: true },
    },
  },
);

export default Panel;
