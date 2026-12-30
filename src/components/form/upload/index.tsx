import { computed, defineComponent, onMounted, ref, shallowRef, watch } from "vue";
import type { VNodeChild } from "vue";
import type Props from "./Props";
import type { ValidationError } from "./Props";
import "../../../assets/css/components/form/upload/styles.css";
import type { UploadProgress, UploadProgressItem } from "../../../libs/infrastructure/types";
import Dropzone from "./Dropzone";
import Button from "../button";
import List from "./List";
import useValidationScroll from "../../../libs/core/application/hooks/useValidationScroll";
import { areSameFiles, getFileError, mergeFiles, readAsDataUrl } from "./helpers";
import { Icon } from "../../icons";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IUploadLocale from "../../../libs/core/application/locales/upload/IUploadLocale";
import UploadTR from "../../../libs/core/application/locales/upload/tr";
import UploadEN from "../../../libs/core/application/locales/upload/en";

const Upload = defineComponent(
  (props: Props, { emit }) => {
    // refs
    const _input = ref<HTMLInputElement | null>(null);
    const _upload = ref<HTMLDivElement | null>(null);
    // onRequest her dosya için bir kez çalışır
    const _requestedFiles = new Set<string>();

    // states
    const files = shallowRef<File[]>(props.modelValue ?? []);
    const internalProgress = shallowRef<UploadProgress>({});
    const isDragging = ref(false);

    // hooks
    const { t } = useTranslation<IUploadLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: UploadTR,
      en: UploadEN,
    });
    useValidationScroll(_upload, () => props.validation);

    // variables
    const progress = computed<UploadProgress>(() => ({ ...internalProgress.value, ...props.progress }));
    const triggerColor = computed(() => (props.validation?.text ? "red" : props.color));
    const validationErrors = computed(() =>
      files.value.flatMap<ValidationError>((file) => {
        const error = getFileError(file, props.allowedTypes, props.maxSize);
        if (!error) return [];
        return { fileName: file.name, message: t(error === "type" ? "Upload.Error.Type" : "Upload.Error.Size") };
      }),
    );
    const helpText = computed(() =>
      [
        props.allowedTypes?.map((allowedType) => allowedType.split("/")[1].toLocaleUpperCase()).join(", "),
        props.maxSize ? t("Upload.Dropzone.MaxSize", props.maxSize) : undefined,
      ]
        .filter(Boolean)
        .join(" · "),
    );

    // methods
    const openFilePicker = () => {
      if (!props.disabled) _input.value?.click();
    };

    const changeFiles = (next: File[]) => {
      files.value = next;
      emit("update:modelValue", next);
    };

    const handleFiles = (list: FileList | null | undefined) => {
      const incoming = Array.from(list ?? []);
      changeFiles(props.multiple ? mergeFiles(files.value, incoming) : incoming);
    };

    const handleRemove = (file: File) => {
      const { [file.name]: _removed, ...rest } = internalProgress.value;

      _requestedFiles.delete(file.name);
      internalProgress.value = rest;
      changeFiles(files.value.filter((item) => item.name !== file.name));
    };

    const setProgress = (file: File, item: UploadProgressItem) => {
      // Yükleme sürerken kaldırılan dosyanın ilerlemesi geri gelmez
      if (!files.value.some((current) => current.name === file.name)) return;
      internalProgress.value = { ...internalProgress.value, [file.name]: item };
    };

    const runRequest = async (file: File) => {
      if (!props.onRequest || _requestedFiles.has(file.name)) return;

      const handleError = () =>
        setProgress(file, { percent: internalProgress.value[file.name]?.percent ?? 0, status: "error" });

      _requestedFiles.add(file.name);
      setProgress(file, { percent: 0, status: "uploading" });

      try {
        await props.onRequest({
          file,
          onProgress: (percent) =>
            setProgress(file, { percent: Math.min(100, Math.max(0, percent)), status: "uploading" }),
          onSuccess: () => setProgress(file, { percent: 100, status: "success" }),
          onError: handleError,
        });
      } catch {
        handleError();
      }
    };

    const handleDrag = (event: DragEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (!props.disabled) isDragging.value = event.type === "dragenter" || event.type === "dragover";
    };

    const handleDrop = (event: DragEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (props.disabled) return;

      if (event.dataTransfer?.files.length) handleFiles(event.dataTransfer.files);
      isDragging.value = false;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (files.value.length > 0 || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      openFilePicker();
    };

    const processFiles = async (selected: File[], isCancelled: () => boolean) => {
      // Dosya alanı görünen listeyle aynı tutulur; form gönderilirse silinen dosya gitmez
      const dataTransfer = new DataTransfer();
      selected.forEach((file) => dataTransfer.items.add(file));
      if (_input.value) _input.value.files = dataTransfer.files;

      if (selected.length === 0) {
        internalProgress.value = {};
        _requestedFiles.clear();
      }

      const formData = new FormData();
      const validFiles = selected.filter((file) => !getFileError(file, props.allowedTypes, props.maxSize));
      validFiles.forEach((file) => formData.append("file", file));

      const base64 = await Promise.all(validFiles.map(readAsDataUrl));
      if (isCancelled()) return;

      emit("change", formData, selected, base64, validFiles.length < selected.length);
      validFiles.forEach(runRequest);
    };

    const renderButton = () => [
      <Button
        type="button"
        variant="outlined"
        color={triggerColor.value}
        icon={{ element: <Icon icon="Upload" size={16} /> }}
        fullWidth={props.fullWidth}
        size={props.size}
        disabled={props.disabled}
        onClick={openFilePicker}
      >
        {() => (props.text ? <span>{props.text}</span> : null)}
      </Button>,

      files.value.length > 0 ? (
        <List
          type={props.type === "grid" ? "grid" : "list"}
          direction={props.direction ?? (props.type === "grid" ? "row" : "column")}
          files={files.value}
          validationErrors={validationErrors.value}
          progress={progress.value}
          locale={props.config?.locale}
          onRemove={handleRemove}
        />
      ) : null,
    ];

    const renderDropzone = (): VNodeChild => {
      // variables
      const hasFile = files.value.length > 0;

      // refs
      const _dropzoneClassName = [
        "button",
        "dropzone",
        hasFile ? "has-file" : undefined,
        isDragging.value ? "dragging" : undefined,
      ];

      return (
        <div class="har-upload-button">
          <div
            class={_dropzoneClassName}
            role={hasFile ? undefined : "button"}
            tabindex={hasFile || props.disabled ? undefined : 0}
            aria-disabled={props.disabled || undefined}
            onDragenter={handleDrag}
            onDragleave={handleDrag}
            onDragover={handleDrag}
            onDrop={handleDrop}
            onClick={openFilePicker}
            onKeydown={handleKeyDown}
          >
            {hasFile ? (
              <Dropzone
                files={files.value}
                validationErrors={validationErrors.value}
                progress={progress.value}
                locale={props.config?.locale}
                onRemove={handleRemove}
              />
            ) : (
              <div class="upload">
                <Icon icon="Upload" size={32} />

                <div class="copy">
                  {props.text ? <span class="title">{props.text}</span> : null}
                  <span class="action">
                    {t("Upload.Dropzone.Or")} <strong>{t("Upload.Dropzone.Choose")}</strong>
                  </span>
                  {helpText.value ? <span class="help">{helpText.value}</span> : null}
                </div>
              </div>
            )}
          </div>
        </div>
      );
    };

    // effects
    watch(
      () => props.modelValue,
      (next) => {
        if (!areSameFiles(next ?? [], files.value)) files.value = next ?? [];
      },
    );

    // Okuma bitmeden liste yine değişirse yalnızca son seçim bildirilir
    watch(files, (selected, _previous, onCleanup) => {
      let isCancelled = false;
      onCleanup(() => {
        isCancelled = true;
      });
      processFiles(selected, () => isCancelled);
    });

    // Başlangıçta verilen dosyalar da denetlenir ve istek onlar için de çalışır
    onMounted(() => {
      const initial = files.value;
      if (initial.length > 0) processFiles(initial, () => files.value !== initial);
    });

    return () => {
      // variables
      const { validation, disabled } = props;

      // refs
      const _uploadClassName = [
        "har-upload",
        triggerColor.value,
        disabled ? "disabled" : undefined,
        validation?.text ? "invalid" : undefined,
      ];

      return (
        <div ref={_upload} class={_uploadClassName}>
          <input
            ref={_input}
            type="file"
            accept={props.allowedTypes?.join(",")}
            multiple={props.multiple}
            disabled={disabled}
            onChange={(event: Event) => {
              // Dosya alanının kendi change olayı bileşenin `change` olayıyla karışmasın
              event.stopPropagation();
              handleFiles((event.target as HTMLInputElement).files);
            }}
          />

          {props.type === "dropzone" ? renderDropzone() : renderButton()}

          {validation?.text ? <span class="har-validation-text">{validation.text}</span> : null}
        </div>
      );
    };
  },
  {
    name: "Upload",
    props: {
      text: null,
      modelValue: null,
      allowedTypes: null,
      maxSize: null,
      type: { default: "list" },
      direction: null,
      size: null,
      color: { default: "primary" },
      fullWidth: Boolean,
      multiple: Boolean,
      progress: null,
      onRequest: null,
      disabled: Boolean,
      validation: null,
      config: null,
    },
    emits: {
      "update:modelValue": (_files: File[]) => true,
      change: (_formData: FormData, _files: File[], _base64: string[], _isInvalidFileExist: boolean) => true,
    },
  },
);

export type { ValidationError } from "./Props";
export default Upload;
