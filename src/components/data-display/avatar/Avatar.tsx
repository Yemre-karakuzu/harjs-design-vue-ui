import { defineComponent, ref, watch } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/avatar/styles.css";
import { Icon } from "../../icons";
import Utils from "../../../libs/infrastructure/shared/Utils";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IAvatarLocale from "../../../libs/core/application/locales/avatar/IAvatarLocale";
import AvatarTR from "../../../libs/core/application/locales/avatar/tr";
import AvatarEN from "../../../libs/core/application/locales/avatar/en";
import { getInitials } from "./helpers";

// Caner: kullanıcı ikonu Sm 12 / Md 16 / Lg 20px.
const ICON_SIZE = { sm: 12, md: 16, lg: 20 } as const;

const Avatar = defineComponent(
  (props: IProps) => {
    // states
    const failed = ref(false);

    // hooks
    const { t, currentLanguage } = useTranslation<IAvatarLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: AvatarTR,
      en: AvatarEN,
    });

    // effects
    // Yeni görsel adresi gelince önceki yükleme hatasını sıfırla
    watch(
      () => props.src,
      () => {
        failed.value = false;
      },
    );

    return () => {
      // variables
      const size = props.size ?? "md";
      const text = props.initials ?? getInitials(props.name, currentLanguage.value);
      const content = props.src && !failed.value ? "photo" : text ? "initials" : "icon";
      const statusLabel = props.status ? t(`Avatar.Status.${props.status}`) : undefined;
      const label = [props.name ?? text, statusLabel].filter(Boolean).join(", ");

      const _avatarClassName: string[] = [
        "har-avatar",
        ...Utils.GetClassName(undefined, undefined, content === "photo" ? "gray" : props.color, undefined, size),
        `content-${content}`,
      ];

      return (
        <span class={_avatarClassName} role="img" aria-label={label || undefined}>
          {content === "photo" ? (
            <img
              src={props.src}
              alt=""
              onError={() => {
                failed.value = true;
              }}
            />
          ) : null}
          {content === "initials" ? (
            <span class="initials" aria-hidden="true">
              {text}
            </span>
          ) : null}
          {content === "icon" ? <Icon icon="User" size={ICON_SIZE[size]} /> : null}
          {props.status ? <span class={["status", props.status]} aria-hidden="true" /> : null}
        </span>
      );
    };
  },
  {
    name: "Avatar",
    props: {
      src: null,
      name: null,
      initials: null,
      size: { default: "md" },
      color: { default: "gray" },
      status: null,
      config: null,
    },
  },
);

export default Avatar;
