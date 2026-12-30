import { Comment, Fragment, Text } from "vue";
import type { VNode } from "vue";

class SLOTS {
  /** Slot içeriği görünür bir şey üretmiyorsa `true` döner (`v-if` yorum düğümü, boş metin, boş liste). */
  public IsEmpty = (nodes?: VNode[]): boolean =>
    !nodes?.some((node) => {
      if (node.type === Comment) return false;
      if (node.type === Text) return String(node.children ?? "").trim() !== "";
      if (node.type === Fragment && Array.isArray(node.children)) return !this.IsEmpty(node.children as VNode[]);
      return true;
    });

  /** Slot yalnızca düz metinse metni döner; iç içe eleman varsa `undefined`. */
  public GetText = (nodes?: VNode[]): string | undefined =>
    nodes?.length && nodes.every((node) => node.type === Text)
      ? nodes.map((node) => String(node.children ?? "")).join("")
      : undefined;
}

export default new SLOTS();
