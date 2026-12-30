import type { FunctionalComponent } from "vue";
import type { ValidationError } from "./Props";
import Utils from "../../../libs/infrastructure/shared/Utils";
import type { MimeTypes, UploadProgress } from "../../../libs/infrastructure/types";
import Buttons from "./Buttons";
import FileProgress from "./FileProgress";
import { FileIcon, WarningDiamondIcon } from "./FileIcon";
import { formatFileSize } from "./helpers";

interface IProps {
  type: "list" | "grid";
  direction: "row" | "column";
  files: File[];
  validationErrors: ValidationError[];
  progress: UploadProgress;
  locale?: Intl.LocalesArgument;
  onRemove: (file: File) => void;
}

const List: FunctionalComponent<IProps> = ({
  type,
  direction,
  files,
  validationErrors,
  progress,
  locale,
  onRemove,
}) => (
  <ul class={[type, direction]}>
    {files.map((file) => {
      // variables
      const message = validationErrors.find((error) => error.fileName === file.name)?.message;
      const fileProgress = progress[file.name];
      const fileSize = formatFileSize(file.size);
      const status = fileProgress?.status;

      // refs
      let _itemClassName = "is-ready";
      if (status === "error" || message) _itemClassName = "is-error";
      else if (status === "uploading" || status === "success") _itemClassName = `is-${status}`;

      return (
        <li key={file.name} class={_itemClassName}>
          {/* İkon yüzeyi dosyanın durumuna göre renk alır (CSS) */}
          <div class="file-thumb" aria-hidden="true">
            <FileIcon mimeType={file.type as MimeTypes} size={24} />
          </div>

          <div class="file-body">
            <span class="file-name" title={file.name}>
              {file.name}
            </span>

            <div class="file-meta">
              <span class="file-size">
                {fileSize.value} {fileSize.unit}
              </span>
              <span class="file-meta-sep" aria-hidden="true">
                ·
              </span>
              <span class="file-type">{Utils.GetFileTypeInformation(file.type as MimeTypes).readableType}</span>
            </div>

            {message ? (
              <div class="error" role="alert">
                <WarningDiamondIcon size={16} />
                <span>{message}</span>
              </div>
            ) : null}

            <FileProgress progress={fileProgress} locale={locale} />
          </div>

          <Buttons file={file} locale={locale} onRemove={onRemove} />
        </li>
      );
    })}
  </ul>
);

List.displayName = "Upload.List";
List.props = ["type", "direction", "files", "validationErrors", "progress", "locale", "onRemove"];

export default List;
