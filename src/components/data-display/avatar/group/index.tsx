import { cloneVNode, defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import "../../../../assets/css/components/data-display/avatar/styles.css";
import SLOTS from "../../../../libs/infrastructure/shared/SLOTS";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";
import useTranslation from "../../../../libs/core/application/hooks/useTranslation";
import type IAvatarLocale from "../../../../libs/core/application/locales/avatar/IAvatarLocale";
import AvatarTR from "../../../../libs/core/application/locales/avatar/tr";
import AvatarEN from "../../../../libs/core/application/locales/avatar/en";
import Avatar from "../Avatar";
import { formatCount, splitAvatars } from "../helpers";

const AvatarGroup = defineComponent(
  (props: IProps, { slots }) => {
    // hooks
    const { t } = useTranslation<IAvatarLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: AvatarTR,
      en: AvatarEN,
    });

    return () => {
      // variables
      const avatars = SLOTS.GetElements(slots.default?.());
      const { visible, overflow } = splitAvatars(avatars.length, props.max);

      return (
        <div class={["har-avatar-group", `size-${props.size}`]} role="group">
          {avatars.slice(0, visible).map((avatar) =>
            // Avatarın kendi size ve config değeri grubunkinden önceliklidir
            cloneVNode(avatar, {
              size: avatar.props?.size ?? props.size,
              config: avatar.props?.config ?? props.config,
            }),
          )}
          {overflow > 0 ? (
            <Avatar
              size={props.size}
              color="gray"
              initials={`+${overflow}`}
              name={formatCount(t("Avatar.More"), overflow)}
              config={props.config}
            />
          ) : null}
        </div>
      );
    };
  },
  {
    name: "AvatarGroup",
    props: {
      size: { default: "md" },
      max: null,
      config: null,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default AvatarGroup;
