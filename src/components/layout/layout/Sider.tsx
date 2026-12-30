import { computed, defineComponent, onBeforeUnmount, onMounted, watch } from "vue";
import type { SlotsType } from "vue";
import type { ILayoutSiderProps, ILayoutSiderSlots } from "./IProps";
import Paragraph from "../../data-display/typography/paragraph/Paragraph";
import { Icon } from "../../icons";
import { createLayoutSider, useLayoutPart, useLayoutSider, useLayoutTranslation } from "./context";
import { cssVars, readSiderPinned, toCssSize } from "./helpers";
import { DispatchEvent, SessionStorage } from "../../../libs/infrastructure/shared/Enums";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";

const Sider = defineComponent(
  (props: ILayoutSiderProps, { emit, slots }) => {
    // hooks
    // Layout dışında kullanılan Sider kendi durumunu tutar
    const sider = useLayoutSider() ?? createLayoutSider(undefined);
    const part = useLayoutPart("sider");
    const t = useLayoutTranslation();

    // variables
    const isControlled = computed(() => props.collapsed !== undefined);
    const pinned = computed(() => (props.collapsed === undefined ? sider.pinned : !props.collapsed));

    // Başlangıç durumu burada verilir ki sunucudaki ilk görünüm de doğru olsun
    sider.count += 1;
    sider.pinned = !(props.collapsed ?? props.defaultCollapsed);

    // methods
    const handleToggle = () => {
      const next = !pinned.value;
      // Controlled iken durumu üst bileşen değiştirir; kabul etmezse Sider olduğu gibi kalır
      if (!isControlled.value) sider.setPinned(next);
      emit("update:collapsed", !next);
    };

    const handleMouseEnter = () => {
      // Dokunmatik cihazda hover ile açılmasına izin verme...
      if (pinned.value || sider.overlayOpen) return;
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      sider.setPeeking(true);
    };

    const handleMouseLeave = () => {
      if (!pinned.value) sider.setPeeking(false);
    };

    const handleLogoClick = () => {
      props.logo?.onClick?.();
      // Logo tıklanınca menü seçimini sıfırla...
      window.sessionStorage.setItem(SessionStorage.SelectedMenuItem, "null");
      window.dispatchEvent(new Event(DispatchEvent.SelectedMenuItem));
    };

    // effects
    // Saklanan durum sunucuda bilinemez; ilk render'dan sonra okunur
    onMounted(() => {
      if (isControlled.value) {
        sider.setPinned(pinned.value);
        return;
      }
      sider.pinned = readSiderPinned(sider.name) ?? sider.pinned;
    });

    onBeforeUnmount(() => {
      sider.count -= 1;
    });

    watch(
      () => props.collapsed,
      (collapsed) => {
        if (collapsed !== undefined) sider.setPinned(!collapsed);
      },
    );

    watch(
      () => props.defaultCollapsed,
      (defaultCollapsed) => {
        if (!isControlled.value) sider.setPinned(!defaultCollapsed);
      },
    );

    return () => {
      // variables
      const { logo, position, mode, reverseArrow, collapsible } = props;
      const { expanded, overlayOpen, siderId } = sider;
      const footerNodes = SLOTS.Resolve(slots.footer, props.footer);
      const footerText = typeof footerNodes === "string" ? footerNodes : SLOTS.GetText(slots.footer?.());
      const customTrigger = SLOTS.Resolve(slots.trigger, props.trigger);
      const logoFull = SLOTS.Resolve(slots.logo, logo?.default);
      const logoMini = SLOTS.Resolve(slots["logo-mini"], logo?.mini) ?? logoFull;
      const arrowRight = (position === "right") !== reverseArrow;

      // methods
      const renderToggle = () => {
        if (!collapsible || customTrigger === null) return null;

        return (
          <button
            type="button"
            class={["har-sider-toggle", { "is-custom": customTrigger !== undefined }]}
            aria-pressed={pinned.value}
            aria-expanded={expanded}
            aria-controls={siderId}
            aria-label={t(pinned.value ? "Layout.Navigation.Unpin" : "Layout.Navigation.Pin")}
            onClick={handleToggle}
          >
            {customTrigger ?? (
              <Icon
                size={20}
                fill="currentColor"
                icon={pinned.value === arrowRight ? "ChevronBarRight" : "ChevronBarLeft"}
              />
            )}
          </button>
        );
      };

      const renderLogo = () => {
        if (!logoFull) return null;

        const stack = (
          <span class="logo-stack">
            <span class={["logo-face is-full", { "is-active": expanded }]}>{logoFull}</span>
            <span class={["logo-face is-mini", { "is-active": !expanded }]}>{logoMini}</span>
          </span>
        );

        return logo?.onClick ? (
          <button type="button" class="har-sider-logo" onClick={handleLogoClick}>
            {stack}
          </button>
        ) : (
          <div class="har-sider-logo">{stack}</div>
        );
      };

      return (
        <aside
          id={siderId}
          class={[
            "har-sider",
            position,
            expanded ? "is-expanded" : "collapsed",
            {
              "is-overlay-open": overlayOpen,
              "is-mode-overlay": mode === "overlay",
              "has-logo": Boolean(logoFull),
            },
            part.getClass(),
          ]}
          style={[
            cssVars({
              "--har-layout-sider-width": toCssSize(props.width),
              "--har-layout-sider-collapsed-width": toCssSize(props.collapsedWidth),
            }),
            part.getStyle(),
          ]}
          aria-label={t("Layout.Navigation")}
          aria-hidden={sider.isMobile && !overlayOpen ? true : undefined}
          onMouseenter={handleMouseEnter}
          onMouseleave={handleMouseLeave}
        >
          {renderToggle()}

          <button
            type="button"
            class="har-sider-close"
            aria-label={t("Layout.Navigation.Close")}
            onClick={sider.closeOverlay}
          >
            <Icon icon="X" size={16} fill="currentColor" />
          </button>

          {renderLogo()}

          <div class="har-sider-body">{slots.default?.()}</div>

          {footerNodes != null ? (
            <footer class="har-sider-footer">
              {footerText !== undefined ? <Paragraph size="sm">{() => footerText}</Paragraph> : footerNodes}
            </footer>
          ) : null}
        </aside>
      );
    };
  },
  {
    name: "Layout.Sider",
    props: {
      logo: null,
      footer: null,
      defaultCollapsed: Boolean,
      collapsed: { type: Boolean, default: undefined },
      collapsible: { type: Boolean, default: true },
      trigger: null,
      mode: { default: "push" },
      width: null,
      collapsedWidth: null,
      position: { default: "left" },
      reverseArrow: Boolean,
    },
    emits: {
      "update:collapsed": (_collapsed: boolean) => true,
    },
    slots: Object as SlotsType<ILayoutSiderSlots>,
  },
);

export default Sider;
