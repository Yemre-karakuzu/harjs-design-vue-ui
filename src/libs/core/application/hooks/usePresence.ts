import { computed, onMounted, ref, toValue, watch } from "vue";
import type { MaybeRefOrGetter } from "vue";
import OVERLAY from "../../../infrastructure/shared/OVERLAY";

interface IOptions {
  /** Çıkış animasyonunun süresi (ms); bu süre dolana kadar katman DOM'da kalır. */
  exitMs: number;
  /** Giriş sınıfı eklendikten sonra çağrılır; odak burada içeri alınır. */
  onEntered?: () => void;
}

/** Açılıp kapanan katmanların DOM'da kalma ve giriş/çıkış animasyonu durumunu tutar. */
const usePresence = (open: MaybeRefOrGetter<boolean>, { exitMs, onEntered }: IOptions) => {
  // states
  const mounted = ref(false);
  const entered = ref(false);
  const exited = ref(!toValue(open));

  // variables
  /** Teleport yalnızca tarayıcıda kurulabildiği için ilk render'da `false` olur. */
  const active = computed(() => mounted.value && toValue(open));
  const visible = computed(() => toValue(open) || !exited.value);

  // methods
  const finishExit = () => {
    exited.value = true;
  };

  // effects
  onMounted(() => {
    mounted.value = true;
  });

  watch(active, (isActive, _previous, onCleanup) => {
    if (isActive) {
      exited.value = false;
      onCleanup(
        OVERLAY.AfterPaint(() => {
          entered.value = true;
        }),
      );
      return;
    }

    entered.value = false;

    if (OVERLAY.PrefersReducedMotion()) {
      finishExit();
      return;
    }

    const timeout = window.setTimeout(finishExit, exitMs);
    onCleanup(() => window.clearTimeout(timeout));
  });

  // visibility geçişi başlamadan katman odak kabul etmez; bu yüzden bir frame daha beklenir
  watch(
    entered,
    (isEntered, _previous, onCleanup) => {
      if (!isEntered || !onEntered) return;

      const frame = window.requestAnimationFrame(onEntered);
      onCleanup(() => window.cancelAnimationFrame(frame));
    },
    { flush: "post" },
  );

  return { mounted, active, entered, exited, visible, finishExit };
};

export default usePresence;
