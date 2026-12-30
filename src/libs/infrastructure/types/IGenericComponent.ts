import type { AllowedComponentProps, ComponentCustomProps, VNode, VNodeProps } from "vue";

type PublicProps = VNodeProps & AllowedComponentProps & ComponentCustomProps;

export type GenericProps<TProps> = TProps & PublicProps;

export type GenericContext<TSlots> = { slots: TSlots; attrs: Record<string, unknown> };

/**
 * Veri tipine göre çalışan (generic) bileşenlerin dışa açılan tipi. `defineComponent` tip parametresini dışarı
 * taşıyamadığından, `vue-tsc`'nin `<script setup generic>` için ürettiği biçim kullanılır; böylece şablonda
 * `data` verilince `itemKey` ve slot değerleri kendiliğinden tiplenir.
 */
export type GenericInstance<TProps, TSlots> = VNode & {
  __ctx?: {
    props: GenericProps<TProps>;
    slots: TSlots;
    attrs: Record<string, unknown>;
    expose: (exposed: object) => void;
  };
};
