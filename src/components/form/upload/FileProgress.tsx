import { defineComponent } from "vue";
import type { Color, UploadFileStatus, UploadProgressItem } from "../../../libs/infrastructure/types";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IUploadLocale from "../../../libs/core/application/locales/upload/IUploadLocale";
import UploadTR from "../../../libs/core/application/locales/upload/tr";
import UploadEN from "../../../libs/core/application/locales/upload/en";
import Progress from "../../feedback/progress";

interface IProps {
  progress?: UploadProgressItem;
  locale?: Intl.LocalesArgument;
}

const STATUS: Partial<Record<UploadFileStatus, { label: keyof IUploadLocale; color: Color }>> = {
  uploading: { label: "Upload.Progress.Uploading", color: "primary" },
  success: { label: "Upload.Progress.Success", color: "green" },
  error: { label: "Upload.Progress.Error", color: "red" },
};

const FileProgress = defineComponent(
  (props: IProps) => {
    // hooks
    const { t } = useTranslation<IUploadLocale>(() => String(props.locale ?? "tr"), { tr: UploadTR, en: UploadEN });

    return () => {
      if (!props.progress) return null;

      // variables
      const status = props.progress.status ?? "uploading";
      const percent = Math.min(100, Math.max(0, Math.round(props.progress.percent)));
      const appearance = STATUS[status];

      if (!appearance) return null;

      return (
        <div class={["file-progress", status]}>
          <div class="file-progress-meta">
            <span class="label">{t(appearance.label, percent)}</span>
          </div>
          <Progress value={percent} color={appearance.color} size="sm" />
        </div>
      );
    };
  },
  { name: "Upload.FileProgress", props: { progress: null, locale: null } },
);

export default FileProgress;
