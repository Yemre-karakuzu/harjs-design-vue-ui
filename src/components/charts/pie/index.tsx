import { computed, defineComponent } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/charts/pie/styles.css";
import STYLE from "../../../libs/infrastructure/shared/STYLE";
import { formatPercent, getConicGradient, getSlices } from "./helpers";

const Pie = defineComponent(
  (props: IProps) => {
    // variables
    const slices = computed(() => getSlices(props.data));

    return () => (
      <div class="har-pie-chart-wrapper">
        <div class="title">
          <span>{props.title}</span>
        </div>

        <div>
          <div
            class="har-pie-chart"
            aria-hidden="true"
            style={{
              background: getConicGradient(slices.value),
              width: STYLE.ToLength(props.size),
              height: STYLE.ToLength(props.size),
            }}
          >
            <article>{/* Grafik yüzdesi burada olabilir */}</article>
          </div>

          <div class="information-field">
            {slices.value.map(({ key, text, percent, background, color }) => (
              <article key={key}>
                <span style={{ backgroundColor: background }}>
                  <span style={{ color }}>{formatPercent(percent)}</span>
                </span>
                <span>{text}</span>
              </article>
            ))}
          </div>
        </div>
      </div>
    );
  },
  {
    name: "Pie",
    props: {
      title: { required: true },
      data: { required: true },
      size: null,
    },
  },
);

export default Pie;
