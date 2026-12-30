import { useNotificationContext } from "../contexts/Notification";
import type { ConfirmAskPayload, PopupButtonConfig } from "../contexts/Notification";

export type ConfirmAskOptions = ConfirmAskPayload & {
  confirmText?: string;
  cancelText?: string;
};

const useConfirm = () => {
  const { askConfirm, closeConfirm } = useNotificationContext();

  const ask = ({ confirmText, cancelText, buttons, ...payload }: ConfirmAskOptions) => {
    const nextButtons: PopupButtonConfig = {
      okay: {
        ...buttons?.okay,
        ...(confirmText ? { children: confirmText } : {}),
      },
      cancel: {
        ...buttons?.cancel,
        ...(cancelText ? { children: cancelText } : {}),
      },
    };

    return askConfirm({ ...payload, buttons: nextButtons });
  };

  return { ask, close: closeConfirm };
};

export default useConfirm;
