import type { FunctionalComponent, HTMLAttributes } from "vue";

/** Alanın soluna eklenen bölüm. Yalnızca `Input` içinde kullanılır; yerini `Input` belirler. */
export const AddonBefore: FunctionalComponent = (_props, { slots }) => slots.default?.();
AddonBefore.displayName = "Input.AddonBefore";

/** Alanın sağına eklenen bölüm. Yalnızca `Input` içinde kullanılır; yerini `Input` belirler. */
export const AddonAfter: FunctionalComponent = (_props, { slots }) => slots.default?.();
AddonAfter.displayName = "Input.AddonAfter";

export type IInputIconProps = { position: "start" | "end" } & HTMLAttributes;

export const InputIcon: FunctionalComponent<IInputIconProps> = ({ position }, { attrs, slots }) => (
  <span class={["icon", position, attrs.onClick ? "cursor-pointer" : "cursor-text"]}>{slots.default?.()}</span>
);
InputIcon.displayName = "Input.Icon";
InputIcon.props = ["position"];
