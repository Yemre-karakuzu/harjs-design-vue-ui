import type { HTMLAttributes, VNode } from "vue";
import type {
  BorderRadiuses,
  DrawerPlacement,
  DrawerSizes,
  Errors,
  TabProps,
  ValidationProps,
} from "../../../libs/infrastructure/types";
import type TabsProps from "../../data-display/tabs/IProps";

type DrawerTabsConfig = Omit<TabsProps, "name" | "tabs" | "modelValue" | "onUpdate:modelValue" | "onClose">;

interface IProps extends Omit<HTMLAttributes, "title"> {
  title?: string;
  /** Verilirse açık sekme `sessionStorage` içinde bu adla saklanır. */
  name?: string;
  size?: DrawerSizes;
  placement?: DrawerPlacement;
  tabs?: TabProps[];
  /** Controlled (`v-model`) seçili sekmenin sırası (0'dan başlar). */
  modelValue?: number;
  "onUpdate:modelValue"?: (currentTab: number) => void;
  border?: { radius: Exclude<BorderRadiuses, "full"> };
  /** `v-model:open` ile bağlanır. */
  open: boolean;
  "onUpdate:open"?: (open: boolean) => void;
  /**
   * Verilirse Drawer kapanmadan önce kurallar denetlenir; hata varsa açık kalır. Kuralın `step` değeri
   * 1'den başlayan sekme sırasıdır. Hatalar slot'a ve `errors` prop'unu bildiren içerik bileşenlerine geçer.
   */
  validation?: {
    data: object;
    /** `never`: kural dizisi, kendi form tipiyle yazılmış olsa da kabul edilir. */
    rules: ValidationProps<never>[];
  };
  /** Çekmece ya da bir sekme kapatılırken; sekmenin sırasını verir. */
  onClose?: (closeTab: number) => void;
  disableCloseOnBackdrop?: boolean;
  disableCloseOnEsc?: boolean;
  config?: {
    locale?: Intl.LocalesArgument;
    freeContent?: boolean;
    tabs?: DrawerTabsConfig;
  };
}

export interface IDrawerSlots {
  /** `tabs` varsa `content` verilmeyen sekmelerin, yoksa çekmecenin içeriği. */
  default?: (scope: { tab?: TabProps; index: number; errors: Errors<Record<string, string>> }) => VNode[];
}

export default IProps;
