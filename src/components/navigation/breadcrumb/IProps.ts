import type { HTMLAttributes, VNode, VNodeChild } from "vue";

export type BreadcrumbItem = {
  /** Kalıcı kimlik. Aynı metni taşıyan iki öğe olabileceği için etiket anahtar olarak kullanılmaz. */
  key?: string | number;
  /** Görünen metin. Kısa tutulur; ikon ya da Chip de verilebilir. */
  label: VNodeChild;
  /** Verilirse `<a>` olur. Son öğede (açık sayfa) ve disabled öğelerde kullanılmaz. */
  href?: string;
  /**
   * Öğeye tıklanınca çağrılır; `href` yoksa öğe düğme olur. Vue Router ile `router.push` burada çağrılır.
   * Son öğede ve disabled öğelerde kullanılmaz.
   */
  onClick?: (event: MouseEvent) => void;
  /** Yolda görünür ama tıklanamaz. */
  disabled?: boolean;
  /** Öğenin yanındaki menüde açılan ilgili sayfalar. Tek seviyedir; içteki `menu` yok sayılır. */
  menu?: BreadcrumbItem[];
};

interface IProps extends HTMLAttributes {
  /** Sayfa yolu; son öğe açık olan sayfadır. */
  items: BreadcrumbItem[];
  /** Öğelerin arasındaki süs; `separator` slot'u verilirse o kullanılır. */
  separator?: VNodeChild;
  /**
   * Uzun yolun ortasını gizler: ilk öğe, menü ve son `maxItems - 1` öğe görünür. 2'den küçükse yok sayılır.
   */
  maxItems?: number;
  config?: {
    locale?: Intl.LocalesArgument;
  };
}

export interface IBreadcrumbSlots {
  separator?: () => VNode[];
}

export default IProps;
