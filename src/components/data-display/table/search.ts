// Tablo araç çubuğundaki genel arama ve başlıktaki sıralama düğmesi için saf yardımcılar.

export type SortDirection = "asc" | "desc" | null;

/** Hücre değerlerinden herhangi biri aranan metni içeriyorsa true döner (büyük/küçük harf ve Türkçe i duyarsız). */
const MatchesGlobalSearch = (values: unknown[], text: string, locale?: Intl.LocalesArgument): boolean => {
  const needle = text.trim().toLocaleLowerCase(locale as string | undefined);
  if (!needle) return true;

  return values.some((value) => {
    if (value == null || typeof value === "object" || typeof value === "function") return false;
    return String(value)
      .toLocaleLowerCase(locale as string | undefined)
      .includes(needle);
  });
};

/** Başlık düğmesine her basışta sıralama artan → azalan → kapalı olarak döner. */
const NextSortDirection = (current: SortDirection | undefined): SortDirection => {
  if (current === "asc") return "desc";
  if (current === "desc") return null;
  return "asc";
};

/** Aktif sütun araması ve filtre sayısı (araç çubuğundaki rozet). Değer istemeyen operatörler boşken de sayılır. */
const CountActiveSearches = (
  params: Record<string, unknown> | null | undefined,
  valuelessOperators: readonly number[] = [],
): number => {
  if (!params) return 0;
  return Object.values(params).filter((value) => {
    if (Array.isArray(value)) return value.length > 0;
    if (value && typeof value === "object" && "value" in value) {
      const { value: inner, operator } = value as { value: unknown; operator?: number };
      if (operator !== undefined && valuelessOperators.includes(operator)) return true;
      if (inner && typeof inner === "object") return Object.values(inner).some((v) => v !== "" && v != null);
      return inner !== "" && inner != null;
    }
    return false;
  }).length;
};

/** Sayısal filtre aralığı: tanımsız min/max uygulanmaz, sayıya çevrilemeyen değer elenir. */
const InNumberRange = (value: unknown, range: { min?: number; max?: number }): boolean => {
  const hasMin = typeof range.min === "number" && Number.isFinite(range.min);
  const hasMax = typeof range.max === "number" && Number.isFinite(range.max);
  if (!hasMin && !hasMax) return true;
  if (value == null || value === "") return false;

  const number = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(number)) return false;

  if (hasMin && number < (range.min as number)) return false;
  if (hasMax && number > (range.max as number)) return false;

  return true;
};

/**
 * Aramayı adres sorgusuna çevirir: seçenekler virgülle, aralığın uçları `|` ile ayrılır. Sütunun tüm
 * seçenekleri işaretliyse süzme etkisi olmadığı için sorguya yazılmaz.
 */
const BuildSearchQuery = (
  params: Record<string, { value: unknown } | { value: unknown }[]> | null | undefined,
  optionCounts: Record<string, number> = {},
): string => {
  const record: Record<string, string> = {};

  Object.entries(params ?? {}).forEach(([key, param]) => {
    if (Array.isArray(param)) {
      if (param.length > 0 && param.length !== optionCounts[key]) {
        record[key] = param.map(({ value }) => String(value)).join(",");
      }
      return;
    }

    const { value } = param;
    if (value && typeof value === "object") {
      const [start, end] = "min" in value || "max" in value ? ["min", "max"] : ["start", "end"];
      record[key] = [start, end].map((edge) => String((value as Record<string, unknown>)[edge] ?? "")).join("|");
    } else record[key] = String(value ?? "");
  });

  return new URLSearchParams(record).toString();
};

/** Ekrandaki satırların yeni sırasını tüm veriye işler; sayfa ya da arama dışında kalan satırlar yerinde durur. */
const MergeVisibleOrder = <T>(data: readonly T[], visible: readonly T[], next: readonly T[]): T[] => {
  const slots = visible.map((item) => data.indexOf(item)).sort((a, b) => a - b);
  const merged = [...data];
  slots.forEach((slot, index) => {
    if (slot !== -1) merged[slot] = next[index];
  });

  return merged;
};

export {
  BuildSearchQuery,
  CountActiveSearches,
  MergeVisibleOrder,
  InNumberRange,
  MatchesGlobalSearch,
  NextSortDirection,
};
