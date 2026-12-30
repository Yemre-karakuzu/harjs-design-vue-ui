import { Comment, Fragment, Text, camelize, cloneVNode, isVNode } from "vue";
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

  /** `v-for` ve `v-if` sarmalayıcılarını açar; yorumları ve boş metinleri atar. */
  public Flatten = (nodes?: VNode[]): VNode[] =>
    (nodes ?? []).flatMap((node) => {
      if (node.type === Fragment) return Array.isArray(node.children) ? this.Flatten(node.children as VNode[]) : [];
      return this.IsEmpty([node]) ? [] : [node];
    });

  /** Sarmalayıcıları açıp yalnızca elemanları döner; React.Children.toArray karşılığı. */
  public GetElements = (nodes?: VNode[]): VNode[] => this.Flatten(nodes).filter((node) => node.type !== Text);

  /** Elemana yalnızca kendisinde verilmemiş prop'ları ekler; grupların ortak ayarları çocuğunkini ezmez. */
  public WithDefaults = (node: VNode, defaults: Record<string, unknown>): VNode => {
    // Şablonda `upper-case`, JSX'te `upperCase` yazılır; ikisi aynı prop sayılır
    const own = new Set(
      Object.entries(node.props ?? {})
        .filter(([, value]) => value !== undefined)
        .map(([key]) => camelize(key)),
    );
    return cloneVNode(node, Object.fromEntries(Object.entries(defaults).filter(([key]) => !own.has(camelize(key)))));
  };

  /**
   * İçerikteki bileşenlere veri geçirir; React'teki cloneElement ile prop ekleme karşılığı. Prop'u bildirmeyen
   * bileşene verilmez, yoksa Vue onu kök elemana nitelik olarak yazardı. HTML elemanları olduğu gibi kalır.
   */
  public InjectProps = (content: VNodeChild, values: Record<string, unknown>): VNodeChild => {
    if (Array.isArray(content)) return content.map((node) => this.InjectProps(node as VNodeChild, values));
    if (!isVNode(content)) return content;
    if (content.type === Fragment && Array.isArray(content.children)) {
      const next = cloneVNode(content);
      next.children = content.children.map((node) => this.InjectProps(node as VNodeChild, values)) as VNode[];
      return next;
    }
    if (typeof content.type === "string" || typeof content.type === "symbol") return content;

    const declared = (content.type as { props?: string[] | Record<string, unknown> }).props;
    const names = Array.isArray(declared) ? declared : Object.keys(declared ?? {});
    // `onUpdate:x` dinleyicisi, `x` prop'unu bildiren bileşene v-model karşılığı olarak birlikte verilir
    const accepted = Object.entries(values).filter(([key]) => names.includes(key.replace(/^onUpdate:/, "")));
    return cloneVNode(content, Object.fromEntries(accepted));
  };
}

export default new SLOTS();
