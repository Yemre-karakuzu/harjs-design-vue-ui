import { Teleport, defineComponent, ref, useId, watch } from "vue";
import type { SlotsType, StyleValue } from "vue";
import type IProps from "./IProps";
import type { IModalSlots } from "./IProps";
import "../../../assets/css/components/feedback/modal/styles.css";
import Typography from "../../data-display/typography";
import Button from "../../form/button";
import Popover from "../popover";
import { Icon } from "../../icons";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import Utils from "../../../libs/infrastructure/shared/Utils";
import usePresence from "../../../libs/core/application/hooks/usePresence";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IModalLocale from "../../../libs/core/application/locales/modal/IModalLocale";
import ModalTR from "../../../libs/core/application/locales/modal/tr";
import ModalEN from "../../../libs/core/application/locales/modal/en";

const { Title, Paragraph } = Typography;

const BASE_Z = 1050;
const EXIT_MS = 260;

/** Modalın üstünde açılan katmanlar; açıkken Escape ve Tab onlara aittir. */
const INNER_OVERLAYS = ".har-popover, .har-select-options, .har-date-calendar";

const modalStack: symbol[] = [];

const getInnerOverlay = () => document.querySelector<HTMLElement>(INNER_OVERLAYS);

const Modal = defineComponent(
  (props: IProps, { attrs, emit, slots }) => {
    // refs
    const _instanceId = Symbol("har-modal");
    const _modal = ref<HTMLDivElement | null>(null);

    // states
    const depth = ref(0);

    // hooks
    const uid = useId();
    const { t } = useTranslation<IModalLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: ModalTR,
      en: ModalEN,
    });
    const { mounted, active, entered, visible, finishExit } = usePresence(() => props.open, {
      exitMs: EXIT_MS,
      onEntered: () => (OVERLAY.GetFocusable(_modal.value)[0] ?? _modal.value)?.focus({ preventScroll: true }),
    });

    // variables
    const titleId = `${uid}-title`;
    const descriptionId = `${uid}-description`;

    // methods
    const close = () => {
      emit("close");
      emit("update:open", false);
    };

    const handleBackdrop = () => {
      if (props.disableCloseOnBackdrop || getInnerOverlay()) return;
      close();
    };

    const handleKeys = (event: KeyboardEvent) => {
      // Üst üste açık modallarda klavye yalnızca en üsttekine aittir
      if (modalStack[modalStack.length - 1] !== _instanceId) return;

      const overlay = getInnerOverlay();

      if (event.key === "Tab") {
        if (overlay && OVERLAY.GetFocusable(overlay).length === 0) return;
        OVERLAY.TrapTab(event, overlay ?? _modal.value);
        return;
      }

      if (event.key !== "Escape" || props.disableCloseOnEsc || overlay) return;
      event.stopPropagation();
      close();
    };

    const handleTransitionEnd = (event: TransitionEvent) => {
      if (event.target === event.currentTarget && !props.open) finishExit();
    };

    // effects
    // Açıkken kaydırmayı kilitle ve klavyeyi dinle; kapanınca odağı geri ver
    watch(active, (isActive, _previous, onCleanup) => {
      if (!isActive) return;

      const previousFocus = document.activeElement as HTMLElement | null;
      const unlockScroll = OVERLAY.LockScroll();
      modalStack.push(_instanceId);
      depth.value = modalStack.length - 1;
      document.addEventListener("keydown", handleKeys);

      onCleanup(() => {
        document.removeEventListener("keydown", handleKeys);
        modalStack.splice(modalStack.lastIndexOf(_instanceId), 1);
        unlockScroll();
        previousFocus?.focus({ preventScroll: true });
      });
    });

    return () => {
      // Çıkış animasyonu bitene kadar ya da keepMounted açıkken DOM'da tut
      if (!mounted.value || (!visible.value && !props.config?.keepMounted)) return null;

      // variables
      const { open, title, description, size = "lg", border, closePopover, config } = props;
      const { class: className, style, role, ...attributes } = attrs;
      const footer = SLOTS.Resolve(slots.footer, props.footer);
      const hasHeading = Boolean(title || description);

      // refs
      const _wrapperClassName = [
        "har-modal-wrapper",
        visible.value ? "opened" : "closed",
        entered.value ? "is-entered" : undefined,
      ];
      const _modalClassName = [
        "har-modal",
        `size-${size}`,
        ...Utils.GetClassName(undefined, undefined, undefined, border),
        className,
      ];

      const closeControl = (
        <Button
          class="close"
          variant="borderless"
          color="gray"
          size="sm"
          shape="square"
          aria-label={t("Modal.Close")}
          icon={{ element: <Icon icon="X" size={20} /> }}
          onClick={closePopover ? undefined : close}
        />
      );

      return (
        <Teleport to="body">
          <div class={_wrapperClassName} aria-hidden={!open} style={{ zIndex: BASE_Z + depth.value * 10 }}>
            <div class="har-modal-bg" onMousedown={handleBackdrop} />

            <div
              {...attributes}
              ref={_modal}
              class={_modalClassName}
              style={style as StyleValue}
              role={(role as string | undefined) ?? "dialog"}
              aria-modal={open || undefined}
              aria-labelledby={title ? titleId : description ? descriptionId : undefined}
              aria-describedby={title && description ? descriptionId : undefined}
              tabindex={-1}
              onTransitionend={handleTransitionEnd}
            >
              <div class={["header", { bare: !hasHeading }]}>
                {hasHeading ? (
                  <div class="heading">
                    {title ? (
                      <Title id={titleId} size="md">
                        {() => title}
                      </Title>
                    ) : null}
                    {description ? (
                      <Paragraph id={descriptionId} size="sm">
                        {() => description}
                      </Paragraph>
                    ) : null}
                  </div>
                ) : null}
                {closePopover ? (
                  <div>
                    <Popover {...closePopover}>{() => closeControl}</Popover>
                  </div>
                ) : (
                  closeControl
                )}
              </div>

              <div class={["content", { free: config?.freeContent }]}>{slots.default?.()}</div>

              {footer ? <div class="footer">{footer}</div> : null}
            </div>
          </div>
        </Teleport>
      );
    };
  },
  {
    name: "Modal",
    // Teleport tek kök sayılmaz; nitelikler, class ve style panele elle bağlanır
    inheritAttrs: false,
    props: {
      open: { type: Boolean, required: true },
      closePopover: null,
      title: null,
      description: null,
      footer: null,
      size: { default: "lg" },
      border: null,
      disableCloseOnBackdrop: Boolean,
      disableCloseOnEsc: Boolean,
      config: null,
    },
    emits: {
      "update:open": (_open: boolean) => true,
      close: () => true,
    },
    slots: Object as SlotsType<IModalSlots>,
  },
);

export default Modal;
