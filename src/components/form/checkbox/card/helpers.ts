import type { Color, Variants } from "../../../../libs/infrastructure/types";

interface ICardState {
  variant?: Variants;
  color?: Color;
  disabled?: boolean;
  invalid?: boolean;
}

/** Kartın kendi görünümü. */
export const getCardLook = ({ variant = "outlined", color = "white", disabled, invalid }: ICardState) => ({
  variant: disabled ? ("surface-borderless" as const) : variant,
  color: invalid ? ("red" as const) : disabled ? ("gray" as const) : color,
});

/** Kartın içindeki kutunun ya da radyonun görünümü; dolu kartta zeminden ayrılması için beyaza döner. */
export const getControlLook = ({ variant = "outlined", color = "white", disabled, invalid }: ICardState) => {
  const neutral = color === "white";
  const controlVariant: Exclude<Variants, "borderless"> = disabled
    ? "surface-borderless"
    : variant === "outlined" || variant === "dashed"
      ? neutral
        ? "filled"
        : variant
      : "filled";

  let controlColor: Color = color;
  if (invalid) controlColor = "red";
  else if (disabled) controlColor = "gray";
  else if (variant === "filled" && !neutral) controlColor = "white";
  // Nötr (white) kart tasarım sistemindeki gibi standart Brand kontrolü kullanır
  else if (neutral) controlColor = "primary";

  return { variant: controlVariant, color: controlColor };
};
