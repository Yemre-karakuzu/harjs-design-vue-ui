import { computed, defineComponent, onMounted, ref, shallowRef, watch } from "vue";
import type { ValidationError } from "./Props";
import type { MimeTypes, UploadProgress } from "../../../libs/infrastructure/types";
import Utils from "../../../libs/infrastructure/shared/Utils";
import Buttons from "./Buttons";
import FileProgress from "./FileProgress";
import { FileIcon, WarningDiamondIcon } from "./FileIcon";
import { formatFileSize, readAsDataUrl } from "./helpers";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IUploadLocale from "../../../libs/core/application/locales/upload/IUploadLocale";
import UploadTR from "../../../libs/core/application/locales/upload/tr";
import UploadEN from "../../../libs/core/application/locales/upload/en";

interface IProps {
  files: File[];
  validationErrors: ValidationError[];
  progress: UploadProgress;
  locale?: Intl.LocalesArgument;
  onRemove: (file: File) => void;
}

const isImage = (file: File) => file.type.includes("image");

const Dropzone = defineComponent(
  (props: IProps) => {
    // states
    const selectedName = ref<string>();
    const previews = shallowRef<Record<string, string>>({});

    // hooks
    const { t } = useTranslation<IUploadLocale>(() => String(props.locale ?? "tr"), { tr: UploadTR, en: UploadEN });

    // variables
    // Seçili dosya listeden silinirse ilk dosyaya dönülür
    const selectedFile = computed(
      () => props.files.find((file) => file.name === selectedName.value) ?? (props.files[0] as File | undefined),
    );

    // methods
    const handleSelect = (event: Event, file: File) => {
      event.stopPropagation();
      selectedName.value = file.name;
    };

    const renderSeparator = () => (
      <span class="file-meta-sep" aria-hidden="true">
        ·
      </span>
    );

    const renderFileCard = (file: File) => {
      // variables
      const message = props.validationErrors.find((error) => error.fileName === file.name)?.message;
      const status = props.progress[file.name]?.status;
      const fileSize = formatFileSize(file.size);
      const isSelected = selectedFile.value === file;

      // refs
      const _itemClassName = [
        "item",
        isSelected ? "is-selected" : undefined,
        status === "uploading" || status === "success" ? `is-${status}` : undefined,
        status === "error" || message ? "is-error" : undefined,
      ];

      return (
        <div
          key={file.name}
          role="option"
          tabindex={0}
          aria-selected={isSelected}
          class={_itemClassName}
          onClick={(event: MouseEvent) => handleSelect(event, file)}
          onKeydown={(event: KeyboardEvent) => {
            // Satırın içindeki sil düğmesinin kendi klavye davranışı vardır
            if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
            event.preventDefault();
            handleSelect(event, file);
          }}
        >
          <div class="thumb">
            {isImage(file) ? (
              <img src={previews.value[file.name]} alt="" />
            ) : (
              <FileIcon mimeType={file.type as MimeTypes} size={20} />
            )}

            {message ? (
              <div class="error" title={message}>
                <WarningDiamondIcon size={12} />
              </div>
            ) : null}
          </div>

          <div class="item-copy">
            <span class="item-name" title={file.name}>
              {file.name}
            </span>
            <span class="item-meta">
              {fileSize.value} {fileSize.unit}
            </span>
          </div>

          <Buttons file={file} locale={props.locale} actions={["remove"]} onRemove={props.onRemove} />
        </div>
      );
    };

    const renderPreview = (file: File) => {
      // variables
      const fileProgress = props.progress[file.name];
      const fileSize = formatFileSize(file.size);
      const count = props.files.length;

      return (
        <div
          key="preview"
          class={["preview", fileProgress?.status === "uploading" ? "is-uploading" : undefined]}
          onClick={(event: MouseEvent) => event.stopPropagation()}
        >
          {isImage(file) ? (
            <img src={previews.value[file.name]} class="selected-image" alt={file.name} />
          ) : (
            <div class="preview-fallback">
              <span class="preview-fallback-icon">
                <FileIcon mimeType={file.type as MimeTypes} size={32} />
              </span>
              <span>{t("Upload.NoPreview")}</span>
            </div>
          )}

          <Buttons file={file} locale={props.locale} onRemove={props.onRemove} />

          <div class="informations">
            <div class="file-copy">
              <span class="file-name" title={file.name}>
                {file.name}
              </span>

              <div class="file-meta">
                <span class="file-size">
                  {fileSize.value} {fileSize.unit}
                </span>
                {renderSeparator()}
                <span class="file-type">{Utils.GetFileTypeInformation(file.type as MimeTypes).readableType}</span>
                {count > 1
                  ? [
                      renderSeparator(),
                      <span class="file-index">
                        {props.files.indexOf(file) + 1} / {count}
                      </span>,
                    ]
                  : null}
              </div>
            </div>

            <FileProgress progress={fileProgress} locale={props.locale} />
          </div>
        </div>
      );
    };

    // effects
    // Görseller önizleme için okunur; okuma bitmeden liste değişirse eski sonuç atılır.
    // FileReader sunucuda olmadığından izleme mount sonrasında başlar.
    onMounted(() => {
      watch(
        () => props.files,
        async (files, _previous, onCleanup) => {
          let isCancelled = false;
          onCleanup(() => {
            isCancelled = true;
          });

          const entries = await Promise.all(
            files.filter(isImage).map(async (file) => [file.name, await readAsDataUrl(file)] as const),
          );
          if (!isCancelled) previews.value = Object.fromEntries(entries);
        },
        { immediate: true },
      );
    });

    return () => {
      if (!selectedFile.value) return null;

      return [
        renderPreview(selectedFile.value),
        props.files.length > 1 ? (
          <div
            key="items"
            class="items"
            role="listbox"
            aria-label={t("Upload.Files", props.files.length)}
            onClick={(event: MouseEvent) => event.stopPropagation()}
          >
            <div class="items-header">{t("Upload.Files", props.files.length)}</div>
            {props.files.map(renderFileCard)}
          </div>
        ) : null,
      ];
    };
  },
  {
    name: "Upload.Dropzone",
    props: { files: null, validationErrors: null, progress: null, locale: null, onRemove: null },
  },
);

export default Dropzone;
