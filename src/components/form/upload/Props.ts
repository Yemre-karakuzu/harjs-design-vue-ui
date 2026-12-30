import type { MimeTypes, UploadProgress, UploadRequestOption } from "../../../libs/infrastructure/types";
import type {
  IColorProps,
  IDisabledProps,
  ISizeProps,
  IValidationProps,
} from "../../../libs/infrastructure/types/IGlobalProps";

export type ValidationError = { fileName: string; message: string };

type Props = {
  text: string;
  /** Controlled (`v-model`) dosyalar; `allowedTypes` ya da `maxSize` denetiminden geçemeyenler de listededir. */
  modelValue?: File[];
  "onUpdate:modelValue"?: (files: File[]) => void;
  /**
   * Seçim değişip dosyalar okununca çalışır (`@change`). `formData` ve `base64` yalnızca geçerli dosyaları içerir;
   * en az bir dosya denetimden geçemediyse `isInvalidFileExist` true olur.
   */
  onChange?: (formData: FormData, files: File[], base64: string[], isInvalidFileExist: boolean) => void;
  allowedTypes?: MimeTypes[];
  /** Dosya başına en büyük boyut (MB). */
  maxSize?: number;
  type?: "list" | "grid" | "dropzone";
  direction?: "row" | "column";
  fullWidth?: boolean;
  multiple?: boolean;
  /** Dosya adına göre yükleme ilerlemesi; isteği üst bileşen yönetiyorsa kullanılır. */
  progress?: UploadProgress;
  /** Verilirse her geçerli dosya için çalışır ve ilerlemeyi bileşen tutar; `progress` kayıtları önceliklidir. */
  onRequest?: (options: UploadRequestOption) => void | Promise<void>;
  config?: {
    locale?: Intl.LocalesArgument;
  };
} & ISizeProps &
  IColorProps &
  IValidationProps &
  IDisabledProps;

export default Props;
