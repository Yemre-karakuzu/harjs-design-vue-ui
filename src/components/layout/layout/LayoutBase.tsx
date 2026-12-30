import { defineComponent, inject, provide } from "vue";
import type { CSSProperties, SlotsType } from "vue";
import type { ILayoutProps } from "./IProps";
import "../../../assets/css/components/layout/layout/styles.css";
import {
  LayoutLocaleContext,
  LayoutPartContext,
  LayoutSiderContext,
  createLayoutSider,
  useLayoutSider,
  useLayoutTranslation,
} from "./context";
import { cssVars, hasDescendantSider, hasDirectSider, pickTheme, toCssSize } from "./helpers";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

const buildThemeVars = ({
  siderWidth,
  collapsedWidth,
  headerHeight,
  stickyHeader,
  stickySider,
  theme,
}: ILayoutProps): CSSProperties => {
  const common = theme?.common;

  return cssVars({
    "--har-layout-bg": pickTheme(theme?.layout?.background, common?.background),
    "--har-layout-border": common?.borderColor,
    "--har-layout-text": common?.textColor,
    "--har-layout-font-size": common?.fontSize,
    "--har-layout-sider-bg": pickTheme(theme?.sider?.background, common?.background),
    "--har-layout-sider-border": pickTheme(theme?.sider?.borderColor, common?.borderColor),
    "--har-layout-sider-text": pickTheme(theme?.sider?.textColor, common?.textColor),
    "--har-layout-sider-width": toCssSize(siderWidth),
    "--har-layout-sider-collapsed-width": toCssSize(collapsedWidth),
    "--har-layout-sider-lock-bg": theme?.sider?.lockButton?.background,
    "--har-layout-sider-lock-color": theme?.sider?.lockButton?.color,
    "--har-layout-sider-lock-shadow": theme?.sider?.lockButton?.shadow,
    "--har-layout-sider-logo-divider": theme?.sider?.logoDivider,
    "--har-layout-header-bg": pickTheme(theme?.header?.background, common?.background),
    "--har-layout-header-text": pickTheme(theme?.header?.textColor, common?.textColor),
    "--har-layout-header-height": toCssSize(headerHeight),
    "--har-layout-content-bg": pickTheme(theme?.content?.background, common?.background),
    "--har-layout-section-bg": pickTheme(theme?.section?.background, common?.background),
    "--har-layout-footer-bg": pickTheme(theme?.footer?.background, common?.background),
    "--har-layout-footer-text": pickTheme(theme?.footer?.textColor, common?.textColor),
    "--har-layout-header-position": stickyHeader ? "sticky" : "relative",
    "--har-layout-sider-position": stickySider ? "sticky" : "relative",
    // Sticky Sider içerik kadar uzamaz; uzasaydı sayfa kayınca logosu ve menüsü ekranın dışında kalırdı
    "--har-layout-sider-align-self": stickySider ? "flex-start" : "stretch",
    "--har-layout-sider-top": stickySider ? "var(--har-layout-sider-sticky-inset, 0px)" : "auto",
    "--har-layout-sider-height": stickySider ? "calc(100dvh - var(--har-layout-sider-sticky-inset, 0px))" : "auto",
    "--har-layout-sider-max-height": stickySider ? "100%" : "none",
  });
};

const LayoutBase = defineComponent(
  (props: ILayoutProps, { slots }) => {
    // hooks
    const parentSider = useLayoutSider();
    const getParentLocale = inject(LayoutLocaleContext, () => undefined, false);
    const getLocale = () => props.config?.locale ?? getParentLocale();
    const t = useLayoutTranslation(getLocale);
    const getParentParts = inject(LayoutPartContext, () => [], false);
    // İç içe Layout'larda Sider'ın durumunu yalnızca en dıştaki kurar
    const sider = parentSider ?? createLayoutSider(() => props.name);

    provide(LayoutSiderContext, sider);
    provide(LayoutLocaleContext, getLocale);
    provide(LayoutPartContext, (key) => {
      const own = props.slots?.[key];
      return own ? [own, ...getParentParts(key)] : getParentParts(key);
    });

    return () => {
      // variables
      const children = slots.default?.();
      const direct = props.hasSider ?? hasDirectSider(children);
      if (!parentSider) sider.declared = direct || hasDescendantSider(children);

      return (
        <div class={["har-layout", { "has-sider": direct }]} style={buildThemeVars(props)}>
          {children}
          {!parentSider && sider.overlayOpen ? (
            <button
              type="button"
              class="har-sider-backdrop"
              aria-label={t("Layout.Navigation.Close")}
              onClick={sider.closeOverlay}
            />
          ) : null}
        </div>
      );
    };
  },
  {
    name: "Layout",
    props: {
      name: null,
      hasSider: { type: Boolean, default: undefined },
      siderWidth: null,
      collapsedWidth: null,
      headerHeight: null,
      stickyHeader: { type: Boolean, default: true },
      stickySider: { type: Boolean, default: true },
      theme: null,
      slots: null,
      config: null,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default LayoutBase;
