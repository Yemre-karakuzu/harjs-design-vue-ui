import type { HTMLAttributes, VNode, VNodeChild } from "vue";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";
import type { Sizes } from "../../../libs/infrastructure/types";
import type { TooltipDirection } from "../tooltip/position";

export type ToggleTipSize = Extract<Sizes, "xs" | "sm" | "md" | "lg">;

export type ToggleTipDirection = TooltipDirection;

/** Verilmeyen metinler `config.locale` dilinden gelir. */
export interface IToggleTipTexts {
  /** Hazır bilgi butonunun ekran okuyucuya okunan adı. */
  trigger?: string;
  /** Açılan panelin ekran okuyucuya okunan adı. */
  panel?: string;
}

export interface IToggleTipConfig {
  /** Tercih edilen yön. Sığmazsa karşı tarafa, o da olmazsa en geniş tarafa açılır. */
  direction?: ToggleTipDirection;
  /** Panelden tetikleyiciyi gösteren ok. */
  arrow?: boolean;
  /** Tetikleyici ile panel arasındaki boşluk (px). */
  gap?: number;
  close?: {
    /** Escape ile kapanır. */
    escape?: boolean;
    /** Dışarı tıklanınca ya da focus dışarı çıkınca kapanır. */
    outside?: boolean;
  };
  focus?: {
    /** Açılınca focus panele geçer. */
    auto?: boolean;
    /** Kapanınca focus tetikleyiciye döner. */
    restore?: boolean;
  };
  /** Varsayılan slot boşken gösterilen bilgi butonunun ikonu. */
  icon?: VNode;
  texts?: IToggleTipTexts;
  locale?: Intl.LocalesArgument;
}

interface IProps extends HTMLAttributes {
  /** Panelde gösterilen içerik; `content` slot'u verilirse o kullanılır. */
  content?: VNodeChild;
  size?: ToggleTipSize;
  /** Controlled (`v-model:open`) açılıp kapanma. */
  open?: boolean;
  /** Uncontrolled başlangıç durumu. */
  defaultOpen?: boolean;
  "onUpdate:open"?: (open: boolean) => void;
  config?: IToggleTipConfig;
}

/** Varsayılan slot tetikleyicidir; boşsa hazır bilgi butonu gösterilir. */
export interface IToggleTipSlots extends IChildrenSlots {
  content?: () => VNode[];
}

export default IProps;
