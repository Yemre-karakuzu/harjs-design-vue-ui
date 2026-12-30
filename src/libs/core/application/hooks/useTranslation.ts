import { computed, toValue } from "vue";
import type { MaybeRefOrGetter } from "vue";
import Utils from "../../../infrastructure/shared/Utils";

const FALLBACK_LANGUAGE = "tr";

/**
 * `@harjs/translation` React'e bağlı olduğu için aynı imzanın Vue karşılığı burada durur.
 * Dil ref ya da getter olarak verilirse metinler dil değiştiğinde kendiliğinden güncellenir.
 */
const useTranslation = <TBaseLocale extends object>(
  language: MaybeRefOrGetter<string | undefined>,
  translations: Record<string, TBaseLocale>,
) => {
  // variables
  const currentLanguage = computed(() => toValue(language) ?? FALLBACK_LANGUAGE);

  // methods
  const t = (key: Extract<keyof TBaseLocale, string>, ...args: unknown[]): string => {
    // "en-US" gibi bölgeli kodlar dil koduna, tanımsız diller Türkçeye düşer.
    const code = currentLanguage.value;
    const locale = translations[code] ?? translations[code.split("-")[0]] ?? translations[FALLBACK_LANGUAGE];

    return Utils.StringFormat(String(locale?.[key] ?? ""), ...args);
  };

  return { t, currentLanguage };
};

export default useTranslation;
