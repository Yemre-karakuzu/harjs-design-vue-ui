import { Comment, Fragment, Text } from "vue";
import type { VNode, VNodeChild } from "vue";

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

  /** Slot verilmiş ve doluysa içeriğini, değilse aynı adlı prop'un değerini döner. */
  public Resolve = (slot: (() => VNode[]) | undefined, fallback?: VNodeChild): VNodeChild => {
    const nodes = slot?.();
    return this.IsEmpty(nodes) ? fallback : nodes;
  };

  /** `v-for` ve `v-if` sarmalayıcılarını açıp yalnızca elemanları döner; React.Children.toArray karşılığı. */
  public GetElements = (nodes?: VNode[]): VNode[] =>
    (nodes ?? []).flatMap((node) => {
      if (node.type === Comment || node.type === Text) return [];
      if (node.type === Fragment) return Array.isArray(node.children) ? this.GetElements(node.children as VNode[]) : [];
      return [node];
    });
}

export default new SLOTS();
