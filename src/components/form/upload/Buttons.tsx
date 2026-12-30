import { defineComponent } from "vue";
import Button from "../button";
import { openFilePreview } from "./helpers";
import { Icon } from "../../icons";
import type { Color, Icons } from "../../../libs/infrastructure/types";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IUploadLocale from "../../../libs/core/application/locales/upload/IUploadLocale";
import UploadTR from "../../../libs/core/application/locales/upload/tr";
import UploadEN from "../../../libs/core/application/locales/upload/en";

type Action = "download" | "preview" | "remove";

interface IProps {
  file: File;
  locale?: Intl.LocalesArgument;
  actions?: Action[];
  onRemove: (file: File) => void;
}

const downloadFile = (file: File) => {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = file.name;
  anchor.click();

  URL.revokeObjectURL(url);
};

const BUTTONS: { action: Action; icon: Icons; color: Color; label: keyof IUploadLocale }[] = [
  { action: "download", icon: "Download", color: "gray", label: "Upload.Action.Download" },
  { action: "preview", icon: "Eye", color: "gray", label: "Upload.Action.Preview" },
  { action: "remove", icon: "Trash", color: "red", label: "Upload.Action.Remove" },
];

const Buttons = defineComponent(
  (props: IProps) => {
    // hooks
    const { t } = useTranslation<IUploadLocale>(() => String(props.locale ?? "tr"), { tr: UploadTR, en: UploadEN });

    // methods
    const handleClick = (event: MouseEvent, action: Action) => {
      // Dropzone içindeki düğme dosya seçiciyi açmaz
      event.stopPropagation();

      if (action === "download") downloadFile(props.file);
      else if (action === "preview") openFilePreview(props.file);
      else props.onRemove(props.file);
    };

    return () => (
      <div class="buttons">
        {BUTTONS.filter(({ action }) => props.actions?.includes(action) ?? true).map(
          ({ action, icon, color, label }) => (
            <Button
              key={action}
              type="button"
              variant="borderless"
              color={color}
              size="sm"
              shape="square"
              aria-label={t(label, props.file.name)}
              icon={{ element: <Icon icon={icon} size={16} /> }}
              onClick={(event: MouseEvent) => handleClick(event, action)}
            />
          ),
        )}
      </div>
    );
  },
  { name: "Upload.Buttons", props: { file: null, locale: null, actions: null, onRemove: null } },
);

export default Buttons;
