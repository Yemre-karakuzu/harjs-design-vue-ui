import { Teleport, computed, defineComponent, inject, onMounted, ref, useId, watch } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/popup-confirm/styles.css";
import Button from "../../form/button";
import { NotificationContext } from "../../../libs/core/application/contexts/Notification";
import type { PopupButtonProps } from "../../../libs/core/application/contexts/Notification";
import Typography from "../../data-display/typography";
import { getPopupConfirmConfig } from "./helpers";
import { normalizeStatus } from "../notification/helpers";
import { Icon } from "../../icons";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IPopupConfirmLocale from "../../../libs/core/application/locales/popup-confirm/IPopupConfirmLocale";
import PopupConfirmTR from "../../../libs/core/application/locales/popup-confirm/tr";
import PopupConfirmEN from "../../../libs/core/application/locales/popup-confirm/en";

const { Title, Paragraph } = Typography;

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const EXIT_MS = 260;

let lockCount = 0;

const lockScroll = () => {
  if (lockCount === 0) {
    const gutter = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (gutter > 0) document.body.style.paddingRight = `${gutter}px`;
  }
  lockCount += 1;
};

const unlockScroll = () => {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) {
    document.body.style.removeProperty("overflow");
    document.body.style.removeProperty("padding-right");
  }
};

const visibleFocusable = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((node) => node.getClientRects().length > 0);

// children düğmenin prop'u değildir; slot olarak verilmek üzere ayrılır.
const splitChildren = ({ children, ...attributes }: PopupButtonProps = {}) => ({ children, attributes });

const PopupConfirm = defineComponent(
  (props: IProps) => {
    // refs
    const _dialog = ref<HTMLDivElement | null>(null);

    // states
    const mounted = ref(false);
    const entered = ref(false);
    const exited = ref(!props.isOpen);

    // hooks
    const uid = useId();
    const context = inject(NotificationContext, null);
    const { t } = useTranslation<IPopupConfirmLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: PopupConfirmTR,
      en: PopupConfirmEN,
    });

    // variables
    const titleId = `${uid}-title`;
    const messageId = `${uid}-message`;
    const isActive = computed(() => mounted.value && props.isOpen);
    const visual = computed(() =>
      getPopupConfirmConfig(typeof props.status === "number" ? normalizeStatus(props.status) : props.status),
    );

    // methods
    const finish = (confirm: boolean) => {
      props.onConfirm?.(confirm);
      context?.setIsPopupOpen(false);
    };

    const handleKeys = (event: KeyboardEvent) => {
      const root = _dialog.value;
      if (!root) return;

      if (event.key === "Tab") {
        const nodes = visibleFocusable(root);
        if (nodes.length === 0) {
          event.preventDefault();
          return;
        }
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
        return;
      }

      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      finish(false);
    };

    // effects
    onMounted(() => {
      mounted.value = true;
    });

    // Kapanırken çıkış animasyonu bitene kadar DOM'da tut
    watch(
      () => props.isOpen,
      (isOpen, _previous, onCleanup) => {
        if (isOpen) {
          exited.value = false;
          return;
        }

        entered.value = false;

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          exited.value = true;
          return;
        }

        const timeout = window.setTimeout(() => {
          exited.value = true;
        }, EXIT_MS);
        onCleanup(() => window.clearTimeout(timeout));
      },
    );

    // Açıkken kaydırmayı kilitle, klavyeyi dinle ve iki frame sonra giriş animasyonunu başlat; kapanınca odağı geri ver
    watch(isActive, (active, _previous, onCleanup) => {
      if (!active) return;

      const previousFocus = document.activeElement as HTMLElement | null;
      lockScroll();
      document.addEventListener("keydown", handleKeys, true);

      let inner = 0;
      const outer = window.requestAnimationFrame(() => {
        inner = window.requestAnimationFrame(() => {
          entered.value = true;
        });
      });

      onCleanup(() => {
        window.cancelAnimationFrame(outer);
        window.cancelAnimationFrame(inner);
        document.removeEventListener("keydown", handleKeys, true);
        unlockScroll();
        previousFocus?.focus({ preventScroll: true });
      });
    });

    // Yıkıcı işlemde iptale, diğerlerinde onaya odaklan.
    // visibility geçişi başlamadan panel odak kabul etmez; bu yüzden bir frame beklenir.
    watch(
      entered,
      (isEntered, _previous, onCleanup) => {
        if (!isEntered) return;

        const frame = window.requestAnimationFrame(() => {
          const root = _dialog.value;
          if (!root) return;

          const nodes = visibleFocusable(root);
          const target = visual.value.destructive && props.buttons?.cancel ? nodes[0] : nodes[nodes.length - 1];
          (target ?? root).focus({ preventScroll: true });
        });
        onCleanup(() => window.cancelAnimationFrame(frame));
      },
      { flush: "post" },
    );

    return () => {
      if (!mounted.value || (!props.isOpen && exited.value)) return null;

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
