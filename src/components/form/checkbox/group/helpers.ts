const ROOT_ATTRIBUTES = ["class", "style", "id", "role"];

/** Grubun kendi elemanına kalan nitelikleri, çocuklara geçecek ortak ayarlardan ayırır. */
export const splitGroupAttributes = (attributes: Record<string, unknown>) => {
  const root: Record<string, unknown> = {};
  const shared: Record<string, unknown> = {};

  Object.entries(attributes).forEach(([key, value]) => {
    const target = ROOT_ATTRIBUTES.includes(key) || key.startsWith("aria-") || key.startsWith("data-") ? root : shared;
    target[key] = value;
  });

  return { root, shared };
};
