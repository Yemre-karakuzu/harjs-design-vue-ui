import { Fragment } from "vue";
import type { CSSProperties, VNode } from "vue";
import type { LayoutSizeValue } from "./IProps";

export const LAYOUT_SLOT = {
  Sider: "Layout.Sider",
  Header: "Layout.Header",
  Content: "Layout.Content",
  Section: "Layout.Section",
  Footer: "Layout.Footer",
} as const;

export type LayoutSlotName = (typeof LAYOUT_SLOT)[keyof typeof LAYOUT_SLOT];

export const LAYOUT_MOBILE_QUERY = "(max-width: 767px)";

/** Matches `SessionStorage.MenuIsLocked`. */
export const DEFAULT_SIDER_LOCK_KEY = "is-menu-locked";
/** Matches `DispatchEvent.MenuLock`. */
export const MENU_LOCK_EVENT = "menuLock";

export const toCssSize = (value?: LayoutSizeValue): string | undefined => {
  if (value == null) return undefined;
  return typeof value === "number" ? `${value}px` : value;
};

export const cssVars = (vars: Record<string, string | undefined>): CSSProperties =>
  Object.fromEntries(Object.entries(vars).filter(([, value]) => value)) as CSSProperties;

export const pickTheme = (specific?: string, fallback?: string) => specific ?? fallback;

const isLayoutPart = (node: VNode): boolean => {
  const name = (node.type as { name?: string }).name;
  return name === "Layout" || Object.values<string | undefined>(LAYOUT_SLOT).includes(name);
};

// Başka bileşenlerin slot'ları parametre bekleyebileceği için çağrılmaz; yalnızca Layout parçalarınınki açılır
const getChildren = (node: VNode): VNode[] => {
  if (Array.isArray(node.children)) return node.children as VNode[];
  if (!isLayoutPart(node) || typeof node.children !== "object") return [];
  return (node.children as { default?: () => VNode[] } | null)?.default?.() ?? [];
};

const isSider = (node: VNode) => (node.type as { name?: string }).name === LAYOUT_SLOT.Sider;

/** Doğrudan verilen `Layout.Sider`; yatay mı dikey mi dizileceğini belirler. */
export const hasDirectSider = (nodes: VNode[] = []): boolean =>
  nodes.some((node) => (node?.type === Fragment ? hasDirectSider(getChildren(node)) : node?.type && isSider(node)));

/** İç içe Layout'lar dahil herhangi bir derinlikteki Sider. */
export const hasDescendantSider = (nodes: VNode[] = []): boolean =>
  nodes.some((node) => node?.type && (isSider(node) || hasDescendantSider(getChildren(node))));

export const getSiderStorageKey = (name?: string, pathname?: string) => {
  if (!name) return DEFAULT_SIDER_LOCK_KEY;
  const path = pathname ?? (typeof window !== "undefined" ? window.location.pathname : "");
  return `${path}::${name}::sider-pinned`;
};

export const parseStoredPinned = (raw: string | null): boolean | null => {
  if (raw == null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === "boolean") return parsed;
  } catch {
    /* Sider historically wrote String(true|false) */
  }
  if (raw === "true") return true;
  if (raw === "false") return false;
  return null;
};

export const persistSiderPinned = (pinned: boolean, name?: string) => {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(getSiderStorageKey(name), String(pinned));
    if (name) {
      window.sessionStorage.setItem(DEFAULT_SIDER_LOCK_KEY, String(pinned));
    }
    window.dispatchEvent(new Event(MENU_LOCK_EVENT));
  } catch {
    /* private mode / blocked storage */
  }
};

export const readSiderPinned = (name?: string): boolean | null => {
  if (typeof window === "undefined") return null;
  try {
    return parseStoredPinned(window.sessionStorage.getItem(getSiderStorageKey(name)));
  } catch {
    return null;
  }
};
