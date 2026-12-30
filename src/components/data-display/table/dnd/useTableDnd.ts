import { h, render } from "vue";
import type { Ref, VNode } from "vue";
import type { Row } from "../IProps";

type Options = {
  tBody: Ref<HTMLTableSectionElement | null>;
  rows: () => Row[];
  ghost: () => VNode | undefined;
  onReorder: (rows: Row[]) => void;
};

const DEFAULT_GHOST = () =>
  h(
    "div",
    {
      class: "har-dnd-shadow",
      style: {
        background: "var(--color-background-floating)",
        padding: "var(--space-10)",
        border: "var(--stroke-1) solid var(--color-border-default)",
      },
    },
    h("span", "Dragging..."),
  );

/** Satırları sürükleyerek sıralar. Dönen dinleyiciler `tbody` elemanına verilir. */
const useTableDnd = ({ tBody, rows, ghost, onReorder }: Options) => {
  // refs
  let _dragRow: HTMLElement | null = null;
  let _order: Row[] = [];
  let _initialNodes: ChildNode[] = [];

  // methods
  const getRow = (target: EventTarget | null): HTMLElement | null => {
    const row = target instanceof Element ? target.closest("tr") : null;
    return row && row.parentElement === tBody.value && row.classList.contains("draggable") ? row : null;
  };

  // Açık alt satırlar da tbody'dedir; sıra yalnız ana satırlar arasında sayılır
  const getIndex = (row: HTMLElement) =>
    [...(tBody.value?.children ?? [])].filter((node) => node.classList.contains("draggable")).indexOf(row);

  const handleDragStart = (event: DragEvent) => {
    const row = getRow(event.target);
    if (!row || !event.dataTransfer || !tBody.value) return;

    _dragRow = row;
    _order = [...rows()];
    _initialNodes = [...tBody.value.childNodes];
    row.classList.add("drag-item");

    const container = document.createElement("div");
    Object.assign(container.style, { position: "absolute", top: "-9999px", left: "-9999px" });
    document.body.appendChild(container);
    render(ghost() ?? DEFAULT_GHOST(), container);

    event.dataTransfer.effectAllowed = "move";
    // WebKit, veri taşımayan sürüklemeyi başlar başlamaz iptal eder
    event.dataTransfer.setData("text/plain", String(getIndex(row)));
    event.dataTransfer.setDragImage(container, 20, 20);

    // Tarayıcı görüntüyü aldıktan sonra kutu kaldırılır
    requestAnimationFrame(() => {
      render(null, container);
      container.remove();
    });
  };

  const handleDragOver = (event: DragEvent) => {
    event.preventDefault();

    const overRow = getRow(event.target);
    if (!overRow || !_dragRow || _dragRow === overRow) return;

    const rect = overRow.getBoundingClientRect();
    if (rect.top < 250) window.scrollBy(0, -20);
    if (rect.bottom > window.innerHeight - 150) window.scrollBy(0, 20);

    const from = getIndex(_dragRow);
    const to = getIndex(overRow);
    if (from === -1 || to === -1) return;

    tBody.value?.insertBefore(_dragRow, from < to ? overRow.nextSibling : overRow);
    _order.splice(to, 0, ..._order.splice(from, 1));
  };

  // Taşınan metin bırakıldığında tarayıcının onu açmaya çalışmasını engeller
  const handleDrop = (event: DragEvent) => event.preventDefault();

  const handleDragEnd = () => {
    const row = _dragRow;
    if (!row) return;

    row.classList.replace("drag-item", "end-item");
    setTimeout(() => row.classList.remove("end-item"), 1000);

    // Sürüklerken elle taşınan satırlar ilk sırasına döner; yeni sırayı Vue veriden çizer
    _initialNodes.forEach((node) => {
      if (node.parentNode === tBody.value) tBody.value?.appendChild(node);
    });

    const current = rows();
    if (_order.length === current.length && _order.some((item, index) => item !== current[index])) onReorder(_order);

    _dragRow = null;
    _initialNodes = [];
  };

  return {
    onDragstart: handleDragStart,
    onDragover: handleDragOver,
    onDrop: handleDrop,
    onDragend: handleDragEnd,
  };
};

export default useTableDnd;
