import { computed, defineComponent, onMounted, ref, shallowRef, useId, watch } from "vue";
import type { PropType, SlotsType, VNodeChild } from "vue";
import type Props from "./Props";
import type { ITreeViewRenderInfo, ITreeViewSlots } from "./Props";
import "../../../assets/css/components/data-display/tree-view/styles.css";
import type {
  GenericContext,
  GenericInstance,
  GenericProps,
} from "../../../libs/infrastructure/types/IGenericComponent";
import Button from "../../form/button";
import SearchField from "../../form/search-field";
import Node from "./Node";
import type { ITreeViewShared } from "./Node";
import {
  buildTree,
  collectLeaves,
  findByPrefix,
  flattenNodes,
  flattenRows,
  getCheckedLeaves,
  getExpandableKeys,
  getRangeKeys,
  searchTree,
  summarizeTree,
  toggleChecked,
  toggleKeys,
} from "./helpers";
import type { TreeViewKey, TreeViewNode } from "./helpers";
import { getDefaultSearchText, normalizeText } from "../../../libs/infrastructure/shared/SEARCH";
import Utils from "../../../libs/infrastructure/shared/Utils";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ITreeViewLocale from "../../../libs/core/application/locales/tree-view/ITreeViewLocale";
import TreeViewTR from "../../../libs/core/application/locales/tree-view/tr";
import TreeViewEN from "../../../libs/core/application/locales/tree-view/en";

// Kullanıcının render ettiği düğme gibi öğeler satırı seçmeden kendi işini yapar.
const INTERACTIVE = "button, input, select, textarea, label, [role='button']";
const LINK = "a[href]";

// Yazarak arama bu süre (ms) boyunca harf gelmezse baştan başlar.
const TYPEAHEAD_RESET = 500;

const EMPTY_KEYS: ReadonlySet<TreeViewKey> = new Set();

const toKeys = (value: TreeViewKey | TreeViewKey[] | null | undefined): TreeViewKey[] =>
  Array.isArray(value) ? value : value === null || value === undefined ? [] : [value];

const flipKey = (keys: ReadonlySet<TreeViewKey>, key: TreeViewKey) => new Set(toggleKeys(keys, [key]));

const TreeViewBase = defineComponent(
  (props: Props<object>, { attrs, emit, slots }) => {
    // refs
    const _rows = new Map<TreeViewKey, HTMLElement>();
    const _loading = new Set<TreeViewKey>();
    let _anchor: TreeViewKey | undefined;
    let _typeahead = { text: "", time: 0 };

    // states
    const uncontrolled = shallowRef<TreeViewKey[]>(toKeys(props.defaultValue));
    const uncontrolledExpanded = shallowRef<TreeViewKey[]>(
      Array.isArray(props.defaultExpanded)
        ? props.defaultExpanded
        : props.defaultExpanded
          ? getExpandableKeys(buildTree(props.data, { getKey: props.itemKey }))
          : [],
    );
    const activeKey = ref<TreeViewKey>();
    const announcement = ref({ id: 0, text: "" });
    // states -> Search; aramada çevrilen gruplar ayrı tutulur ki arama bitince eski görünüm dönsün
    const search = ref("");
    const searchToggled = shallowRef(EMPTY_KEYS);
    // states -> Lazy
    const loaded = shallowRef<ReadonlyMap<TreeViewKey, object[]>>(new Map());
    const status = shallowRef<ReadonlyMap<TreeViewKey, "loading" | "error">>(new Map());

    // hooks
    const locale = computed(() => String(props.config?.locale ?? "tr"));
    const { t } = useTranslation<ITreeViewLocale>(locale, { tr: TreeViewTR, en: TreeViewEN });
    const titleId = useId();

    // variables
    const checkbox = computed(() => Boolean(props.multiple && props.config?.checkbox));
    const tree = computed(() =>
      buildTree(props.data, {
        getKey: props.itemKey,
        isDisabled: props.itemDisabled,
        isLazy: props.loadItems ? props.itemLazy : undefined,
        loaded: loaded.value,
      }),
    );
    const searching = computed(() => Boolean(props.config?.search) && search.value.trim().length > 0);
    const result = computed(() => {
      if (!searching.value) return { nodes: tree.value, opened: EMPTY_KEYS };

      const needle = normalizeText(search.value.trim(), locale.value);
      return searchTree(tree.value, ({ item, key }) =>
        normalizeText(
          props.searchText?.(item) ?? (getDefaultSearchText(item, key) || String(key)),
          locale.value,
        ).includes(needle),
      );
    });
    const selectedKeys = computed(() =>
      props.modelValue === undefined ? uncontrolled.value : toKeys(props.modelValue),
    );
    const selected = computed(() => new Set(selectedKeys.value));
    const summaries = computed(() =>
      summarizeTree(result.value.nodes, checkbox.value ? getCheckedLeaves(tree.value, selected.value) : selected.value),
    );
    const expandedKeys = computed(() => new Set(props.expanded ?? uncontrolledExpanded.value));
    const isExpanded = (key: TreeViewKey) =>
      searching.value ? result.value.opened.has(key) !== searchToggled.value.has(key) : expandedKeys.value.has(key);
    const rows = computed(() => flattenRows(result.value.nodes, isExpanded));
    const expandable = computed(() => getExpandableKeys(result.value.nodes));
    const allExpanded = computed(() => expandable.value.length > 0 && expandable.value.every(isExpanded));
    // Tab ile ağaca tek durakta girilir: son odaklanan satır, yoksa seçili satır, yoksa ilk satır
    const tabbableKey = computed(
      () =>
        (
          rows.value.find((row) => row.node.key === activeKey.value) ??
          rows.value.find((row) => !checkbox.value && selected.value.has(row.node.key)) ??
          rows.value[0]
        )?.node.key,
    );
    const hasTitle = computed(() => props.config?.title !== undefined && props.config.title !== null);
    const searchPlaceholder = computed(() => props.config?.texts?.search ?? t("TreeView.Search"));

    // methods
    const renderItem = (item: object, info: ITreeViewRenderInfo<object>): VNodeChild =>
      slots.item ? slots.item({ item, ...info }) : props.renderItem?.(item, info);

    const announce = (text: string) => {
      announcement.value = { id: announcement.value.id + 1, text };
    };

    const commit = (next: TreeViewKey[]) => {
      uncontrolled.value = next;

      const items = new Map(flattenNodes(tree.value).map((node) => [node.key, node.item]));
      if (props.multiple) {
        emit("update:modelValue", next as never);
        emit("change", next as never, next.flatMap((key) => items.get(key) ?? []) as never);
        return;
      }

      const item = items.get(next[0]);
      if (!item) return;
      emit("update:modelValue", next[0] as never);
      emit("change", next[0] as never, item as never);
    };

    const commitExpanded = (next: TreeViewKey[]) => {
      uncontrolledExpanded.value = next;
      emit("update:expanded", next);
    };

    const setStatus = (key: TreeViewKey, next?: "loading" | "error") => {
      const statuses = new Map(status.value);
      if (next) statuses.set(key, next);
      else statuses.delete(key);
      status.value = statuses;
    };

    const handleSelect = (node: TreeViewNode<object>, mode: "replace" | "toggle" | "range" = "replace") => {
      if (props.disabled || node.disabled) return;

      if (!props.multiple) {
        if (!selected.value.has(node.key)) commit([node.key]);
        return;
      }

      if (mode === "range") {
        commit(getRangeKeys(rows.value, _anchor ?? node.key, node.key));
        return;
      }

      _anchor = node.key;
      commit(mode === "toggle" ? toggleKeys(selectedKeys.value, [node.key]) : [node.key]);
    };

    const handleCheck = (node: TreeViewNode<object>) => {
      if (props.disabled || collectLeaves([node]).every((leaf) => leaf.disabled)) return;
      commit(toggleChecked(tree.value, selected.value, node));
    };

    const handleSelectAll = () => {
      if (props.disabled) return;

      const nodes = checkbox.value ? collectLeaves(result.value.nodes) : rows.value.map((row) => row.node);
      commit([...new Set([...selectedKeys.value, ...nodes.filter((node) => !node.disabled).map((node) => node.key)])]);
    };

    const handleExpand = (node: TreeViewNode<object>) => {
      // Hatayla kalan grup kapatılıp açıldığında yeniden yüklenir
      if (status.value.get(node.key) === "error") setStatus(node.key);

      if (searching.value) searchToggled.value = flipKey(searchToggled.value, node.key);
      else commitExpanded(toggleKeys(expandedKeys.value, [node.key]));
    };

    const handleExpandAll = () => {
      if (searching.value) {
        searchToggled.value = new Set(
          expandable.value.filter((key) => result.value.opened.has(key) === allExpanded.value),
        );
        return;
      }

      const others = [...expandedKeys.value].filter((key) => !expandable.value.includes(key));
      commitExpanded(allExpanded.value ? others : [...others, ...expandable.value]);
    };

    const handleSearch = (text: string) => {
      search.value = text;
      searchToggled.value = EMPTY_KEYS;
    };

    const handleLoad = async (node: TreeViewNode<object>) => {
      if (!props.loadItems || _loading.has(node.key)) return;

      _loading.add(node.key);
      setStatus(node.key, "loading");

      try {
        const items = await props.loadItems(node.item);
        loaded.value = new Map(loaded.value).set(node.key, items);
        setStatus(node.key);
        announce(t("TreeView.Announce.Loaded", items.length));
      } catch {
        setStatus(node.key, "error");
        announce(props.config?.texts?.loadError ?? t("TreeView.Load.Error"));
      } finally {
        _loading.delete(node.key);
      }
    };

    const handleClick = (event: MouseEvent, node: TreeViewNode<object>) => {
      const row = event.currentTarget as HTMLElement;
      const target = event.target as Element;
      const interactive = target.closest(INTERACTIVE);
      if (interactive && row.contains(interactive)) return;

      if (target.closest(LINK)) {
        // Bağlantı satırın kendisi sayılır; odak satırda kalır ki ok tuşları çalışmaya devam etsin
        row.focus({ preventScroll: true });
        if (checkbox.value) return;
      }

      const modified = event.ctrlKey || event.metaKey || event.shiftKey;
      const expands = node.group && (props.config?.expandOn ?? "row") === "row";

      if (checkbox.value) {
        if (expands) handleExpand(node);
        else handleCheck(node);
        return;
      }

      handleSelect(node, event.shiftKey ? "range" : modified ? "toggle" : "replace");
      if (expands && !(props.multiple && modified)) handleExpand(node);
    };

    const focusRow = (index: number) => {
      const row = rows.value[index];
      if (row) _rows.get(row.node.key)?.focus();
      return row;
    };

    const handleTypeahead = (character: string, time: number, index: number) => {
      const previous = time - _typeahead.time < TYPEAHEAD_RESET ? _typeahead.text : "";
      const letter = normalizeText(character, locale.value);
      // Aynı harfe arka arkaya basmak eşleşmeler arasında dolaşır
      const text = previous === letter ? letter : previous + letter;
      _typeahead = { text, time };

      focusRow(
        findByPrefix(
          rows.value.map(({ node }) =>
            normalizeText(_rows.get(node.key)?.querySelector(".content")?.textContent?.trim() ?? "", locale.value),
          ),
          index,
          text,
        ),
      );
    };

    const handleMove = (event: KeyboardEvent, node: TreeViewNode<object>, index: number) => {
      const row = focusRow(index);
      if (!row || !event.shiftKey || !props.multiple || checkbox.value) return;

      _anchor ??= node.key;
      handleSelect(row.node, "range");
    };

    const handleKeyDown = (event: KeyboardEvent, node: TreeViewNode<object>) => {
      // Satır içindeki özel bir input ya da düğmenin tuşlarına karışma
      if (event.target !== event.currentTarget || event.altKey) return;

      if (event.ctrlKey || event.metaKey) {
        if (!props.multiple || event.key.toLowerCase() !== "a") return;
        event.preventDefault();
        handleSelectAll();
        return;
      }

      const index = rows.value.findIndex((row) => row.node.key === node.key);
      if (index === -1) return;
      const { expanded: isOpen, parentKey } = rows.value[index];
      const link = (event.currentTarget as HTMLElement).querySelector<HTMLElement>(LINK);

      switch (event.key) {
        case "ArrowDown":
          handleMove(event, node, index + 1);
          break;
        case "ArrowUp":
          handleMove(event, node, index - 1);
          break;
        case "Home":
          focusRow(0);
          break;
        case "End":
          focusRow(rows.value.length - 1);
          break;
        case "ArrowRight":
          if (node.group && !isOpen) handleExpand(node);
          else if (isOpen && node.children.length > 0) focusRow(index + 1);
          break;
        case "ArrowLeft":
          if (isOpen) handleExpand(node);
          else if (parentKey !== undefined) focusRow(rows.value.findIndex((row) => row.node.key === parentKey));
          break;
        case "Enter":
          if (link) {
            link.click();
          } else if (checkbox.value) {
            if (node.group) handleExpand(node);
            else handleCheck(node);
          } else {
            handleSelect(node);
            if (node.group) handleExpand(node);
          }
          break;
        case " ":
          if (checkbox.value) handleCheck(node);
          else handleSelect(node, event.shiftKey ? "range" : "toggle");
          break;
        default:
          if (event.key.length !== 1) return;
          handleTypeahead(event.key, event.timeStamp, index);
      }

      event.preventDefault();
    };

    // effects
    // Açık olup alt öğeleri henüz gelmemiş grupları yükler; `expanded` ve `defaultExpanded` ile açılanlar da buradan
    // geçer. Yükleme yalnız tarayıcıda başlar, süren ve hatalı yüklemeler `status` ile elenir.
    onMounted(() => {
      watch(
        () => rows.value.filter(({ node, expanded }) => expanded && node.lazy && !status.value.has(node.key)),
        (pending) => pending.forEach(({ node }) => void handleLoad(node)),
        { immediate: true },
      );
    });

    return () => {
      // variables
      const {
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledby,
        ...rootAttributes
      } = attrs as {
        "aria-label"?: string;
        "aria-labelledby"?: string;
      };
      const indent = props.config?.indent ?? true;
      const shared: ITreeViewShared = {
        renderItem,
        size: props.size ?? "md",
        color: props.color ?? "primary",
        disabled: Boolean(props.disabled),
        checkbox: checkbox.value,
        animation: props.config?.animation ?? true,
        icons: props.config?.icons,
        hasGroup: result.value.nodes.some((root) => root.group),
        tabbableKey: tabbableKey.value,
        selected: selected.value,
        summaries: summaries.value,
        status: status.value,
        texts: {
          groupEmpty: props.config?.texts?.groupEmpty ?? t("TreeView.Group.Empty"),
          loadError: props.config?.texts?.loadError ?? t("TreeView.Load.Error"),
          retry: props.config?.texts?.retry ?? t("TreeView.Load.Retry"),
        },
        isExpanded,
        register: (key, element) => {
          if (element) _rows.set(key, element as HTMLElement);
          else _rows.delete(key);
        },
        onClick: handleClick,
        onKeyDown: handleKeyDown,
        onFocus: (key) => {
          activeKey.value = key;
        },
        onExpand: handleExpand,
        onCheck: handleCheck,
        onRetry: (failedNode) => setStatus(failedNode.key),
      };

      // refs
      const _treeViewClassName = [
        "har-tree-view",
        ...Utils.GetClassName(props.variant, undefined, props.color, props.border, props.size),
        indent ? "has-indent" : undefined,
        indent && (props.config?.guide ?? true) ? "has-guide" : undefined,
        props.disabled ? "is-disabled" : undefined,
        attrs.class,
      ];

      return (
        <div {...rootAttributes} class={_treeViewClassName}>
          {hasTitle.value || props.config?.expandAll ? (
            <div class="header">
              {hasTitle.value ? (
                <div class="title" id={titleId}>
                  {props.config?.title}
                </div>
              ) : null}
              {props.config?.expandAll ? (
                <Button
                  variant="borderless"
                  color="gray"
                  size="sm"
                  border={{ radius: "8" }}
                  {...(typeof props.config.expandAll === "object" ? props.config.expandAll : {})}
                  disabled={expandable.value.length === 0}
                  onClick={handleExpandAll}
                >
                  {() =>
                    allExpanded.value
                      ? (props.config?.texts?.collapseAll ?? t("TreeView.CollapseAll"))
                      : (props.config?.texts?.expandAll ?? t("TreeView.ExpandAll"))
                  }
                </Button>
              ) : null}
            </div>
          ) : null}

          {props.config?.search ? (
            <SearchField
              size="sm"
              modelValue={search.value}
              onUpdate:modelValue={handleSearch}
              placeholder={searchPlaceholder.value}
              aria-label={searchPlaceholder.value}
              icon={props.config.icons?.search}
              disabled={props.disabled}
              config={{ locale: props.config.locale }}
            />
          ) : null}

          {rows.value.length > 0 ? (
            <div
              class="tree"
              role="tree"
              aria-label={ariaLabel ?? (hasTitle.value || ariaLabelledby ? undefined : t("TreeView.Label"))}
              aria-labelledby={ariaLabelledby ?? (hasTitle.value && !ariaLabel ? titleId : undefined)}
              aria-multiselectable={props.multiple || undefined}
              aria-disabled={props.disabled || undefined}
            >
              {result.value.nodes.map((node, index) => (
                <Node
                  key={node.key}
                  node={node}
                  level={0}
                  index={index}
                  siblings={result.value.nodes.length}
                  shared={shared}
                />
              ))}
            </div>
          ) : (
            <div class="empty">
              {searching.value && tree.value.length > 0
                ? (props.config?.texts?.noResults ?? t("TreeView.NoResults"))
                : (props.config?.texts?.empty ?? t("TreeView.Empty"))}
            </div>
          )}

          <div class="sr-only" aria-live="polite">
            <span key={announcement.value.id}>{announcement.value.text}</span>
          </div>
        </div>
      );
    };
  },
  {
    name: "TreeView",
    // aria-label ağacın kendisine, diğer nitelikler kök elemana gider
    inheritAttrs: false,
    props: {
      data: { type: Array, default: () => [] },
      itemKey: { type: Function as unknown as () => Props<object>["itemKey"], required: true },
      renderItem: null,
      variant: { default: "surface" },
      color: { default: "primary" },
      border: { default: () => ({ radius: "6" as const }) },
      size: { default: "md" },
      multiple: { type: Boolean as unknown as PropType<never>, default: false as never },
      modelValue: null,
      defaultValue: null,
      expanded: null,
      defaultExpanded: { type: [Boolean, Array], default: false },
      itemLazy: null,
      loadItems: null,
      itemDisabled: null,
      searchText: null,
      disabled: Boolean,
      config: null,
    },
    emits: {
      "update:modelValue": (_value: never) => true,
      "update:expanded": (_expanded: TreeViewKey[]) => true,
      change: (_value: never, _item: never) => true,
    },
    slots: Object as SlotsType<ITreeViewSlots<object>>,
  },
);

const TreeView = TreeViewBase as unknown as <T extends object>(
  props: GenericProps<Props<T>>,
  context?: GenericContext<ITreeViewSlots<T>>,
) => GenericInstance<Props<T>, ITreeViewSlots<T>>;

export default TreeView;
