import type { BreadcrumbItem } from "./IProps";

export interface BreadcrumbEntry {
  item: BreadcrumbItem;
  key: string;
}

interface IRect {
  top: number;
  bottom: number;
  left: number;
  width: number;
  height: number;
}

const MENU_GAP = 4;
const MENU_GUTTER = 8;

export const toEntry = (item: BreadcrumbItem, index: number): BreadcrumbEntry => ({
  item,
  key: item.key != null ? String(item.key) : `breadcrumb-${index}`,
});

/** `maxItems` aşılınca ilk öğeyi ve son `maxItems - 1` öğeyi bırakır, aradakileri menüye ayırır. */
export const getTrail = (items: BreadcrumbItem[], maxItems?: number) => {
  const entries = items.map(toEntry);
  if (maxItems === undefined || maxItems < 2 || items.length <= maxItems) {
    return { head: entries, hidden: [], tail: [] };
  }

  const tailStart = items.length - (maxItems - 1);
  return { head: entries.slice(0, 1), hidden: entries.slice(1, tailStart), tail: entries.slice(tailStart) };
};

/** Menüyü tetikleyicinin altına, sığmazsa üstüne koyar ve ekranın içinde tutar. */
export const placeMenu = (
  trigger: IRect,
  menu: Pick<IRect, "width" | "height">,
  viewport: { width: number; height: number },
) => {
  const below = trigger.bottom + MENU_GAP;
  const fits = below + menu.height <= viewport.height - MENU_GUTTER;

  return {
    top: fits ? below : Math.max(MENU_GUTTER, trigger.top - menu.height - MENU_GAP),
    left: Math.min(
      Math.max(MENU_GUTTER, trigger.left),
      Math.max(MENU_GUTTER, viewport.width - menu.width - MENU_GUTTER),
    ),
  };
};
