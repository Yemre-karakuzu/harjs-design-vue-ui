import { defineComponent } from "vue";
import type IProps from "./IProps";
import type { ChipImage } from "./IProps";
import "../../../assets/css/components/data-display/chip/styles.css";
import Utils from "../../../libs/infrastructure/shared/Utils";
import { Icon } from "../../icons";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IChipLocale from "../../../libs/core/application/locales/chip/IChipLocale";
import ChipTR from "../../../libs/core/application/locales/chip/tr";
import ChipEN from "../../../libs/core/application/locales/chip/en";

// Tekil görseli diziye çevir; yoksa boş dizi dön.
const toImageList = (image?: ChipImage | ChipImage[]) => (image ? (Array.isArray(image) ? image : [image]) : []);

const renderImage = (image: ChipImage) => (
  <span class="image">
    <img src={image.src} alt={image.alt ?? ""} style={{ objectFit: image.fit ?? "cover" }} loading="lazy" />
  </span>
);

const Chip = defineComponent(
  (props: IProps) => {
    // hooks
    const { t } = useTranslation<IChipLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: ChipTR,
      en: ChipEN,
    });

    // methods
    const handleDelete = (event: MouseEvent) => {
      // Silme, chip'in kendi tıklamasını tetiklemesin.
      event.stopPropagation();
      props.onDelete?.(event);
    };

    return () => {
      // variables
      const { icon, text } = props;
      const images = toImageList(props.image);
      const startImage = images.find((item) => (item.position ?? "start") === "start");
      const endImage = images.find((item) => item.position === "end");
      const iconPosition = icon?.position ?? "start";

      // refs
      const _chipClassName: string[] = [
        "har-chip",
        ...Utils.GetClassName(props.variant, undefined, props.color, props.border, props.size),
      ];
      if (props.fontWeight) _chipClassName.push(`font-weight-${props.fontWeight}`);
      if (props.onDelete) _chipClassName.push("deletable");
      if (startImage) _chipClassName.push("has-image-start");
      if (endImage) _chipClassName.push("has-image-end");

      return (
        <div
          class={_chipClassName}
          style={props.customColor ? { backgroundColor: props.customColor, color: "var(--black)" } : undefined}
        >
          {startImage ? renderImage(startImage) : null}
          {icon?.element && iconPosition === "start" ? <span class="icon">{icon.element}</span> : null}
          <span class="label">{props.upperCase ? text.toLocaleUpperCase() : text}</span>
          {icon?.element && iconPosition === "end" ? <span class="icon">{icon.element}</span> : null}
          {endImage ? renderImage(endImage) : null}

          {props.onDelete ? (
            <button
              type="button"
              class="har-chip-delete"
              aria-label={props.config?.delete?.label ?? t("Chip.Delete")}
              tabindex={props.config?.delete?.tabIndex}
              onClick={handleDelete}
            >
              <Icon icon="X" size={12} />
            </button>
          ) : null}
        </div>
      );
    };
  },
  {
    name: "Chip",
    props: {
      variant: { default: "outlined" },
      color: { default: "primary" },
      customColor: null,
      text: { required: true },
      border: { default: () => ({ radius: "full" as const }) },
      size: { default: "md" },
      icon: null,
      image: null,
      upperCase: Boolean,
      fontWeight: null,
      onDelete: null,
      config: null,
    },
  },
);

export default Chip;
