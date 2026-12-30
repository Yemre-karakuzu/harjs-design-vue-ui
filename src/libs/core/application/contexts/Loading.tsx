import { Teleport, defineComponent, onMounted, provide, ref } from "vue";
import type { InjectionKey, Ref } from "vue";
import Loading from "../../../../components/feedback/loading";

export type LoadingContextProps = {
  isLoading: Ref<boolean>;
  setIsLoading: (next: boolean | ((current: boolean) => boolean)) => void;
};

const LoadingContext: InjectionKey<LoadingContextProps> = Symbol("har-loading");

/** Provider yokken kullanılan varsayılan değer. */
export const createDefaultLoading = (): LoadingContextProps => ({
  isLoading: ref(false),
  setIsLoading: () => {},
});

const LoadingProvider = defineComponent(
  (_props: {}, { slots }) => {
    // states
    const isLoading = ref(false);
    const mounted = ref(false);

    // methods
    const setIsLoading: LoadingContextProps["setIsLoading"] = (next) => {
      isLoading.value = typeof next === "function" ? next(isLoading.value) : next;
    };

    provide(LoadingContext, { isLoading, setIsLoading });

    // effects
    // Teleport hedefi (document.body) yalnızca istemcide vardır
    onMounted(() => {
      mounted.value = true;
    });

    return () => (
      <>
        {slots.default?.()}
        {mounted.value && isLoading.value ? (
          <Teleport to="body">
            <Loading />
          </Teleport>
        ) : null}
      </>
    );
  },
  { name: "LoadingProvider" },
);

export { LoadingContext, LoadingProvider };
