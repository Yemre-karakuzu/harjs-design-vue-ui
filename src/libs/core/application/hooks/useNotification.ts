import { useNotificationContext } from "../contexts/Notification";
import type { Status } from "../contexts/Notification";
import { createNotificationId, resolveToastContent } from "../../../../components/feedback/notification/helpers";
import type { PromiseToastOptions, ToastFields } from "../../../../components/feedback/notification/helpers";

export type ToastShowOptions = {
  title: string;
  message?: string;
  status?: Status | number;
  duration?: number;
};

export type ToastStatusOptions = {
  message?: string;
  duration?: number;
};

const toLoadingFields = (loading: string | ToastFields): ToastFields =>
  typeof loading === "string"
    ? { title: loading, status: "information", duration: 0 }
    : { status: "information", duration: 0, ...loading };

const useNotification = () => {
  const { dispatchToast, getDefaultDuration } = useNotificationContext();

  // methods
  const show = ({ title, message, status = "information", duration }: ToastShowOptions) => {
    const id = createNotificationId();
    dispatchToast({
      op: "push",
      id,
      title,
      message,
      status,
      duration: duration ?? getDefaultDuration(),
      pending: false,
    });
    return id;
  };

  const success = (title: string, options?: ToastStatusOptions) => show({ title, ...options, status: "success" });

  const error = (title: string, options?: ToastStatusOptions) => show({ title, ...options, status: "error" });

  const warning = (title: string, options?: ToastStatusOptions) => show({ title, ...options, status: "warning" });

  const information = (title: string, options?: ToastStatusOptions) =>
    show({ title, ...options, status: "information" });

  const promise = <T>(source: Promise<T> | (() => Promise<T>), options: PromiseToastOptions<T>) => {
    const pending = typeof source === "function" ? source() : source;
    const loading = toLoadingFields(options.loading);
    const id = createNotificationId();

    dispatchToast({
      op: "push",
      id,
      title: loading.title,
      message: loading.message,
      status: loading.status ?? "information",
      duration: loading.duration ?? 0,
      pending: true,
    });

    return pending
      .then((data) => {
        const next = resolveToastContent(options.success, data, "success");
        dispatchToast({
          op: "update",
          id,
          title: next.title,
          message: next.message,
          status: next.status ?? "success",
          duration: next.duration ?? getDefaultDuration(),
          pending: false,
        });
        return data;
      })
      .catch((reason: unknown) => {
        const next = resolveToastContent(options.error, reason, "error");
        dispatchToast({
          op: "update",
          id,
          title: next.title,
          message: next.message,
          status: next.status ?? "error",
          duration: next.duration ?? getDefaultDuration(),
          pending: false,
        });
        throw reason;
      });
  };

  return { show, success, error, warning, information, promise };
};

export default useNotification;
