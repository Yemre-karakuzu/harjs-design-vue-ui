/** Değer sütun, satır ya da span sayısı mı; değilse CSS metni olarak kullanılır. */
export const isCount = (value: unknown): value is number => typeof value === "number" && value > 0;
