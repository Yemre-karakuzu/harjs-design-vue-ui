import type { FunctionalComponent } from "vue";
import type { BreadcrumbItem } from "./IProps";
import Button from "../../form/button";

interface ICrumbControlProps {
  item: BreadcrumbItem;
  current?: boolean;
  role?: string;
  onActivate?: () => void;
}

const CrumbControl: FunctionalComponent<ICrumbControlProps> = ({ item, current, role, onActivate }) => {
  // methods
  const handleClick = (event: MouseEvent) => {
    item.onClick?.(event);
    onActivate?.();
  };

  if (current) return <span class="current">{item.label}</span>;

  if (item.disabled) {
    return (
      <span class="label" aria-disabled="true" role={role}>
        {item.label}
      </span>
    );
  }

  if (item.href) {
    return (
      <a class="link" href={item.href} role={role} onClick={handleClick}>
        {item.label}
      </a>
    );
  }

  if (item.onClick) {
    return (
      <Button
        variant="borderless"
        color="gray"
        size="xs"
        fullWidth={role === "menuitem"}
        role={role}
        onClick={handleClick}
      >
        {() => item.label}
      </Button>
    );
  }

  return (
    <span class="label" role={role}>
      {item.label}
    </span>
  );
};

CrumbControl.props = { item: { required: true }, current: Boolean, role: null, onActivate: null };
CrumbControl.displayName = "Breadcrumb.CrumbControl";
export default CrumbControl;
