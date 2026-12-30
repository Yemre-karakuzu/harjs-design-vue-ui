import type { HTMLAttributes, VNode, VNodeChild } from "vue";
import type { Sizes } from "../../../libs/infrastructure/types";
import type { IBorderProps, IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";
import type IPopoverProps from "../popover/IProps";

export type ModalSize = Sizes | "full";

interface IProps extends IBorderProps, Omit<HTMLAttributes, "title"> {
  /** `v-model:open` ile bağlanır. */
  open: boolean;
  "onUpdate:open"?: (open: boolean) => void;
  /** Verilirse kapat düğmesi modalı kapatmaz; bu ayarlarla bir Popover açar. */
  closePopover?: IPopoverProps;
  title?: string;
  description?: string;
  /** Alt bölüm; `footer` slot'u verilirse o kullanılır. */
  footer?: VNodeChild;
  size?: ModalSize;
  onClose?: () => void;
  disableCloseOnBackdrop?: boolean;
  disableCloseOnEsc?: boolean;
  config?: {
    locale?: Intl.LocalesArgument;
    freeContent?: boolean;
    keepMounted?: boolean;
  };
}

export interface IModalSlots extends IChildrenSlots {
  footer?: () => VNode[];
}

export default IProps;
