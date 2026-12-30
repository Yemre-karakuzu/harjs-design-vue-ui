import { defineComponent, inject, nextTick, provide, shallowRef } from "vue";
import type { InjectionKey, VNodeChild } from "vue";
import Notification from "../../../../components/feedback/notification";
import PopupConfirm from "../../../../components/feedback/popup-confirm";
import type IButtonProps from "../../../../components/form/button/IProps";

export type Status = "success" | "warning" | "information" | "error";
export type Direction = "top-left" | "top-right" | "bottom-left" | "bottom-right";

export type NotificationCommand = {
  rev: number;
  op: "push" | "update" | "dismiss";
  id: string;
  title?: string;
  message?: string;
  status?: Status | number;
  duration?: number;
  pending?: boolean;
};

/** Düğme içeriği slot yerine `children` ile verilir; ayar nesnesi slot taşıyamaz. */
export type PopupButtonProps = IButtonProps & { children?: VNodeChild };

export type PopupButtonConfig = {
  okay?: PopupButtonProps;
  cancel?: PopupButtonProps;
};

export type ConfirmAskPayload = {
  title: string;
  message?: string;
  status: (Status | "save" | "delete") | number;
  buttons?: PopupButtonConfig | null;
};

export type NotificationContextValue = {
  dispatchToast: (command: Omit<NotificationCommand, "rev">) => void;
  getDefaultDuration: () => number;
  askConfirm: (payload: ConfirmAskPayload) => Promise<boolean>;
  closeConfirm: () => void;
  setIsPopupOpen: (next: boolean | ((current: boolean) => boolean)) => void;
};

const NotificationContext: InjectionKey<NotificationContextValue> = Symbol("har-notification");

export const useNotificationContext = () => {
  const context = inject(NotificationContext, null);
  if (!context) {
    throw new Error("useNotification and useConfirm must be used within a NotificationProvider");
  }
  return context;
};

interface IProps {
  direction?: Direction;
  duration?: number;
  /** Bildirim ve onay penceresindeki düğme metinlerinin dili. */
  locale?: Intl.LocalesArgument;
}

const NotificationProvider = defineComponent(
  (props: IProps, { slots }) => {
    // refs
    let _commandRev = 0;
    let _isBatching = false;
    let _confirmResolver: ((value: boolean) => void) | null = null;

    // states
    const commands = shallowRef<NotificationCommand[]>([]);
    const confirm = shallowRef<ConfirmAskPayload & { open: boolean }>({
      open: false,
      title: "",
      status: "information",
    });

    // methods
    const dispatchToast: NotificationContextValue["dispatchToast"] = (next) => {
      // Aynı id'li güncellemede de işlenmesi için rev artır.
      _commandRev += 1;
      const command = { ...next, rev: _commandRev };

      // Aynı tick'te gelen komutlar tek render'da toplanır; dizi tutulmazsa yalnızca sonuncusu görünür.
      commands.value = _isBatching ? [...commands.value, command] : [command];
      if (_isBatching) return;
      _isBatching = true;
      void nextTick(() => {
        _isBatching = false;
      });
    };

    const settleConfirm = (value: boolean) => {
      _confirmResolver?.(value);
      _confirmResolver = null;
      confirm.value = { ...confirm.value, open: false };
    };

    const askConfirm: NotificationContextValue["askConfirm"] = (payload) => {
      // Üst üste ask gelirse önceki promise'i false ile kapat.
      _confirmResolver?.(false);
      confirm.value = { ...payload, open: true };
      return new Promise<boolean>((resolve) => {
        _confirmResolver = resolve;
      });
    };

    const closeConfirm = () => settleConfirm(false);

    const setIsPopupOpen: NotificationContextValue["setIsPopupOpen"] = (next) => {
      const current = confirm.value;
      confirm.value = { ...current, open: typeof next === "function" ? next(current.open) : next };
    };

    provide(NotificationContext, {
      dispatchToast,
      getDefaultDuration: () => props.duration ?? 3000,
      askConfirm,
      closeConfirm,
      setIsPopupOpen,
    });

    return () => (
      <>
        {slots.default?.()}

        <Notification
          direction={props.direction}
          duration={props.duration}
          command={commands.value}
          config={{ locale: props.locale }}
        />
        <PopupConfirm
          title={confirm.value.title}
          message={confirm.value.message}
          status={confirm.value.status}
          isOpen={confirm.value.open}
          buttons={confirm.value.buttons}
          onConfirm={settleConfirm}
          config={{ locale: props.locale }}
        />
      </>
    );
  },
  {
    name: "NotificationProvider",
    props: {
      direction: { default: "bottom-left" },
      duration: { default: 3000 },
      locale: null,
    },
  },
);

export { NotificationContext, NotificationProvider };
