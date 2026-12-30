import type { HTMLAttributes, VNodeChild } from "vue";
import type { EdgeData, NodeData } from "../../../libs/infrastructure/types";

export type Config = {
  /** Bağlantı çizgilerinin rengi. */
  color?: string;
  locale?: Intl.LocalesArgument;
  /** Yalnızca görüntüleme. Kaydırma ve yakınlaştırma açık kalır; aşağıdaki seçenekleri geçersiz kılar. */
  readOnly?: boolean;
  /** Düğümler sürüklenerek taşınır. Varsayılan `true`. */
  draggable?: boolean;
  /** Bir bağlantı noktasından ötekine yeni bağlantı çizilir. Varsayılan `true`. */
  connectable?: boolean;
  /** Bağlantı boş alana bırakılınca bağlı yeni bir düğüm eklenir. Varsayılan `true`. */
  creatable?: boolean;
  /** Var olan bağlantı ucundan tutulup başka bir noktaya taşınır. Varsayılan `true`. */
  reconnectable?: boolean;
  /** Tutulan bağlantı boş alana bırakılınca silinir; `reconnectable` ister. Varsayılan `true`. */
  disconnectable?: boolean;
};

export interface IDiagramSlots {
  /** Düğümün içeriği; verilmezse `node.data` yazılır. */
  node?: (scope: { node: NodeData }) => VNodeChild;
}

interface IProps extends Omit<HTMLAttributes, "color"> {
  /** `v-model:nodes` ile bağlanır; React'teki `nodes` + `onNodesChange`. */
  nodes: NodeData[];
  "onUpdate:nodes"?: (nodes: NodeData[]) => void;
  /** `v-model:edges` ile bağlanır; React'teki `edges` + `onEdgesChange`. */
  edges: EdgeData[];
  "onUpdate:edges"?: (edges: EdgeData[]) => void;
  onNodeClick?: (node: NodeData, event: PointerEvent) => void;
  config?: Config;
}

export default IProps;
