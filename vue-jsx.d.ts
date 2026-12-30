// vue-jsx.d.ts
import type { VNodeChild } from "vue";

type SlotFunction = (...args: never[]) => VNodeChild;

// "jsx": "react-jsx" içeriği "children" adıyla iletir ama vue/jsx-runtime bu alanı tiplemez.
// Native elemanlarda içerik doğrudan, bileşenlerde slot fonksiyonu ya da slot nesnesi olarak yazılır.
declare module "@vue/runtime-dom" {
  interface ReservedProps {
    children?: VNodeChild | SlotFunction | Record<string, SlotFunction>;
  }
}
