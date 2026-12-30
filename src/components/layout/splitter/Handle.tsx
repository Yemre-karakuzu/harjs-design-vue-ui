import type { FunctionalComponent, HTMLAttributes } from "vue";
import type { ISplitterHandle } from "./IProps";
import { Icon } from "../../icons";

interface IHandleProps extends HTMLAttributes {
  config?: ISplitterHandle;
  active: boolean;
  disabled: boolean;
}

const Handle: FunctionalComponent<IHandleProps> = ({ config, active, disabled }) => {
  // variables
  const grip = config?.grip ?? true;

  return (
    <div
      class={["handle", { "has-line": config?.line ?? true, "is-active": active, "is-disabled": disabled }]}
      role="separator"
      tabindex={disabled ? undefined : 0}
      aria-disabled={disabled || undefined}
    >
      {grip && !disabled ? (
        <span class="grip">{grip === true ? <Icon icon="GripVertical" size={12} /> : grip}</span>
      ) : null}
    </div>
  );
};

Handle.props = { config: null, active: Boolean, disabled: Boolean };
Handle.displayName = "Splitter.Handle";
export default Handle;
