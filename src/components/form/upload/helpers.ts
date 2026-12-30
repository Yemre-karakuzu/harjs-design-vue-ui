export function areSameFiles(left: File[], right: File[]) {
  if (left === right) return true;
  if (left.length !== right.length) return false;

  return left.every((file, index) => {
    const other = right[index];

    return (
      file === other ||
      (file.name === other.name && file.size === other.size && file.lastModified === other.lastModified)
    );
  });
}

export function formatFileSize(bytes: number): { value: string; unit: string } {
  if (bytes < 1024) return { value: String(bytes), unit: "B" };
  if (bytes < 1024 * 1024) return { value: (bytes / 1024).toFixed(bytes < 10 * 1024 ? 2 : 1), unit: "KB" };

  return { value: (bytes / (1024 * 1024)).toFixed(1), unit: "MB" };
}

export function openFilePreview(file: File) {
  const url = URL.createObjectURL(file);

  window.open(url, "_blank");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Dosyayı `data:` adresi olarak okur. */
export function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Aynı adlı dosya ikinci kez eklenmez. */
export function mergeFiles(current: File[], incoming: File[]): File[] {
  const names = new Set(current.map((file) => file.name));
  return [...current, ...incoming.filter((file) => !names.has(file.name))];
}

/** Dosyanın takıldığı ilk denetim; geçerliyse undefined döner. */
export function getFileError(file: File, allowedTypes?: string[], maxSize?: number): "type" | "size" | undefined {
  if (allowedTypes && !allowedTypes.includes(file.type)) return "type";
  if (maxSize && file.size > maxSize * 1024 * 1024) return "size";
  return undefined;
}
