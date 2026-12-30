import type { CSSProperties, VNode, VNodeChild } from "vue";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

export type LayoutSizeValue = number | string;

/** Layout parçalarına üst Layout'tan verilen sınıf ve stil. */
export interface ILayoutSlotProps {
  class?: string;
  style?: CSSProperties;
}

export interface ILayoutSiderLockButtonTheme {
  background?: string;
  color?: string;
  shadow?: string;
}

export interface ILayoutThemeCommon {
  background?: string;
  borderColor?: string;
  textColor?: string;
  fontSize?: string;
}

export interface ILayoutThemeLayout {
  background?: string;
}

export interface ILayoutThemeSider {
  background?: string;
  borderColor?: string;
  textColor?: string;
  logoDivider?: string;
  lockButton?: ILayoutSiderLockButtonTheme;
}

export interface ILayoutThemeHeader {
  background?: string;
  textColor?: string;
}

export interface ILayoutThemeContent {
  background?: string;
}

export interface ILayoutThemeSection {
  background?: string;
}

export interface ILayoutThemeFooter {
  background?: string;
  textColor?: string;
}

export interface ILayoutTheme {
  common?: ILayoutThemeCommon;
  layout?: ILayoutThemeLayout;
  sider?: ILayoutThemeSider;
  header?: ILayoutThemeHeader;
  content?: ILayoutThemeContent;
  section?: ILayoutThemeSection;
  footer?: ILayoutThemeFooter;
}

export interface ILayoutSlots {
  sider?: ILayoutSlotProps;
  header?: ILayoutSlotProps;
  content?: ILayoutSlotProps;
  section?: ILayoutSlotProps;
  footer?: ILayoutSlotProps;
}

export interface ILayoutProps {
  /** Sider'ın sabitlenme durumunun `sessionStorage` içinde saklandığı ad. */
  name?: string;
  /**
   * Sider varken yatay dizilimi zorlar. Verilmezse doğrudan yazılan `Layout.Sider` aranır;
   * Sider kendi bileşeninizin içindeyse elle verilir.
   */
  hasSider?: boolean;
  siderWidth?: LayoutSizeValue;
  collapsedWidth?: LayoutSizeValue;
  headerHeight?: LayoutSizeValue;
  stickyHeader?: boolean;
  stickySider?: boolean;
  theme?: ILayoutTheme;
  slots?: ILayoutSlots;
  /** `locale`, Header ve Sider içindeki düğmelerin erişilebilir adlarını çevirir. */
  config?: {
    locale?: Intl.LocalesArgument;
  };
}

export interface ILayoutHeaderProps {
  /** Sağdaki işlemler; `actions` slot'u verilirse o kullanılır. */
  actions?: VNodeChild;
  /** Mobil menü düğmesi; Sider varsa kendiliğinden gösterilir. */
  menuButton?: boolean;
}

export interface ILayoutHeaderSlots extends IChildrenSlots {
  actions?: () => VNode[];
}

export interface ILayoutSiderProps {
  /** Aynı görseller `logo` ve `logo-mini` slot'larıyla da verilebilir. */
  logo?: {
    default?: VNode;
    mini?: VNode;
    onClick?: () => void;
  };
  footer?: VNodeChild;
  defaultCollapsed?: boolean;
  /** Controlled (`v-model:collapsed`). */
  collapsed?: boolean;
  "onUpdate:collapsed"?: (collapsed: boolean) => void;
  collapsible?: boolean;
  /** Sabitleme düğmesinin içeriği. `null` düğmeyi gizler (yerine Header'daki bir düğme kullanılır). */
  trigger?: VNodeChild | null;
  /** `overlay` içeriği itmeden üstünde açılır. */
  mode?: "push" | "overlay";
  width?: LayoutSizeValue;
  collapsedWidth?: LayoutSizeValue;
  position?: "left" | "right";
  reverseArrow?: boolean;
}

export interface ILayoutSiderSlots extends IChildrenSlots {
  logo?: () => VNode[];
  "logo-mini"?: () => VNode[];
  footer?: () => VNode[];
  trigger?: () => VNode[];
}

export interface ILayoutSectionProps {
  fullWidth?: boolean;
  maxWidth?: string;
}
