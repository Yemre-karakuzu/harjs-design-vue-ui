import { Teleport, computed, defineComponent, onMounted, ref, useId, watch } from "vue";
import type { SlotsType, StyleValue, VNodeChild } from "vue";
import type IProps from "./IProps";
import type { IDrawerSlots } from "./IProps";
import "../../../assets/css/components/feedback/drawer/styles.css";
import Typography from "../../data-display/typography";
import Button from "../../form/button";
import Tabs from "../../data-display/tabs";
import { clampIndex, readStoredIndex, writeStoredIndex } from "../../data-display/tabs/helpers";
import { Icon } from "../../icons";
import type { TabProps, ValidationProps } from "../../../libs/infrastructure/types";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import Utils from "../../../libs/infrastructure/shared/Utils";
import usePresence from "../../../libs/core/application/hooks/usePresence";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import useValidation from "../../../libs/core/application/hooks/useValidation";
import type IDrawerLocale from "../../../libs/core/application/locales/drawer/IDrawerLocale";
import DrawerTR from "../../../libs/core/application/locales/drawer/tr";
import DrawerEN from "../../../libs/core/application/locales/drawer/en";

const { Title } = Typography;

const EXIT_MS = 260;

/** Çekmecenin üstünde açılan katmanlar; açıkken Escape ve Tab onlara aittir. */
const INNER_OVERLAYS = ".har-select-options, .har-date-calendar, .har-popover";

const getInnerOverlay = () => document.querySelector<HTMLElement>(INNER_OVERLAYS);

const Drawer = defineComponent(
  (props: IProps, { attrs, emit, slots }) => {
    // refs
    const _drawer = ref<HTMLDivElement | null>(null);

    // states
    const uncontrolled = ref(props.config?.tabs?.defaultValue ?? 0);

    // variables
    const isTabControlled = computed(() => props.modelValue !== undefined);
    const tabCount = computed(() => props.tabs?.length ?? 0);
    const currentTab = computed(() => clampIndex(props.modelValue ?? uncontrolled.value, tabCount.value));

    // hooks
    const uid = useId();
    const { t } = useTranslation<IDrawerLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: DrawerTR,
      en: DrawerEN,
    });
    const { errors, onSubmit, setSubmit } = useValidation<object>(
      () => props.validation?.data ?? {},
      () => (props.validation?.rules ?? []) as unknown as ValidationProps<object>[],
      () => currentTab.value + 1,
    );
    const { mounted, active, entered } = usePresence(() => props.open, {
      exitMs: EXIT_MS,
      onEntered: () => (OVERLAY.GetFocusable(_drawer.value)[0] ?? _drawer.value)?.focus({ preventScroll: true }),
    });

    // variables -> Ids
    const titleId = `${uid}-title`;

    // methods
    const selectTab = (index: number) => {
      if (!isTabControlled.value) uncontrolled.value = index;
      if (props.name) writeStoredIndex(props.name, index);
      emit("update:modelValue", index);
    };

    const close = () => {
      const finish = () => {
        emit("close", currentTab.value);
        emit("update:open", false);
        setSubmit(false);
      };

      if (!props.validation) {
        finish();
        return;
      }

      onSubmit((result) => {
        if (result) finish();
      });
    };

    const handleBackdrop = () => {
      if (!props.disableCloseOnBackdrop) close();
    };

    const handleKeys = (event: KeyboardEvent) => {
      const overlay = getInnerOverlay();

      if (event.key === "Tab") {
        if (overlay && OVERLAY.GetFocusable(overlay).length === 0) return;
        OVERLAY.TrapTab(event, overlay ?? _drawer.value);
        return;
      }

      if (event.key !== "Escape" || props.disableCloseOnEsc) return;
      if (overlay || document.querySelector(".har-modal-wrapper.opened")) return;
      event.stopPropagation();
      close();
    };

    // effects
    // Saklanan sekme sunucuda bilinemez; ilk render'dan sonra okunur
    onMounted(() => {
      if (isTabControlled.value || !props.name) return;
      const stored = readStoredIndex(props.name, tabCount.value);
      if (stored !== null) uncontrolled.value = stored;
    });

    // Controlled'dan uncontrolled'a geçilirse son seçilen sekme korunur
    watch(
      () => props.modelValue,
      (value) => {
        if (value !== undefined) uncontrolled.value = value;
      },
    );

    // Taraf değişince çekmece yeni kenardan yeniden girer
    watch(
      () => props.placement,
      (_placement, _previous, onCleanup) => {
        if (!active.value) return;

        entered.value = false;
        onCleanup(
          OVERLAY.AfterPaint(() => {
            if (active.value) entered.value = true;
          }),
        );
      },
    );

    // Açıkken kaydırmayı kilitle ve klavyeyi dinle; kapanınca odağı geri ver
    watch(active, (isActive, _previous, onCleanup) => {
      if (!isActive) return;

      const previousFocus = document.activeElement as HTMLElement | null;
      const unlockScroll = OVERLAY.LockScroll();
      document.addEventListener("keydown", handleKeys);

      onCleanup(() => {
        document.removeEventListener("keydown", handleKeys);
        unlockScroll();
        previousFocus?.focus({ preventScroll: true });
      });
    });

    return () => {
      if (!mounted.value) return null;

      // variables
      const { open, title, name, tabs = [], size = "2xl", placement = "right", border, validation, config } = props;
      const { class: className, style, role, ...attributes } = attrs;

      // refs
      const _drawerClassName = [
        "har-drawer",
        `size-${size}`,
        placement === "left" ? "is-left" : "is-right",
        ...Utils.GetClassName(undefined, undefined, undefined, border),
        className,
      ];

      // methods
      const renderPanel = (tab: TabProps | undefined, index: number): VNodeChild => {
        if (tab?.content === undefined) return slots.default?.({ tab, index, errors: errors.value });
        return validation ? SLOTS.InjectProps(tab.content, { errors: errors.value }) : tab.content;
      };

      const renderContent = () => {
        if (!open || (tabs.length === 0 && !slots.default)) return null;

        return (
          <div class={["content", { free: config?.freeContent }]}>
            {tabs.length > 1 ? (
              <Tabs
                orientation="vertical"
                {...config?.tabs}
                name={name ?? uid}
                tabs={tabs.map((tab, index) =>
                  // Yalnızca açık sekmenin içeriği hazırlanır
                  index === currentTab.value ? { ...tab, content: renderPanel(tab, index) } : tab,
                )}
                modelValue={currentTab.value}
                onUpdate:modelValue={selectTab}
                onClose={(index: number) => emit("close", index)}
              />
            ) : (
              renderPanel(tabs[0], 0)
            )}
          </div>
        );
      };

      return (
        <Teleport to="body">
          <div
            class={["har-drawer-wrapper", open ? "opened" : "closed", { "is-entered": open && entered.value }]}
            aria-hidden={!open}
          >
            <div class="har-drawer-bg" onClick={handleBackdrop} />

            <div
              {...attributes}
              ref={_drawer}
              class={_drawerClassName}
              style={style as StyleValue}
              role={(role as string | undefined) ?? "dialog"}
              aria-modal={open || undefined}
              aria-labelledby={title ? titleId : undefined}
              tabindex={-1}
            >
              <div class={["header", { bare: !title }]}>
                {title ? (
                  <Title id={titleId} size="md">
                    {() => title}
                  </Title>
                ) : null}
                <Button
                  class="close"
                  variant="borderless"
                  color="gray"
                  size="sm"
                  shape="square"
                  aria-label={t("Drawer.Close")}
                  icon={{ element: <Icon icon="X" size={20} /> }}
                  onClick={close}
                />
              </div>

              {renderContent()}
            </div>
          </div>
        </Teleport>
      );
    };
  },
  {
    name: "Drawer",
    // Teleport tek kök sayılmaz; nitelikler, class ve style panele elle bağlanır
    inheritAttrs: false,
    props: {
      title: null,
      name: null,
      size: { default: "2xl" },
      placement: { default: "right" },
      tabs: null,
      modelValue: null,
      border: null,
      open: { type: Boolean, required: true },
      validation: null,
      disableCloseOnBackdrop: Boolean,
      disableCloseOnEsc: Boolean,
      config: null,
    },
    emits: {
      "update:modelValue": (_currentTab: number) => true,
      "update:open": (_open: boolean) => true,
      close: (_closeTab: number) => true,
    },
    slots: Object as SlotsType<IDrawerSlots>,
  },
);

export default Drawer;
