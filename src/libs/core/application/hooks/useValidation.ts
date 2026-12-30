import { computed, ref, shallowRef, toValue, watch } from "vue";
import type { MaybeRefOrGetter } from "vue";
import Utils from "../../../infrastructure/shared/Utils";
import type { Errors, ValidationProps, ValidationShape } from "../../../infrastructure/types";

const PHONE_REGEX = /^\d{7,14}$/;
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const IBAN_REGEX = /^TR\d{24}$/;
const ACCOUNT_NUMBER_REGEX = /^\d{6,16}$/;
const FORMAT_TYPES: ValidationShape["type"][] = ["phone", "email", "iban", "account-number"];

const readField = (source: unknown, field: string): unknown =>
  source === null || source === undefined ? source : (source as Record<string, unknown>)[field];

/**
 * Form verisini kurallara göre denetler. `data`, `params` ve `step` ref, reactive nesne ya da getter olabilir;
 * ilk gönderimden sonra veri değiştikçe hatalar kendiliğinden güncellenir.
 */
const useValidation = <TData extends object>(
  data: MaybeRefOrGetter<TData>,
  params: MaybeRefOrGetter<ValidationProps<TData>[]>,
  step?: MaybeRefOrGetter<number | undefined>,
) => {
  // refs
  let _errors: Record<string, string> = {};

  // states
  const allErrors = shallowRef<Record<string, string>>({});
  const submit = ref(false);

  // variables
  const paramsKey = computed(() => JSON.stringify(toValue(params)));

  // Adım filtresi.
  const errors = computed(() => {
    const currentStep = toValue(step);
    if (!currentStep) return allErrors.value as Errors<TData>;

    return Object.fromEntries(
      Object.entries(allErrors.value)
        .filter(([key]) => key.startsWith(`${currentStep}_`))
        .map(([key, value]) => [key.replace(/^\d+_/, ""), value]),
    ) as Errors<TData>;
  });

  // methods
  const getErrorKey = (key: string, paramStep?: number, trackByValue?: number) => {
    const stepKey = paramStep ? `${paramStep}_${key}` : key;
    return trackByValue !== undefined ? `${stepKey}_${trackByValue}` : stepKey;
  };

  const getMessage = (shape: ValidationShape, value: string | undefined): string | undefined => {
    const isEmpty = Utils.IsNullOrEmpty(value);
    const length = value ? value.length : 0;

    // Zorunluluk ve format kuralları boş değerde doğrudan hata verir.
    if (isEmpty && (shape.type === "required" || FORMAT_TYPES.includes(shape.type))) return shape.message;

    // Uzunluk Kontrolleri.
    if (shape.type === "minimum" && length < Number(shape.value)) return Utils.StringFormat(shape.message, shape.value);
    if (shape.type === "maximum" && length > Number(shape.value)) return Utils.StringFormat(shape.message, shape.value);

    if (isEmpty || !value) return undefined;

    // Format (Regex) Kontrolleri (Sadece değer doluysa çalışır).
    if (shape.type === "phone" && !PHONE_REGEX.test(value.replace(/\D/g, ""))) return shape.message;
    if (shape.type === "email" && !EMAIL_REGEX.test(value)) return shape.message;
    if (shape.type === "iban" && !IBAN_REGEX.test(value.replace(/\s/g, ""))) return shape.message;
    if (shape.type === "account-number" && !ACCOUNT_NUMBER_REGEX.test(value)) return shape.message;

    return undefined;
  };

  const validateValue = (param: ValidationProps<TData>, value: unknown, trackByValue?: number) => {
    const field = param.subkey ? (param.subkey.split(".").pop() as string) : String(param.key);
    const errorKey = getErrorKey(field, param.step, trackByValue);

    param.shape?.forEach((shape) => {
      // Alanın hatası zaten varsa sonraki kurallar denetlenmez; ilk hata gösterilir.
      if (_errors[errorKey]) return;

      const message = param.where
        ? param.where(toValue(data))
          ? shape.message
          : undefined
        : getMessage(shape, value as string | undefined);

      if (message !== undefined) _errors[errorKey] = message;
    });
  };

  const validateParam = (param: ValidationProps<TData>) => {
    const value: unknown = toValue(data)[param.key];

    if (!param.subkey) {
      validateValue(param, value);
      return;
    }

    if (param.subkey.includes(".")) {
      validateValue(param, param.subkey.split(".").reduce(readField, value));
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item: unknown) =>
        validateValue(
          param,
          readField(item, param.subkey as string),
          readField(item, "trackByValue") as number | undefined,
        ),
      );
      return;
    }

    validateValue(param, readField(value, param.subkey));
  };

  // Tüm kuralları senkron çalıştırıp sonucu dönen fonksiyon.
  const validateAll = () => {
    const currentData = toValue(data);
    const currentParams = toValue(params);
    const currentStep = toValue(step);

    _errors = {};
    if (currentData) currentParams.forEach(validateParam);
    allErrors.value = { ..._errors };

    if (!currentData || Object.keys(currentData).length === 0 || currentParams.length === 0) return false;

    const keys = Object.keys(_errors);
    return currentStep ? !keys.some((key) => key.startsWith(`${currentStep}_`)) : keys.length === 0;
  };

  const setSubmit = (next: boolean) => {
    submit.value = next;
  };

  const onSubmit = (callback: (result: boolean) => void): void => {
    submit.value = true;
    callback(validateAll());
  };

  // effects
  // Gönderimden sonra veri ya da kurallar değiştikçe yeniden denetle; submit kapanınca hataları temizle
  watch(
    [() => toValue(data), submit, paramsKey],
    () => {
      if (submit.value) {
        validateAll();
        return;
      }

      _errors = {};
      allErrors.value = {};
    },
    { deep: true },
  );

  return { onSubmit, setSubmit, errors };
};

export default useValidation;
