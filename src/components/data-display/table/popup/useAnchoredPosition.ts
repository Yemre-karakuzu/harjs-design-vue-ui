import { computed, shallowRef, watch } from "vue";
import type { Ref } from "vue";
import { ClampTablePopup } from "../Helpers";

type Coordinate = { x: number; y: number };

/** Paneli tetikleyicinin altına koyar, ekrana sığmıyorsa içeri alır. */
const useAnchoredPosition = (open: () => boolean, coordinate: () => Coordinate, popup: Ref<HTMLElement | null>) => {
  // states
  const clamped = shallowRef<Coordinate | null>(null);

  // effects
  // Panel çizildikten sonra ölçülür; tarayıcı ekrana basmadan yerine oturur
  watch(
    [open, coordinate],
    ([isOpen, origin]) => {
      clamped.value = isOpen && popup.value ? ClampTablePopup(origin, popup.value.getBoundingClientRect()) : null;
    },
    { flush: "post" },
  );

  return computed(() => clamped.value ?? coordinate());
};

export default useAnchoredPosition;
