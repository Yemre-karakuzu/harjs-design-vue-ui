import { defineComponent } from "vue";
import "../../../assets/css/components/feedback/loading/styles.css";
import Spinner from "../spinner";

// Figma Loading Overlay: Background/Transparent/Overlay üzerinde Lg Spinner (Icon/on-dark).
const Loading = defineComponent(
  () => () => (
    <div class="har-loading">
      <Spinner size="lg" />
    </div>
  ),
  { name: "Loading" },
);

export default Loading;
