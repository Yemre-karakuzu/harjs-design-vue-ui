import type { CSSProperties } from "vue";

class STYLE {
  /** Sayıyı piksele çevirir; Vue, React'ten farklı olarak sayısal style değerlerine `px` eklemez. */
  public ToLength = (value?: string | number): string | undefined => (typeof value === "number" ? `${value}px` : value);

  /**
   * Verilmeyen alanları atar. Vue `undefined` değeri boş metin olarak yazdığı için
   * `rowGap: undefined`, kendinden önce yazılan `gap` kısayolunu silerdi.
   */
  public Compact = (style: CSSProperties): CSSProperties =>
    Object.fromEntries(Object.entries(style).filter(([, value]) => value != null));
}

export default new STYLE();
