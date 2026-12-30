import { computed, defineComponent, onBeforeUnmount, onMounted, ref } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { IDnDSlots } from "./IProps";
import "../../../assets/css/components/data-display/dnd/styles.css";
import type {
  GenericContext,
  GenericInstance,
  GenericProps,
} from "../../../libs/infrastructure/types/IGenericComponent";
import { Icon } from "../../icons";

// Sürükleme aynı anda tek yerde olur; listeler hangi sütundan çıkıldığını buradan öğrenir.
let _fromColumn: string | undefined;
let _hoverColumn: string | undefined;

const clearAllPlaceholders = () => {
  document.querySelectorAll("[data-id='placeholder']").forEach((node) => node.remove());
};

const DnDBase = defineComponent(
  (props: IProps<unknown>, { emit, slots }) => {
    // refs
    const _dnd = ref<HTMLDivElement | null>(null);
    let _dragItem: HTMLElement | null = null;
    let _placeholder: HTMLDivElement | null = null;
    let _order: unknown[] = [];
    let _initialNodes: Element[] = [];
    let _escaped = false;
    let _scrollFrame: number | null = null;

    // variables
    const showHandle = computed(() => props.config?.handle ?? true);
    const handleOnly = computed(() => showHandle.value && (props.config?.handleOnly ?? true));

    // methods
    const getItemElement = (target: EventTarget | null): HTMLElement | null => {
      let element = target instanceof Element ? target : target instanceof Text ? target.parentElement : null;
      while (element && !(element.classList.contains("item") && element.parentElement === _dnd.value)) {
        element = element.parentElement;
      }

      return element as HTMLElement | null;
    };

    const ensurePlaceholder = () => {
      if (_placeholder?.isConnected) return _placeholder;

      _placeholder = document.createElement("div");
      _placeholder.setAttribute("data-id", "placeholder");
      _placeholder.classList.add("placeholder");

      return _placeholder;
    };

    const cancelScroll = () => {
      if (_scrollFrame !== null) cancelAnimationFrame(_scrollFrame);
      _scrollFrame = null;
    };

    const scrollPage = (clientY: number) => {
      if (_scrollFrame !== null) return;

      _scrollFrame = requestAnimationFrame(() => {
        _scrollFrame = null;
        if (clientY < 250) window.scrollBy(0, -20);
        else if (clientY > window.innerHeight - 150) window.scrollBy(0, 20);
      });
    };

    const setDragImage = (event: DragEvent, container: HTMLElement, item: HTMLElement, fromHandle: boolean) => {
      const rect = item.getBoundingClientRect();
      const ghost = document.createElement("div");
      ghost.className = "har-dnd-ghost";
      if (container.closest(".har-kanban-board")) ghost.classList.add("is-kanban");
      ghost.style.color = getComputedStyle(container).color;

      const clone = item.cloneNode(true) as HTMLElement;
      clone.classList.remove("drag-item", "end-item");
      ghost.appendChild(clone);
      Object.assign(ghost.style, { width: `${rect.width}px`, position: "fixed", top: "-1000px", left: "0" });
      document.body.appendChild(ghost);
      void ghost.offsetWidth;

      event.dataTransfer?.setDragImage(
        ghost,
        fromHandle ? 22 : Math.min(Math.max(event.offsetX || 16, 16), 36),
        Math.min(rect.height / 2, 22),
      );
      // Tarayıcı görüntüyü aldıktan sonra kopya kaldırılır
      setTimeout(() => ghost.remove(), 0);
    };

    const handleDragStart = (event: DragEvent) => {
      const container = _dnd.value;
      const origin = event.target instanceof Element ? event.target : null;
      const fromHandle = Boolean(origin?.closest(".move"));
      if (props.disabled || !event.dataTransfer || !container || (handleOnly.value && !fromHandle)) {
        event.preventDefault();
        return;
      }

      const item = getItemElement(event.target);
      if (!item) return;

      clearAllPlaceholders();
      _placeholder = null;
      setDragImage(event, container, item, fromHandle);

      _dragItem = item;
      item.classList.add("drag-item");
      container.classList.add("is-dragging");

      _initialNodes = [...container.children];
      _order = [...props.data];
      _escaped = false;

      const index = _initialNodes.indexOf(item);
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", String(index));
      try {
        event.dataTransfer.setData("item", JSON.stringify(props.data[index] ?? null));
      } catch {
        event.dataTransfer.setData("item", "");
      }
      event.dataTransfer.setData("fromColumn", props.columnKey ?? "");
      _fromColumn = props.columnKey;
      _hoverColumn = props.columnKey;
    };

    const showPlaceholder = (event: DragEvent, container: HTMLElement, overItem: HTMLElement) => {
      const rect = overItem.getBoundingClientRect();
      const isBelow = event.clientY > rect.top + rect.height / 2;
      if (
        _placeholder?.parentNode === container &&
        (isBelow ? overItem.nextSibling === _placeholder : _placeholder.nextSibling === overItem)
      ) {
        return;
      }

      const placeholder = ensurePlaceholder();
      if (placeholder.parentNode !== container) clearAllPlaceholders();
      container.insertBefore(placeholder, isBelow ? overItem.nextSibling : overItem);
    };

    const handleDragOver = (event: DragEvent) => {
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      scrollPage(event.clientY);

      const container = _dnd.value;
      const overItem = getItemElement(event.target);
      if (props.columnKey) _hoverColumn = props.columnKey;
      if (!container || !overItem) return;

      if (props.columnKey && _fromColumn !== props.columnKey) {
        showPlaceholder(event, container, overItem);
        return;
      }

      if (!_dragItem || _dragItem === overItem) return;

      const nodes = [...container.children];
      const from = nodes.indexOf(_dragItem);
      const to = nodes.indexOf(overItem);
      if (from === -1 || to === -1) return;

      container.insertBefore(_dragItem, from < to ? overItem.nextSibling : overItem);
      _order.splice(to, 0, ..._order.splice(from, 1));
    };

    const handleDragEnd = (event: DragEvent) => {
      const container = _dnd.value;
      const item = getItemElement(event.target) ?? _dragItem;
      if (item) {
        item.classList.remove("drag-item");
        item.classList.add("end-item");
        setTimeout(() => item.classList.remove("end-item"), 450);
      }

      // Sürüklerken elle taşınan elemanlar ilk sırasına döner; yeni sırayı Vue veriden çizer
      _initialNodes.forEach((node) => {
        if (node.parentNode === container) container?.appendChild(node);
      });

      const isSameColumn = !props.columnKey || _hoverColumn === undefined || _hoverColumn === props.columnKey;
      const isChanged =
        _order.length !== props.data.length || _order.some((entry, index) => entry !== props.data[index]);
      if (_dragItem && !_escaped && isSameColumn && isChanged) emit("update:data", [..._order]);

      container?.classList.remove("is-dragging");
      clearAllPlaceholders();
      cancelScroll();
      _placeholder = null;
      _dragItem = null;
      _initialNodes = [];
      _fromColumn = undefined;
      _hoverColumn = undefined;
      _escaped = false;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") _escaped = true;
    };

    // effects
    onMounted(() => window.addEventListener("keydown", handleKeyDown));
    onBeforeUnmount(() => {
      window.removeEventListener("keydown", handleKeyDown);
      cancelScroll();
      if (_dragItem || _placeholder) clearAllPlaceholders();
    });

    return () => {
      // refs
      const _dndClassName = [
        "har-dnd",
        props.config?.color ?? "blue",
        showHandle.value ? "has-handle" : undefined,
        handleOnly.value ? "is-handle-only" : undefined,
        props.disabled ? "is-disabled" : undefined,
      ];

      return (
        <div
          ref={_dnd}
          class={_dndClassName}
          role="list"
          aria-disabled={props.disabled || undefined}
          onDragstart={handleDragStart}
          onDragover={handleDragOver}
          onDrop={(event: DragEvent) => event.preventDefault()}
          onDragend={handleDragEnd}
        >
          {props.data.map((item, index) => (
            <div
              key={props.itemKey ? props.itemKey(item, index) : index}
              class="item"
              draggable={!props.disabled && !handleOnly.value}
              role="listitem"
            >
              {showHandle.value ? (
                <div class="move" draggable={!props.disabled && handleOnly.value} aria-hidden="true">
                  <Icon icon="GripVertical" size={20} />
                </div>
              ) : null}
              <div class="content">{slots.item ? slots.item({ item, index }) : props.renderItem?.(item, index)}</div>
            </div>
          ))}
        </div>
      );
    };
  },
  {
    name: "DnD",
    props: {
      data: { type: Array, default: () => [] },
      renderItem: null,
      itemKey: null,
      columnKey: null,
      disabled: Boolean,
      config: null,
    },
    emits: { "update:data": (_data: unknown[]) => true },
    slots: Object as SlotsType<IDnDSlots<unknown>>,
  },
);

const DnD = DnDBase as unknown as <T>(
  props: GenericProps<IProps<T>>,
  context?: GenericContext<IDnDSlots<T>>,
) => GenericInstance<IProps<T>, IDnDSlots<T>>;

export default DnD;
