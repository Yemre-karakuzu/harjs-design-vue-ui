import { Teleport, computed, defineComponent, inject, ref, useId, watch } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/popup-confirm/styles.css";
import Button from "../../form/button";
import { NotificationContext } from "../../../libs/core/application/contexts/Notification";
import type { PopupButtonProps } from "../../../libs/core/application/contexts/Notification";
import Typography from "../../data-display/typography";
import { getPopupConfirmConfig } from "./helpers";
import { normalizeStatus } from "../notification/helpers";
import { Icon } from "../../icons";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import usePresence from "../../../libs/core/application/hooks/usePresence";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IPopupConfirmLocale from "../../../libs/core/application/locales/popup-confirm/IPopupConfirmLocale";
import PopupConfirmTR from "../../../libs/core/application/locales/popup-confirm/tr";
import PopupConfirmEN from "../../../libs/core/application/locales/popup-confirm/en";

const { Title, Paragraph } = Typography;

const EXIT_MS = 260;

// children düğmenin prop'u değildir; slot olarak verilmek üzere ayrılır.
const splitChildren = ({ children, ...attributes }: PopupButtonProps = {}) => ({ children, attributes });

const PopupConfirm = defineComponent(
  (props: IProps) => {
    // refs
    const _dialog = ref<HTMLDivElement | null>(null);

    // hooks
    const uid = useId();
    const context = inject(NotificationContext, null);
    const { t } = useTranslation<IPopupConfirmLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: PopupConfirmTR,
      en: PopupConfirmEN,
    });
    const { mounted, active, entered, visible } = usePresence(() => props.isOpen, {
      exitMs: EXIT_MS,
      // Yıkıcı işlemde iptale, diğerlerinde onaya odaklan
      onEntered: () => {
        const nodes = OVERLAY.GetFocusable(_dialog.value);
        const target = visual.value.destructive && props.buttons?.cancel ? nodes[0] : nodes[nodes.length - 1];
        (target ?? _dialog.value)?.focus({ preventScroll: true });
      },
    });

    // variables
    const titleId = `${uid}-title`;
    const messageId = `${uid}-message`;
    const visual = computed(() =>
      getPopupConfirmConfig(typeof props.status === "number" ? normalizeStatus(props.status) : props.status),
    );

    // methods
    const finish = (confirm: boolean) => {
      props.onConfirm?.(confirm);
      context?.setIsPopupOpen(false);
    };

    const handleKeys = (event: KeyboardEvent) => {
      if (event.key === "Tab") {
        OVERLAY.TrapTab(event, _dialog.value);
        return;
      }

      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      finish(false);
    };

    // effects
    // Açıkken kaydırmayı kilitle ve klavyeyi dinle; kapanınca odağı geri ver
    watch(active, (isActive, _previous, onCleanup) => {
      if (!isActive) return;

      const previousFocus = document.activeElement as HTMLElement | null;
      const unlockScroll = OVERLAY.LockScroll();
      document.addEventListener("keydown", handleKeys, true);

      onCleanup(() => {
        document.removeEventListener("keydown", handleKeys, true);
        unlockScroll();
        previousFocus?.focus({ preventScroll: true });
      });
    });

    return () => {
      if (!mounted.value || !visible.value) return null;

      // variables
      const cancel = splitChildren(props.buttons?.cancel);
      const okay = splitChildren(props.buttons?.okay);
      const { kind, icon, color } = visual.value;

      return (
        <Teleport to="body">
          <div class={["har-notification-popup-wrapper", { open: entered.value }]}>
            <div class="har-notification-popup-bg" onMousedown={() => finish(false)} />

            <div
              ref={_dialog}
              class={["har-notification-popup", { open: entered.value }]}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby={titleId}
              aria-describedby={props.message ? messageId : undefined}
              tabindex={-1}
            >
              <div class={["icon", kind]} aria-hidden="true">
                <Icon icon={icon} size={20} />
              </div>

              <div class="content">
                <Title id={titleId} class={["title", kind]} size="md" align="left">
                  {() => props.title}
                </Title>
                {props.message ? (
                  <Paragraph id={messageId} class="message" size="sm" align="left">
                    {() => props.message}
                  </Paragraph>
                ) : null}
              </div>

              <div class="footer">
                {props.buttons?.cancel ? (
                  <Button
                    {...cancel.attributes}
                    variant={cancel.attributes.variant ?? "outlined"}
                    color={cancel.attributes.color ?? "gray"}
                    size={cancel.attributes.size ?? "md"}
                    onClick={(event: PointerEvent) => {
                      cancel.attributes.onClick?.(event);
                      finish(false);
                    }}
                  >
                    {() => cancel.children ?? t("PopupConfirm.Cancel")}
                  </Button>
                ) : null}
                <Button
                  {...okay.attributes}
                  color={okay.attributes.color ?? color}
                  size={okay.attributes.size ?? "md"}
                  onClick={(event: PointerEvent) => {
                    okay.attributes.onClick?.(event);
                    finish(true);
                  }}
                >
                  {() => okay.children ?? t("PopupConfirm.Okay")}
                </Button>
              </div>
            </div>
          </div>
        </Teleport>
      );
    };
  },
  {
    name: "PopupConfirm",
    props: {
      title: { required: true },
      message: null,
      status: { required: true },
      isOpen: { type: Boolean, required: true },
      buttons: null,
      onConfirm: null,
      config: null,
    },
  },
);

export default PopupConfirm;
