import { inject } from "vue";
import type { InjectionKey, Ref } from "vue";
import type { SplitterSize } from "./helpers";

/** Paneller ekrandaki sıralarıyla (0'dan başlar) seçilir. */
export interface ISplitterContext {
  sizes: Readonly<Ref<SplitterSize[]>>;
  collapsed: Readonly<Ref<boolean[]>>;
  collapse: (index: number) => void;
  expand: (index: number) => void;
  toggle: (index: number) => void;
  reset: () => void;
}

export const SplitterContext: InjectionKey<ISplitterContext> = Symbol("har-splitter");

export const useSplitter = () => {
  const context = inject(SplitterContext, null);

  if (!context) throw new Error("useSplitter must be used within a Splitter");

  return context;
};
