import { defineComponent, ref } from "vue";
import type { Component, SlotsType, VNode } from "vue";
import type { IGroupLayoutProps } from "./Props";
import SLOTS from "../../../../libs/infrastructure/shared/SLOTS";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";
import useValidationScroll from "../../../../libs/core/application/hooks/useValidationScroll";
import Title from "../../../data-display/typography/title/Title";
import Alert from "../../../feedback/alert";
import GridSystem from "../../../layout/grid-system";

const { Flex } = GridSystem;

interface IFrameProps extends IGroupLayoutProps {
  allowed: Component[];
  /** İzin verilmeyen içerikte gösterilen metin. */
  error: string;
  decorate: (child: VNode) => VNode;
}

/** Checkbox.Group ve Radio.Group'un ortak yerleşimi. */
const GroupFrame = defineComponent(
  (props: IFrameProps, { slots }) => {
    // refs
    const _validationText = ref<HTMLDivElement | null>(null);
    let _reported = false;

    // hooks
    useValidationScroll(_validationText, () => props.validation);

    // methods
    const renderChildren = () => {
      const nodes = SLOTS.Flatten(slots.default?.());

      if (nodes.some((node) => !props.allowed.includes(node.type as Component))) {
        if (!_reported) console.error(props.error);
        _reported = true;
        return <Alert status="danger" message={props.error} />;
      }

      return nodes.map((node, index) => {
        const child = props.decorate(node);
        if (!props.columns) return child;

        return (
          <Flex key={node.key ?? index} flex={`0 0 calc(${100 / props.columns}% - var(--space-16))`}>
            {() => child}
          </Flex>
        );
      });
    };

    return () => (
      <Flex flexDirection="column" gap="var(--space-16)">
        {() => [
          props.title ? <Title size="md">{() => props.title}</Title> : null,
          <Flex
            flexWrap={props.columns ? "wrap" : "nowrap"}
            flexDirection={props.orientation === "horizontal" ? "row" : "column"}
            gap="var(--space-12)"
          >
            {renderChildren}
          </Flex>,
          props.validation?.text ? (
            <div ref={_validationText} class="har-validation-text">
              {props.validation.text}
            </div>
          ) : null,
        ]}
      </Flex>
    );
  },
  {
    name: "CheckboxGroupFrame",
    props: {
      title: null,
      columns: null,
      orientation: null,
      validation: null,
      allowed: { required: true },
      error: { required: true },
      decorate: { required: true },
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default GroupFrame;
