import { computed, inject, onBeforeUnmount, onMounted, reactive, ref, toValue, useId, watch } from "vue";
import type { InjectionKey, MaybeRefOrGetter } from "vue";
import type { ILayoutSlotProps, ILayoutSlots } from "./IProps";
import { LAYOUT_MOBILE_QUERY, persistSiderPinned } from "./helpers";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ILayoutLocale from "../../../libs/core/application/locales/layout/ILayoutLocale";
import LayoutTR from "../../../libs/core/application/locales/layout/tr";
import LayoutEN from "../../../libs/core/application/locales/layout/en";

/** Sider'ın durumunu kurar; en dış Layout ya da Layout dışında kullanılan Sider çağırır. */
export const createLayoutSider = (name: MaybeRefOrGetter<string | undefined>) => {
  // states
  /** Sayfadaki Sider sayısı; başka bir bileşenin içinde render edilenler de sayılır. */
  const count = ref(0);
  /** Layout'un kendi içeriğinde gördüğü Sider; Header, Sider'dan önce render edilse de bilsin diye tutulur. */
  const declared = ref(false);
  const isMobile = ref(false);
  const pinned = ref(true);
  const peeking = ref(false);
  const overlayOpen = ref(false);

  // hooks
  const siderId = useId();

  // variables
  const hasSider = computed(() => declared.value || count.value > 0);
  const expanded = computed(() => overlayOpen.value || (!isMobile.value && (pinned.value || peeking.value)));

  // methods
  const setPinned = (next: boolean) => {
    pinned.value = next;
    persistSiderPinned(next, toValue(name));
  };

  const setPeeking = (next: boolean) => {
    peeking.value = next;
  };

  const closeOverlay = () => {
    overlayOpen.value = false;
  };

  const toggleOverlay = () => {
    overlayOpen.value = !overlayOpen.value;
  };

  const handleEscape = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    closeOverlay();
  };

  // effects
  onMounted(() => {
    const media = window.matchMedia(LAYOUT_MOBILE_QUERY);
    const apply = () => {
      isMobile.value = media.matches;
    };
    apply();
    media.addEventListener("change", apply);
    onBeforeUnmount(() => media.removeEventListener("change", apply));
  });

  // Mobilde hover ile açılma, masaüstünde üst katman kullanılmaz
  watch(isMobile, (mobile) => {
    if (mobile) setPeeking(false);
    else closeOverlay();
  });

  watch(overlayOpen, (open, _previous, onCleanup) => {
    if (!open) return;

    const unlockScroll = OVERLAY.LockScroll();
    document.addEventListener("keydown", handleEscape);
    onCleanup(() => {
      document.removeEventListener("keydown", handleEscape);
      unlockScroll();
    });
  });

  return reactive({
    name: computed(() => toValue(name)),
    siderId,
    count,
    declared,
    hasSider,
    isMobile,
    pinned,
    peeking,
    overlayOpen,
    expanded,
    setPinned,
    setPeeking,
    toggleOverlay,
    closeOverlay,
  });
};

export type LayoutSiderContextValue = ReturnType<typeof createLayoutSider>;

export const LayoutSiderContext: InjectionKey<LayoutSiderContextValue> = Symbol("har-layout-sider");

/** Sider'ın durumu; Layout dışında `null` döner. */
export const useLayoutSider = () => inject(LayoutSiderContext, null);

export const LayoutLocaleContext: InjectionKey<() => Intl.LocalesArgument | undefined> = Symbol("har-layout-locale");

export const useLayoutTranslation = (own?: () => Intl.LocalesArgument | undefined) => {
  // hooks
  // Layout kendi verdiği dili inject ile okuyamaz; o yüzden dışarıdan verebilir
  const getLocale = own ?? inject(LayoutLocaleContext, () => undefined, false);
  const { t } = useTranslation<ILayoutLocale>(() => String(getLocale() ?? "tr"), { tr: LayoutTR, en: LayoutEN });

  return t;
};

type LayoutSlotKey = keyof ILayoutSlots;

/** Parçaya uygulanacak sınıf ve stiller; en içteki Layout'unki önce gelir. */
export const LayoutPartContext: InjectionKey<(key: LayoutSlotKey) => ILayoutSlotProps[]> = Symbol("har-layout-part");

export const useLayoutPart = (key: LayoutSlotKey) => {
  // hooks
  const getParts = inject(LayoutPartContext, () => [], false);

  return {
    getClass: () => getParts(key).map((part) => part.class),
    getStyle: () => getParts(key).map((part) => part.style ?? {}),
  };
};
