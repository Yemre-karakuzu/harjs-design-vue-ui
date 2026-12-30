import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type { ILayoutHeaderProps, ILayoutHeaderSlots } from "./IProps";
import { Icon } from "../../icons";
import { useLayoutPart, useLayoutSider, useLayoutTranslation } from "./context";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";

const Header = defineComponent(
  (props: ILayoutHeaderProps, { slots }) => {
    // hooks
    const sider = useLayoutSider();
    const part = useLayoutPart("header");
    const t = useLayoutTranslation();

    return () => {
      // variables
      const actions = SLOTS.Resolve(slots.actions, props.actions);

      return (
        <header class={["har-header", part.getClass()]} style={part.getStyle()}>
          {sider?.hasSider && props.menuButton ? (
            <button
              type="button"
              class="har-header-menu-toggle"
              aria-expanded={sider.overlayOpen}
              aria-controls={sider.siderId}
              aria-label={t(sider.overlayOpen ? "Layout.Navigation.Close" : "Layout.Navigation.Open")}
              onClick={sider.toggleOverlay}
            >
              <Icon icon="BulletList" size={20} fill="currentColor" />
            </button>
          ) : null}
          {slots.default?.()}
          {actions != null ? (
            <nav class="har-header-actions" aria-label={t("Layout.PageActions")}>
              {actions}
            </nav>
          ) : null}
        </header>
      );
    };
  },
  {
    name: "Layout.Header",
    props: { actions: null, menuButton: { type: Boolean, default: true } },
    slots: Object as SlotsType<ILayoutHeaderSlots>,
  },
);

export default Header;
