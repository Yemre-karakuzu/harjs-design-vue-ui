import { defineComponent, onBeforeUnmount, onMounted, shallowRef, watch } from "vue";
import type { CSSProperties, PropType } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/notification/styles.css";
import type { Direction, NotificationCommand, Status } from "../../../libs/core/application/contexts/Notification";
import { createNotificationId, getStackLayer, isStacked, normalizeStatus } from "./helpers";
import type { StackLayer } from "./helpers";
import Spinner from "../spinner";
import Button from "../../form/button";
import { Icon } from "../../icons";
import type { Icons } from "../../../libs/infrastructure/types";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type INotificationLocale from "../../../libs/core/application/locales/notification/INotificationLocale";
import NotificationTR from "../../../libs/core/application/locales/notification/tr";
import NotificationEN from "../../../libs/core/application/locales/notification/en";

const NOTIFICATION_TIMEOUT = 3000;
const DIRECTIONS: Direction[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

// Figma Notification: durum ikonları Phosphor ailesinden, renkleri CSS'te semantic ikon rolleriyle verilir
const STATUS_ICON: Record<Status, Icons> = {
  information: "Info",
  success: "CheckCircle",
  warning: "ExclamationCircle",
  error: "XCircle",
};

type NotificationItemData = {
  id: string;
  title: string;
  message?: string;
  status: Status;
  direction: Direction;
  pending?: boolean;
  duration: number;
  // Süre her yeniden planlandığında değişir; zaman çizgisi animasyonu bu anahtarla baştan başlar.
  timerKey: number;
};

interface INotificationItemProps {
  item: NotificationItemData;
  layer?: StackLayer;
  edge?: "top" | "bottom";
  closeLabel: string;
  onClose: (id: string) => void;
}

// Tek bir bildirim satırını render eder; konum ve yığın düzeni köşe kapsayıcısına aittir.
const NotificationItem = defineComponent(
  (props: INotificationItemProps) => () => {
    // variables
    const { item, layer, edge } = props;
    const isAlert = item.status === "error" || item.status === "warning";
    const hasTimeline = !item.pending && item.duration > 0 && Number.isFinite(item.duration);
    // Yığında her katman kenardan bir adım (--space-10) ilerler; üst köşede aşağı, alt köşede yukarı.
    // Adım sayısı CSS'e sayı olarak verilir; hover veya odakta yığın açılınca CSS bu kaydırmayı kaldırır.
    const stackStyle: CSSProperties | undefined = layer
      ? { "--_notification-step": edge === "top" ? layer.step : -layer.step, zIndex: layer.step + 1 }
      : undefined;

    // refs
    const _itemClassName: string[] = ["har-notification-item", item.pending ? "loading" : item.status];
    if (layer) _itemClassName.push(layer.front ? "is-front" : "is-behind");

    return (
      <div
        class={_itemClassName}
        style={stackStyle}
        role={isAlert ? "alert" : "status"}
        aria-live={isAlert ? "assertive" : "polite"}
        aria-atomic="true"
      >
        <span class="status-icon" aria-hidden="true">
          {item.pending ? (
            <Spinner size="sm" status="information" label="" />
          ) : (
            // DS: halka sabit kalır, içindeki işaret çizilerek gelir; iki katman aynı ikonu farklı maskeyle gösterir.
            <>
              <span class="ring">
                <Icon icon={STATUS_ICON[item.status]} size={24} />
              </span>
              <span class="glyph">
                <Icon icon={STATUS_ICON[item.status]} size={24} />
              </span>
            </>
          )}
        </span>

        <div class="content">
          <span class="title">{item.title}</span>
          {item.message ? <span class="message">{item.message}</span> : null}
        </div>

        <Button
          variant="borderless"
          color="gray"
          size="sm"
          shape="square"
          class="close"
          aria-label={props.closeLabel}
          icon={{ element: <Icon icon="X" size={20} /> }}
          onClick={() => props.onClose(item.id)}
        />

        {hasTimeline ? (
          <span class="timeline" aria-hidden="true">
            <span key={item.timerKey} class="fill" style={{ "--_notification-duration": `${item.duration}ms` }} />
          </span>
        ) : null}
      </div>
    );
  },
  {
    name: "NotificationItem",
    props: {
      item: { required: true },
      layer: null,
      edge: { default: "top" },
      closeLabel: { required: true },
      onClose: { type: Function as PropType<INotificationItemProps["onClose"]>, required: true },
    },
  },
);

const Notification = defineComponent(
  (props: IProps) => {
    // refs
    let _lastCommandRev = 0;
    let _timerCount = 0;
    const _timeouts = new Map<string, ReturnType<typeof setTimeout>>();
    // Kapanma zamanı (deadline) ve hover/odakta duraklatılan kalan süreler.
    const _deadlines = new Map<string, number>();
    const _paused = new Map<string, number>();

    // states
    const items = shallowRef<NotificationItemData[]>([]);

    // hooks
    const { t } = useTranslation<INotificationLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: NotificationTR,
      en: NotificationEN,
    });

    // methods
    const clearTimer = (id: string) => {
      clearTimeout(_timeouts.get(id));
      _timeouts.delete(id);
      _deadlines.delete(id);
      _paused.delete(id);
    };

    const removeNotification = (id: string) => {
      clearTimer(id);
      items.value = items.value.filter((item) => item.id !== id);
    };

    const scheduleTimeout = (id: string, nextDuration: number) => {
      clearTimer(id);
      if (nextDuration === 0 || !Number.isFinite(nextDuration)) return;

      _timeouts.set(
        id,
        setTimeout(() => removeNotification(id), nextDuration),
      );
      _deadlines.set(id, Date.now() + nextDuration);
    };

    // Kullanıcı bir köşedeki bildirimleri okurken (hover ya da klavye odağı) süreleri durur.
    const pauseTimers = (ids: string[]) => {
      ids.forEach((id) => {
        const timeoutId = _timeouts.get(id);
        const deadline = _deadlines.get(id);
        if (timeoutId === undefined || deadline === undefined) return;
        clearTimeout(timeoutId);
        _timeouts.delete(id);
        _paused.set(id, Math.max(0, deadline - Date.now()));
      });
    };

    const resumeTimers = (ids: string[]) => {
      ids.forEach((id) => {
        const remaining = _paused.get(id);
        if (remaining !== undefined) scheduleTimeout(id, Math.max(remaining, 1));
      });
    };

    const applyCommand = (command: NotificationCommand) => {
      if (command.op === "dismiss") {
        removeNotification(command.id);
        return;
      }

      const existing = items.value.find((item) => item.id === command.id);
      const nextItem: NotificationItemData = {
        id: command.id,
        title: command.title ?? existing?.title ?? "",
        message: "message" in command ? command.message : existing?.message,
        status: command.status !== undefined ? normalizeStatus(command.status) : (existing?.status ?? "information"),
        direction: existing?.direction ?? props.direction ?? "bottom-left",
        pending: "pending" in command ? Boolean(command.pending) : (existing?.pending ?? false),
        duration: command.duration ?? NOTIFICATION_TIMEOUT,
        timerKey: (_timerCount += 1),
      };

      items.value = existing
        ? items.value.map((item) => (item.id === command.id ? nextItem : item))
        : [...items.value, nextItem];
      scheduleTimeout(command.id, nextItem.duration);
    };

    const applyCommands = () => {
      if (!props.command) return;

      const commands = Array.isArray(props.command) ? props.command : [props.command];
      commands.forEach((command) => {
        if (command.rev <= _lastCommandRev) return;
        _lastCommandRev = command.rev;
        applyCommand(command);
      });
    };

    // effects
    // Zamanlayıcılar sunucuda kurulmasın diye ilk komutlar mount sonrasında işlenir
    onMounted(applyCommands);
    watch(() => props.command, applyCommands);

    // trigger her değiştiğinde o anki prop'larla yeni bir bildirim ekle
    watch(
      () => props.trigger,
      () =>
        applyCommand({
          rev: 0,
          op: "push",
          id: createNotificationId(),
          title: props.title,
          message: props.message,
          status: props.status,
          duration: props.duration,
        }),
    );

    onBeforeUnmount(() => {
      _timeouts.forEach((timeoutId) => clearTimeout(timeoutId));
      _timeouts.clear();
    });

    return () =>
      DIRECTIONS.map((corner) => {
        const cornerItems = items.value.filter((item) => item.direction === corner);
        if (cornerItems.length === 0) return null;

        // Sınır aşılınca bildirimler üst üste yığılır; kapandıkça sayı düşerse liste yeniden açılır.
        const stacked = isStacked(cornerItems.length);
        const ids = cornerItems.map((item) => item.id);

        return (
          <div
            key={corner}
            class={["har-notification", corner, stacked ? "is-stacked" : undefined]}
            onMouseenter={() => pauseTimers(ids)}
            onMouseleave={(event: MouseEvent) => {
              if (!(event.currentTarget as HTMLElement).contains(document.activeElement)) resumeTimers(ids);
            }}
            onFocusin={() => pauseTimers(ids)}
            onFocusout={(event: FocusEvent) => {
              const next = event.relatedTarget as Node | null;
              if (!next || !(event.currentTarget as HTMLElement).contains(next)) resumeTimers(ids);
            }}
          >
            {cornerItems.map((item, index) => (
              <NotificationItem
                key={item.id}
                item={item}
                layer={stacked ? getStackLayer(index, cornerItems.length) : undefined}
                edge={corner.startsWith("top") ? "top" : "bottom"}
                closeLabel={t("Notification.Close")}
                onClose={removeNotification}
              />
            ))}
          </div>
        );
      });
  },
  {
    name: "Notification",
    props: {
      title: { default: "" },
      message: null,
      status: { default: "information" },
      direction: { default: "bottom-left" },
      trigger: Boolean,
      duration: { default: NOTIFICATION_TIMEOUT },
      command: null,
      config: null,
    },
  },
);

export { normalizeStatus };
export default Notification;
