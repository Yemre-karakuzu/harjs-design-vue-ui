import type { FunctionalComponent, VNodeChild } from "vue";
import type { Actions } from "../IProps";
import ActionButtons from "./ActionButtons";
import Flex from "../../../layout/grid-system/flex/Flex";

interface IProps {
  title?: string;
  titleId: string;
  description?: string;
  actions?: Actions;
  extra?: VNodeChild;
  tools?: VNodeChild;
  search?: VNodeChild;
  locale?: Intl.LocalesArgument;
  onCreated: () => void;
}

const Header: FunctionalComponent<IProps> = (props) => {
  // variables
  const { title, description, actions, extra, tools, search } = props;
  const hasExtra = Array.isArray(extra) ? extra.length > 0 : Boolean(extra);

  return (
    <div class="header">
      {title || description ? (
        <div class="title">
          {title ? <h4 id={props.titleId}>{title}</h4> : null}
          {description ? <h5>{description}</h5> : null}
        </div>
      ) : null}

      {hasExtra || tools || actions || search ? (
        <Flex class="toolbar" flexWrap="wrap" alignItems="center" gap="var(--space-8)">
          {() => [
            search,
            hasExtra ? (
              <Flex class="toolbar-start" flexWrap="wrap" alignItems="center" gap="var(--space-8)">
                {() => extra}
              </Flex>
            ) : null,
            hasExtra && (tools || actions) ? <span class="toolbar-divider" aria-hidden="true" /> : null,
            tools || actions ? (
              <Flex class="toolbar-end" flexWrap="wrap" alignItems="center" gap="var(--space-8)">
                {() => [
                  tools,
                  tools && actions ? <span class="toolbar-divider" aria-hidden="true" /> : null,
                  actions ? (
                    <ActionButtons actions={actions} locale={props.locale} onCreated={props.onCreated} />
                  ) : null,
                ]}
              </Flex>
            ) : null,
          ]}
        </Flex>
      ) : null}
    </div>
  );
};

Header.displayName = "Table.Header";
Header.props = ["title", "titleId", "description", "actions", "extra", "tools", "search", "locale", "onCreated"];
export default Header;
