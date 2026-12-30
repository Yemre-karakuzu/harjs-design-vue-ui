import { defineComponent } from "vue";
import type { CSSProperties, SlotsType } from "vue";
import type IProps from "./IProps";
import type { ICardSlots } from "./IProps";
import "../../../assets/css/components/data-display/card/styles.css";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import STYLE from "../../../libs/infrastructure/shared/STYLE";
import Utils from "../../../libs/infrastructure/shared/Utils";

const Card = defineComponent(
  (props: IProps, { slots }) =>
    () => {
      // variables
      const { image } = props;
      const imagePosition = image?.position ?? "top";
      const isSide = imagePosition === "start" || imagePosition === "end";
      // Overlay'de yükseklik karta, start/end'de genişlik kutusuna, diğerlerinde yükseklik kutusuna gider.
      const imageBoxStyle: CSSProperties = {
        height: imagePosition !== "overlay" ? STYLE.ToLength(image?.height) : undefined,
        width: isSide ? STYLE.ToLength(image?.width) : undefined,
      };
      const cardStyle: CSSProperties | undefined =
        imagePosition === "overlay" ? { minHeight: STYLE.ToLength(image?.height) } : undefined;
      const actions = SLOTS.Resolve(slots.actions, props.actions);

      // refs
      const _cardClassName: string[] = [
        "har-card",
        ...Utils.GetClassName(props.variant, undefined, undefined, props.border),
      ];
      if (props.color) _cardClassName.push(props.color);
      // Durum sınıfı, aynı adı taşıyan renk sınıfıyla (primary) çakışmasın diye önekle eklenir
      if (props.status) _cardClassName.push(`status-${props.status}`);
      if (image) _cardClassName.push(`image-${imagePosition}`);

      return (
        <div class={_cardClassName} style={cardStyle}>
          {image ? (
            <div class="image" style={imageBoxStyle}>
              <img src={image.src} alt={image.alt ?? ""} style={{ objectFit: image.fit ?? "cover" }} loading="lazy" />
            </div>
          ) : null}

          {props.title ? (
            <div class="title">
              <h4>{props.title}</h4>
              {actions ? <div class="actions">{actions}</div> : null}
            </div>
          ) : null}
          <div class="content">{slots.default?.()}</div>
        </div>
      );
    },
  {
    name: "Card",
    props: {
      title: null,
      actions: null,
      variant: { default: "outlined" },
      color: { default: "gray" },
      status: null,
      border: { default: () => ({ radius: "12" as const }) },
      image: null,
    },
    slots: Object as SlotsType<ICardSlots>,
  },
);

export default Card;
