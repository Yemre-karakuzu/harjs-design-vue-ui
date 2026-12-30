import { defineComponent, shallowRef } from "vue";
import type { VNodeChild } from "vue";
import type { Actions } from "../IProps";
import Popover from "../../../feedback/popover";
import Tooltip from "../../../feedback/tooltip";
import Button from "../../../form/button";
import Upload from "../../../form/upload";
import { Icon } from "../../../icons";
import GridSystem from "../../../layout/grid-system";
import useTranslation from "../../../../libs/core/application/hooks/useTranslation";
import type ITableLocale from "../../../../libs/core/application/locales/table/ITableLocale";
import TableTR from "../../../../libs/core/application/locales/table/tr";
import TableEN from "../../../../libs/core/application/locales/table/en";

const { Column, Flex, Row } = GridSystem;

const ICONS = {
  import: () => <Icon icon="Import" size={16} />,
  export: () => <Icon icon="Export" size={16} />,
  create: () => <Icon icon="Add" size={16} />,
  delete: () => <Icon icon="Trash-Fill" size={16} fill="currentColor" />,
};

interface ITriggerProps {
  name: keyof typeof ICONS;
  labeled: boolean;
  label: string;
  tooltip: string;
  onClick?: (event: MouseEvent) => void;
}

/** Tıklama ve Popover'ın eklediği nitelikler ipucunun kutusuna değil düğmeye gider. */
const ActionTrigger = defineComponent(
  (props: ITriggerProps, { attrs }) =>
    () => {
      // methods
      const renderButton = () => (
        <Button
          {...attrs}
          onClick={props.onClick}
          variant="outlined"
          color="gray"
          size="sm"
          shape={props.labeled ? undefined : "square"}
          icon={{ element: ICONS[props.name]() }}
          aria-label={props.labeled ? undefined : props.tooltip}
        >
          {props.labeled ? () => props.label : undefined}
        </Button>
      );

      return props.labeled ? renderButton() : <Tooltip text={props.tooltip}>{renderButton}</Tooltip>;
    },
  {
    name: "Table.ActionTrigger",
    inheritAttrs: false,
    props: {
      name: { type: String as unknown as () => ITriggerProps["name"], required: true },
      labeled: { type: Boolean, required: true },
      label: { type: String, required: true },
      tooltip: { type: String, required: true },
      onClick: null,
    },
  },
);

interface IProps {
  actions: Actions;
  locale?: Intl.LocalesArgument;
  /** Ekle düğmesinden sonra; tablo yeni satırları denetime verir. */
  onCreated: () => void;
}

const ActionButtons = defineComponent(
  (props: IProps) => {
    // refs
    let _formData: FormData | undefined;
    let _base64: string[] = [];

    // states
    const files = shallowRef<File[]>([]);

    // hooks
    const { t } = useTranslation<ITableLocale>(() => String(props.locale ?? "tr"), {
      tr: { ...TableTR },
      en: { ...TableEN },
    });

    // methods
    const handleImport = (confirm: boolean) => {
      if (confirm) props.actions.import?.onClick(_formData, files.value, _base64);
      else files.value = [];
    };

    const renderImport = (action: NonNullable<Actions["import"]>): VNodeChild => [
      action.prefixItem ? <Row>{() => <Column size={12}>{() => action.prefixItem}</Column>}</Row> : null,
      <Row>
        {() => (
          <Column size={12}>
            {() => (
              <Upload
                text={action.buttonText ?? t("Table.Actions.Import.Upload")}
                allowedTypes={action.allowedTypes}
                modelValue={files.value}
                onUpdate:modelValue={(next) => (files.value = next)}
                onChange={(formData, _files, base64) => {
                  _formData = formData;
                  _base64 = base64;
                }}
                config={{ locale: props.locale }}
                fullWidth
              />
            )}
          </Column>
        )}
      </Row>,
      action.suffixItem,
    ];

    return () => {
      // variables
      const { import: importAction, export: exportAction, create, delete: deleteAction } = props.actions;
      const labeled = (props.actions.appearance ?? "labeled") === "labeled";

      return (
        <Flex flexDirection="row" justifyContent="flex-end" alignItems="center" gap="var(--space-8)">
          {() => [
            importAction ? (
              <Popover
                title={importAction.title ?? t("Table.Actions.Import.Title")}
                message={importAction.message ?? t("Table.Actions.Import.Message")}
                onConfirm={handleImport}
                config={{ buttons: { okay: t("Table.Actions.Import.Confirm"), cancel: t("Table.Actions.Cancel") } }}
                windowBlur
              >
                {{
                  default: () => (
                    <ActionTrigger
                      name="import"
                      labeled={labeled}
                      label={importAction.text ?? t("Table.Actions.Import.Button.Text")}
                      tooltip={t("Table.Actions.Import.Button.Text")}
                    />
                  ),
                  content: () => renderImport(importAction),
                }}
              </Popover>
            ) : null,

            exportAction ? (
              <Popover
                title={exportAction.title ?? t("Table.Actions.Export.Title")}
                message={exportAction.message ?? t("Table.Actions.Export.Message")}
                content={exportAction.content}
                onConfirm={(confirm) => {
                  if (confirm) exportAction.onClick();
                }}
                config={{ buttons: { okay: t("Table.Actions.Export.Confirm"), cancel: t("Table.Actions.Cancel") } }}
                windowBlur
              >
                {() => (
                  <ActionTrigger
                    name="export"
                    labeled={labeled}
                    label={exportAction.text ?? t("Table.Actions.Export.Button.Text")}
                    tooltip={t("Table.Actions.Export.Button.Text")}
                  />
                )}
              </Popover>
            ) : null,

            create ? (
              <ActionTrigger
                name="create"
                labeled={labeled}
                label={create.text ?? t("Table.Actions.Create.Button.Text")}
                tooltip={t("Table.Actions.Create.Button.Text")}
                onClick={(event: MouseEvent) => {
                  create.onClick(event);
                  props.onCreated();
                }}
              />
            ) : null,

            deleteAction ? (
              <Popover
                title={deleteAction.title ?? t("Table.Actions.Delete.Title")}
                message={deleteAction.message ?? t("Table.Actions.Delete.Message")}
                onConfirm={(confirm) => {
                  if (confirm) deleteAction.onClick();
                }}
                config={{ buttons: { okay: t("Table.Actions.Delete.Confirm"), cancel: t("Table.Actions.Cancel") } }}
              >
                {() => (
                  <ActionTrigger
                    name="delete"
                    labeled={labeled}
                    label={deleteAction.text ?? t("Table.Actions.Delete.Button.Text")}
                    tooltip={t("Table.Actions.Delete.Button.Text")}
                  />
                )}
              </Popover>
            ) : null,
          ]}
        </Flex>
      );
    };
  },
  {
    name: "Table.ActionButtons",
    props: {
      actions: { type: Object as unknown as () => Actions, required: true },
      locale: null,
      onCreated: { type: Function as unknown as () => IProps["onCreated"], required: true },
    },
  },
);

export default ActionButtons;
