import { watch } from "vue";
import type { Ref } from "vue";
import type { IValidationProps } from "../../../infrastructure/types/IGlobalProps";

// Aynı gönderimde hata alan alanlar burada toplanır; yalnızca sayfadaki ilk alana kaydırılır.
const PENDING = new Set<Element>();

const isBefore = (first: Element, second: Element) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

const scrollToFirst = () => {
  const [first, ...rest] = Array.from(PENDING).filter((element) => element.isConnected);
  PENDING.clear();
  if (!first) return;

  const target = rest.reduce((top, element) => (isBefore(element, top) ? element : top), first);
  const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: isReduced ? "auto" : "smooth", block: "center" });
};

/**
 * `validation.scrollTo` açıkken alan hata aldığında sayfayı o alana kaydırır.
 * `validation` prop'u getter olarak verilir: `useValidationScroll(_input, () => props.validation)`.
 */
const useValidationScroll = <T extends Element>(
  _target: Readonly<Ref<T | null>>,
  validation: () => IValidationProps["validation"],
) => {
  // effects
  // Hata metni belirdiğinde çalışır; metin değişirse yeniden kaydırmaz.
  // Hedef eleman da izlenir: alan hatalı durumda mount edilirse ref sonradan dolar.
  watch(
    [() => Boolean(validation()?.scrollTo && validation()?.text), _target],
    ([isActive, element], _previous, onCleanup) => {
      if (!isActive || !element) return;

      if (PENDING.size === 0) requestAnimationFrame(scrollToFirst);
      PENDING.add(element);

      onCleanup(() => PENDING.delete(element));
    },
    { flush: "post", immediate: true },
  );
};

export default useValidationScroll;
