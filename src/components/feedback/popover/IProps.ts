import type { VNode, VNodeChild } from "vue";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

interface IProps {
  title?: string;
  message?: string;
  /** Panelin içeriği; `content` slot'u verilirse o kullanılır. */
  content?: VNodeChild;
  /** Verilirse (`@confirm`) panelin altında iptal ve onay düğmeleri gösterilir. */
  onConfirm?: ((confirm: boolean) => void) | null;
  /**
   * `true` iken pencere odağı kaybedince panel açık kalır. Panelde dosya seçici varsa kullanılır;
   * verilmezse panel kapanır.
   */
  windowBlur?: boolean;
  fullWidth?: boolean;
  config?: {
    locale?: Intl.LocalesArgument;
    buttons?: {
      okay?: string;
      cancel?: string;
    };
  };
}

/** Varsayılan slot tetikleyicidir. */
export interface IPopoverSlots extends IChildrenSlots {
  content?: () => VNode[];
}

export default IProps;
