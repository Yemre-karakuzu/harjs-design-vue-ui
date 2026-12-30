export interface TabsOverflow {
  active: boolean;
  start: boolean;
  end: boolean;
}

export const clampIndex = (index: number, length: number) =>
  length <= 0 ? 0 : Math.min(Math.max(index, 0), length - 1);

/** Saklanan metni sıraya çevirir; geçersiz ya da artık olmayan bir sekme için `null` döner. */
export const parseStoredIndex = (raw: string | null, length: number): number | null => {
  if (raw === null || raw.trim() === "") return null;
  const index = Number(raw);
  return Number.isInteger(index) && index >= 0 && index < length ? index : null;
};

/** Kaydırılabilir alanın hangi ucunda gizli sekme kaldığını bulur. */
export const getOverflow = (scroll: number, scrollSize: number, clientSize: number): TabsOverflow => {
  const max = scrollSize - clientSize;
  const active = max > 1;
  return { active, start: active && scroll > 1, end: active && scroll < max - 1 };
};

const storageKey = (name: string) => `${window.location.pathname}::${name}`;

export const readStoredIndex = (name: string, length: number) =>
  parseStoredIndex(window.sessionStorage.getItem(storageKey(name)), length);

export const writeStoredIndex = (name: string, index: number) =>
  window.sessionStorage.setItem(storageKey(name), String(index));
