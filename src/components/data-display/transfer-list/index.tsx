import { computed, defineComponent, nextTick, ref, shallowRef } from "vue";
import type { SlotsType, VNodeChild } from "vue";
import type IProps from "./IProps";
import type {
  ITransferListChange,
  ITransferListRenderInfo,
  ITransferListSlots,
  TransferListActionName,
} from "./IProps";
import "../../../assets/css/components/data-display/transfer-list/styles.css";
import type {
  GenericContext,
  GenericInstance,
  GenericProps,
} from "../../../libs/infrastructure/types/IGenericComponent";
import Button from "../../form/button";
import { Icon } from "../../icons";
import Panel from "./Panel";
import {
  buildTree,
  getActiveSelection,
  getEnabledKeys,
  getSideNodes,
  toggleKeys,
  toItems,
  transferKeys,
} from "./helpers";
import type { TransferListDirection, TransferListKey, TransferListSide } from "./helpers";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ITransferListLocale from "../../../libs/core/application/locales/transfer-list/ITransferListLocale";
import TransferListTR from "../../../libs/core/application/locales/transfer-list/tr";
import TransferListEN from "../../../libs/core/application/locales/transfer-list/en";

const ACTIONS = [
  { name: "moveRight", direction: "right", all: false, icon: "CaretRight", label: "TransferList.Action.MoveRight" },
  {
    name: "moveAllRight",
    direction: "right",
    all: true,
    icon: "CaretDoubleRight",
    label: "TransferList.Action.MoveAllRight",
  },
  { name: "moveLeft", direction: "left", all: false, icon: "CaretLeft", label: "TransferList.Action.MoveLeft" },
  {
    name: "moveAllLeft",
    direction: "left",
    all: true,
    icon: "CaretDoubleLeft",
    label: "TransferList.Action.MoveAllLeft",
  },
] as const satisfies readonly { name: TransferListActionName; [key: string]: unknown }[];

const EMPTY_SELECTION: Record<TransferListSide, ReadonlySet<TransferListKey>> = {
  source: new Set(),
  target: new Set(),
};

const TransferListBase = defineComponent(
  (props: IProps<object>, { emit, slots }) => {
    // refs
    const _transferList = ref<HTMLDivElement | null>(null);

    // states
    const uncontrolled = shallowRef<TransferListKey[]>(props.defaultValue ?? []);
    const selection = shallowRef(EMPTY_SELECTION);
    const announcement = ref({ id: 0, text: "" });

    // hooks
    const { t } = useTranslation<ITransferListLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: TransferListTR,
      en: TransferListEN,
    });

    // variables
    const current = computed(() => props.modelValue ?? uncontrolled.value);
    const mode = computed(() => props.config?.transferMode ?? "tree");
    const tree = computed(() => buildTree(props.data, props.itemKey, props.itemDisabled));
    const nodes = computed(() => {
      const keys = new Set(current.value);
      return {
        source: getSideNodes(tree.value, keys, "source", mode.value),
        target: getSideNodes(tree.value, keys, "target", mode.value),
      };
    });

    // methods
    const getMovable = (direction: TransferListDirection, all: boolean) => {
      const side = direction === "right" ? "source" : "target";
      return all ? getEnabledKeys(nodes.value[side]) : getActiveSelection(nodes.value[side], selection.value[side]);
    };

    const renderItem = (item: object, info: ITransferListRenderInfo<object>): VNodeChild =>
      slots.item ? slots.item({ item, ...info }) : props.renderItem?.(item, info);

    const handleToggle = (side: TransferListSide, keys: TransferListKey[]) => {
      selection.value = { ...selection.value, [side]: toggleKeys(selection.value[side], keys) };
    };

    // Taşıma sonrası düğme devre dışı kalınca odak kaybolur; klavye kullanıcısı aynı listeden (boşaldıysa karşısından) sürdürür
    const restoreFocus = (from: TransferListSide) => {
      const root = _transferList.value;
      const active = document.activeElement;
      if (!root || (active && active !== document.body && !active.matches(":disabled"))) return;

      const row =
        root.querySelector<HTMLElement>(`.panel.is-${from} [role="treeitem"][tabindex="0"]`) ??
        root.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]');
      row?.focus({ preventScroll: true });
    };

    const handleMove = (direction: TransferListDirection, all: boolean) => {
      const moved = getMovable(direction, all);
      if (moved.length === 0) return;

      const next = transferKeys(current.value, moved, direction);
      const side = direction === "right" ? "source" : "target";
      const items = toItems(getSideNodes(tree.value, new Set(next), "target", mode.value));

      uncontrolled.value = next;
      selection.value = { ...selection.value, [side]: new Set<TransferListKey>() };
      announcement.value = {
        id: announcement.value.id + 1,
        text: t(direction === "right" ? "TransferList.Announce.Right" : "TransferList.Announce.Left", moved.length),
      };
      emit("update:modelValue", next);
      emit("change", next, { direction, moved, items });
      void nextTick(() => restoreFocus(side));
    };

    const renderPanel = (side: TransferListSide) => (
      <Panel
        key={side}
        side={side}
        nodes={nodes.value[side]}
        selected={selection.value[side]}
        t={t}
        onToggle={(keys: TransferListKey[]) => handleToggle(side, keys)}
        renderItem={renderItem}
        searchText={props.searchText}
        config={props.config}
        disabled={props.disabled}
      />
    );

    const renderButton = ({ name, direction, all, icon, label }: (typeof ACTIONS)[number]) => {
      const option = props.config?.action?.[name];
      const { label: customLabel, ...appearance } = typeof option === "object" ? option : {};

      return (
        <Button
          key={name}
          variant="outlined"
          color="gray"
          border={{ radius: "8" }}
          {...appearance}
          shape="square"
          icon={{ element: props.config?.icons?.[name] ?? <Icon icon={icon} size={16} /> }}
          aria-label={customLabel ?? t(label)}
          disabled={props.disabled || getMovable(direction, all).length === 0}
          onClick={() => handleMove(direction, all)}
        />
      );
    };

    return () => {
      // variables
      const actions = ACTIONS.filter(({ name }) => props.config?.action?.[name] !== false);

      return (
        <div ref={_transferList} class={["har-transfer-list", props.disabled ? "is-disabled" : undefined]}>
          <div class="layout">
            {renderPanel("source")}
            {actions.length > 0 ? <div class="actions">{actions.map(renderButton)}</div> : null}
            {renderPanel("target")}
          </div>

          <div class="sr-only" aria-live="polite">
            <span key={announcement.value.id}>{announcement.value.text}</span>
          </div>
        </div>
      );
    };
  },
  {
    name: "TransferList",
    props: {
      data: { type: Array, default: () => [] },
      itemKey: { type: Function as unknown as () => IProps<object>["itemKey"], required: true },
      renderItem: null,
      modelValue: null,
      defaultValue: null,
      searchText: null,
      itemDisabled: null,
      disabled: Boolean,
      config: null,
    },
    emits: {
      "update:modelValue": (_value: TransferListKey[]) => true,
      change: (_value: TransferListKey[], _change: ITransferListChange<object>) => true,
    },
    slots: Object as SlotsType<ITransferListSlots<object>>,
  },
);

const TransferList = TransferListBase as unknown as <T extends object>(
  props: GenericProps<IProps<T>>,
  context?: GenericContext<ITransferListSlots<T>>,
) => GenericInstance<IProps<T>, ITransferListSlots<T>>;

export default TransferList;
