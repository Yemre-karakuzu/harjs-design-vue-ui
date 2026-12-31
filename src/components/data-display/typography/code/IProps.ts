import type { HTMLAttributes } from "vue";

interface IProps extends HTMLAttributes {
  /** Renklendirilecek kaynak; varsayılan slottaki metinden önceliklidir. Şablon boşlukları kırptığı için çok satırlı kodda kullanılır. */
  code?: string;
  /** Dil anahtarı. Hazır diller: tsx, js, html, json, bash. Yenisi `registerHighlighter` ile eklenir. */
  lang?: string;
  /** Yalnız bu örnekte dilin kayıtlı renklendiricisi yerine kullanılır. Sonucu HTML olarak basılır; metni kaçışlamalıdır. */
  highlight?: (code: string, lang: string) => string;
}

export default IProps;
