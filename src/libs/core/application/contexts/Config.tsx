import { defineComponent, provide, ref } from "vue";
import type { InjectionKey, Ref } from "vue";

export type ConfigOptions = {
  perPage: number;
};

export type ConfigContextProps = {
  config: Ref<ConfigOptions>;
  setConfig: (next: ConfigOptions | ((current: ConfigOptions) => ConfigOptions)) => void;
};

const defaultOptions: ConfigOptions = {
  perPage: 5,
};

export const ConfigContext: InjectionKey<ConfigContextProps> = Symbol("har-config");

/** Provider yokken kullanılan varsayılan değer; React'teki createContext varsayılanının karşılığı. */
export const createDefaultConfig = (): ConfigContextProps => ({
  config: ref({ ...defaultOptions }),
  setConfig: () => {},
});

const ConfigProvider = defineComponent(
  (_props: {}, { slots }) => {
    // states
    const config = ref<ConfigOptions>({ ...defaultOptions });

    // methods
    const setConfig: ConfigContextProps["setConfig"] = (next) => {
      config.value = typeof next === "function" ? next(config.value) : next;
    };

    provide(ConfigContext, { config, setConfig });

    return () => slots.default?.();
  },
  { name: "ConfigProvider" },
);

export { ConfigProvider };
