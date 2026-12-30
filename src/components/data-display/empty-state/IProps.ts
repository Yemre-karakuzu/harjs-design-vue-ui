import type { HTMLAttributes, VNode, VNodeChild } from "vue";

export type EmptyStateIllustration = "inbox" | "search";

interface IProps extends Omit<HTMLAttributes, "title"> {
  /** Caner'in Figma illüstrasyonları (`inbox` boş, `search` sonuç yok) ya da özel bir düğüm. `null` gizler. */
  illustration?: EmptyStateIllustration | VNodeChild;
  /** Body/md Strong başlık. */
  title?: VNodeChild;
  /** Body/lg Text/secondary açıklama. */
  description?: VNodeChild;
  /** Altta gösterilecek aksiyon, genellikle `size="sm"` Button. */
  action?: VNodeChild;
}

/** Aynı adlı prop'un yerine geçer; şablonda zengin içerik vermek için kullanılır. */
export interface IEmptyStateSlots {
  illustration?: () => VNode[];
  title?: () => VNode[];
  description?: () => VNode[];
  action?: () => VNode[];
}

export default IProps;
