import SplitterBase from "./SplitterBase";
import Panel from "./Panel";
import { useSplitter } from "./context";

const Splitter = Object.assign(SplitterBase, { Panel });

export { useSplitter };
export default Splitter;
