import { Teleport, computed, defineComponent, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from "vue";
import type IProps from "./IProps";
import type { Icons } from "../../../libs/infrastructure/types";
import "../../../assets/css/components/form/text-editor/styles.css";
import Button from "../button";
import Input from "../input/Input";
import type { IInputExposed } from "../input/IProps";
import Tooltip from "../../feedback/tooltip";
import { Icon } from "../../icons";
import Utils from "../../../libs/infrastructure/shared/Utils";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import useValidationScroll from "../../../libs/core/application/hooks/useValidationScroll";
import type ITextEditorLocale from "../../../libs/core/application/locales/text-editor/ITextEditorLocale";
import TextEditorTR from "../../../libs/core/application/locales/text-editor/tr";
import TextEditorEN from "../../../libs/core/application/locales/text-editor/en";
import {
  EDITOR_DEFAULT_HEIGHT,
  EDITOR_MIN_HEIGHT,
  EDITOR_RESIZE_STEP,
  TOOL_BLOCKS,
  TOOL_COMMANDS,
  clampEditorHeight,
  escapeHtml,
  getCharacterCount,
  isEmptyHtml,
  resolveTaggedItems,
  resolveTools,
  wrapIndex,
} from "./helpers";
import type { TextEditorAction } from "./helpers";
import { applyIframeTheme, ensureSelection, getSelectedElement, getTagNames } from "./document";
import { normalizeLinkUrl, sanitizeHtml, sanitizePaste, serializeContent } from "./sanitize";
import useMentions from "./useMentions";

// Yazarken her harfte değil, duraksayınca bildirilir (ms)
const CHANGE_DELAY = 500;

const TOOLS: Record<TextEditorAction, { icon: Icons; label: keyof ITextEditorLocale; shortcut?: string }> = {
  undo: { icon: "ArrowUUpLeft", label: "TextEditor.Undo", shortcut: "Z" },
  redo: { icon: "ArrowUUpRight", label: "TextEditor.Redo" },
  heading1: { icon: "TextHOne", label: "TextEditor.Heading1" },
  heading2: { icon: "TextHTwo", label: "TextEditor.Heading2" },
  heading3: { icon: "TextHThree", label: "TextEditor.Heading3" },
  bold: { icon: "Bold", label: "TextEditor.Bold", shortcut: "B" },
  italic: { icon: "Italic", label: "TextEditor.Italic", shortcut: "I" },
  underline: { icon: "Underline", label: "TextEditor.Underline", shortcut: "U" },
  strikethrough: { icon: "Strikethrough", label: "TextEditor.Strikethrough" },
  bulletList: { icon: "BulletList", label: "TextEditor.BulletedList" },
  numberList: { icon: "NumberList", label: "TextEditor.NumberedList" },
  quote: { icon: "Quotes", label: "TextEditor.Quote" },
  alignLeft: { icon: "TextAlingLeft", label: "TextEditor.AlignLeft" },
  alignCenter: { icon: "TextAlingCenter", label: "TextEditor.AlignCenter" },
  alignRight: { icon: "TextAlingRight", label: "TextEditor.AlignRight" },
  link: { icon: "LinkSimple", label: "TextEditor.Link", shortcut: "K" },
};

type Link = { url: string; exists: boolean; invalid: boolean };

const TextEditor = defineComponent(
  (props: IProps, { emit, expose }) => {
    // refs
    const _container = ref<HTMLDivElement | null>(null);
    const _iframe = ref<HTMLIFrameElement | null>(null);
    const _toolbar = ref<HTMLDivElement | null>(null);
    const _linkInput = ref<IInputExposed | null>(null);
    let _linkRange: Range | null = null;
    let _changeTimer: ReturnType<typeof setTimeout> | undefined;
    let _observer: MutationObserver | null = null;
    let _disconnect: (() => void) | null = null;
    // Dışarıyla paylaşılan son içerik: kendi değişikliğimiz modelValue olarak dönünce editör yeniden yazılmaz
    let _lastHtml = "";

    // states
    const iframeDocument = shallowRef<Document | null>(null);
    const isFocused = ref(false);
    const editorHeight = ref<number>();
    const characterCount = ref(0);
    const activeTools = shallowRef<TextEditorAction[]>([]);
    const unavailableTools = shallowRef<TextEditorAction[]>(["undo", "redo"]);
    const focusedTool = ref<TextEditorAction | null>(null);
    const link = shallowRef<Link | null>(null);
    const tagged = shallowRef<Record<string, unknown>[]>([]);

    // hooks
    const linkErrorId = useId();
    const { t } = useTranslation<ITextEditorLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: TextEditorTR,
      en: TextEditorEN,
    });
    const mentions = useMentions(props, { _iframe, iframeDocument, t });
    useValidationScroll(_container, () => props.validation);
    expose({ focus: () => iframeDocument.value?.body.focus() });

    // variables
    const tools = computed(() => resolveTools(props.toolbar));
    const actions = computed(() => tools.value.filter((tool): tool is TextEditorAction => tool !== "divider"));
    // Araç çubuğu tek Tab durağıdır; araçlar arasında ok tuşlarıyla gezilir
    const tabStop = computed(() =>
      focusedTool.value && actions.value.includes(focusedTool.value) ? focusedTool.value : actions.value[0],
    );
    const label = computed(() => props.placeholder || t("TextEditor.Label"));
    const currentHeight = computed(() => editorHeight.value ?? props.height ?? EDITOR_DEFAULT_HEIGHT);

    // methods -> Content
    const emitChange = (doc: Document) => {
      clearTimeout(_changeTimer);
      _changeTimer = undefined;

      const content = serializeContent(doc.body);
      const html = isEmptyHtml(content) ? "" : content;
      if (html === _lastHtml) return;

      _lastHtml = html;
      emit("update:modelValue", html);
    };

    // Bekleyen değişikliği hemen yayınla: kaydet düğmesine basan kullanıcı son yazdığını kaybetmesin
    const flushChange = () => {
      if (_changeTimer !== undefined && iframeDocument.value) emitChange(iframeDocument.value);
    };

    const syncContent = (doc: Document) => {
      characterCount.value = getCharacterCount(doc.body.textContent);

      const render = props.dynamicList?.render;
      if (!render) return;
      // Etiketler içerikten okunur; böylece başlangıç değeri, geri alma ve kesme de listeye yansır
      tagged.value = resolveTaggedItems(
        getTagNames(doc),
        render.items as Record<string, unknown>[],
        render.display,
        tagged.value,
      );
    };

    // Seçili araç, imlecin bulunduğu metnin biçiminden türetilir
    const syncTools = (doc: Document) => {
      const element = getSelectedElement(doc);
      const query = (method: "queryCommandState" | "queryCommandEnabled", command: string) => {
        try {
          return doc[method](command);
        } catch {
          return false;
        }
      };

      const active = (Object.keys(TOOLS) as TextEditorAction[]).filter((tool) => {
        if (tool === "undo" || tool === "redo") return false;
        // Bağlantının kendi alt çizgisi "altı çizili" biçimi sayılmaz
        if (tool === "underline" && element?.closest("a")) return Boolean(element.closest("u"));

        const selector = tool === "link" ? "a" : TOOL_BLOCKS[tool];
        return selector ? Boolean(element?.closest(selector)) : query("queryCommandState", TOOL_COMMANDS[tool] ?? tool);
      });
      const unavailable = (["undo", "redo"] as const).filter((tool) => !query("queryCommandEnabled", tool));

      if (active.join() !== activeTools.value.join()) activeTools.value = active;
      if (unavailable.join() !== unavailableTools.value.join()) unavailableTools.value = unavailable;
    };

    const writeContent = (doc: Document) => {
      const html = props.modelValue ?? "";
      if (html === _lastHtml) return;

      clearTimeout(_changeTimer);
      _changeTimer = undefined;
      _lastHtml = html;
      doc.body.replaceChildren(...Array.from(sanitizeHtml(html).childNodes));
      // Bu yazma kullanıcı değişikliği değildir, dışarı bildirilmez
      _observer?.takeRecords();
      syncContent(doc);
      syncTools(doc);
    };

    // methods -> Link
    const openLink = () => {
      const doc = iframeDocument.value;
      if (!doc || props.disabled) return;

      ensureSelection(doc);
      const selection = doc.getSelection();
      const anchor = getSelectedElement(doc)?.closest("a");
      // Odak adres alanına geçince seçim kaybolabilir; uygulanacağı yer saklanır
      const range = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : doc.createRange();
      if (anchor) range.selectNodeContents(anchor);

      _linkRange = range;
      link.value = { url: anchor?.getAttribute("href") ?? "", exists: Boolean(anchor), invalid: false };
    };

    const closeLink = () => {
      _linkRange = null;
      link.value = null;
      iframeDocument.value?.body.focus();
    };

    const restoreLinkRange = () => {
      const doc = iframeDocument.value;
      const range = _linkRange;
      if (!doc || !range) return null;

      doc.body.focus();
      const selection = doc.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      return { doc, range };
    };

    const applyLink = () => {
      if (!link.value) return;

      const url = normalizeLinkUrl(link.value.url);
      if (!url) {
        link.value = { ...link.value, invalid: true };
        return;
      }

      const text = escapeHtml(link.value.url.trim());
      const target = restoreLinkRange();
      if (!target) return;

      if (target.range.collapsed) {
        target.doc.execCommand("insertHTML", false, `<a href="${escapeHtml(url)}">${text}</a>`);
      } else {
        target.doc.execCommand("createLink", false, url);
      }

      closeLink();
    };

    const removeLink = () => {
      restoreLinkRange()?.doc.execCommand("unlink", false);
      closeLink();
    };

    const handleLinkKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== "Escape") return;

      // Editör bir form ya da modal içindeyse form gönderilmesin, modal kapanmasın
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Enter") applyLink();
      else closeLink();
    };

    // methods -> Toolbar
    const handleTool = (tool: TextEditorAction, keepFocus: boolean) => {
      const doc = iframeDocument.value;
      if (props.disabled || !doc || unavailableTools.value.includes(tool)) return;

      if (tool === "link") {
        if (link.value) closeLink();
        else openLink();
        return;
      }

      // Fareyle tıklamada yazmaya devam edilir; klavyede odak araç çubuğunda kalır
      if (!keepFocus) doc.body.focus();
      ensureSelection(doc);

      const block = TOOL_BLOCKS[tool];
      if (block) {
        const isActive = getSelectedElement(doc)?.closest(block);
        doc.execCommand("formatBlock", false, isActive ? "<p>" : `<${block}>`);
      } else {
        doc.execCommand(TOOL_COMMANDS[tool] ?? tool, false);
      }

      syncTools(doc);
    };

    const handleToolbarKeyDown = (event: KeyboardEvent) => {
      const buttons = Array.from(_toolbar.value?.querySelectorAll<HTMLButtonElement>("button[data-tool]") ?? []);
      const current = buttons.indexOf(event.target as HTMLButtonElement);
      if (current === -1) return;

      const next = {
        ArrowRight: wrapIndex(current + 1, buttons.length),
        ArrowLeft: wrapIndex(current - 1, buttons.length),
        Home: 0,
        End: buttons.length - 1,
      }[event.key];
      if (next === undefined) return;

      event.preventDefault();
      buttons[next]?.focus();
    };

    // methods -> Editor
    const handlePaste = (event: ClipboardEvent) => {
      const html = event.clipboardData?.getData("text/html");
      // Düz metin ve görsel dosyası yapıştırmayı tarayıcı doğru yönetir
      if (!iframeDocument.value || !html || props.disabled) return;

      event.preventDefault();
      iframeDocument.value.execCommand("insertHTML", false, sanitizePaste(html));
    };

    const handleEditorKeyDown = (event: KeyboardEvent) => {
      const doc = iframeDocument.value;
      if (!doc || event.isComposing) return;

      const { key } = event;
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && key.toLowerCase() === "k") {
        // Araç gösterilmiyorsa kısayol tarayıcıya bırakılır
        if (!actions.value.includes("link")) return;
        event.preventDefault();
        openLink();
        return;
      }

      if (mentions.handleKeyDown(event)) return;

      if (key === "Enter" && !event.shiftKey) {
        const quote = getSelectedElement(doc)?.closest("blockquote");
        // Listelerdeki gibi: boş alıntı satırında Enter alıntıdan çıkar
        if (quote && isEmptyHtml(quote.innerHTML)) {
          event.preventDefault();
          doc.execCommand("formatBlock", false, "<p>");
        }
        return;
      }

      if (!props.dynamicList || (key !== "Backspace" && key !== "Delete")) return;

      const selection = doc.getSelection();
      const tag = selection?.anchorNode?.parentElement;
      // Seçili metnin silinmesini tarayıcı yönetir; etiket listesi içerikten güncellenir
      if (!selection?.isCollapsed || tag?.tagName !== "SPAN" || !tag.dataset.tag) return;

      // İmleç etiketin içindeyken tek harf değil etiketin tamamı silinir
      event.preventDefault();
      const range = doc.createRange();
      range.selectNode(tag);
      selection.removeAllRanges();
      selection.addRange(range);
      doc.execCommand("delete", false);
    };

    // methods -> Resize
    const resizeBy = (delta: number) => {
      const height = editorHeight.value ?? _iframe.value?.offsetHeight ?? currentHeight.value;
      editorHeight.value = clampEditorHeight(height + delta);
    };

    const handleMouseDown = () => {
      if (props.disabled) return;

      // iframe'in üstünden geçen fare olayları sayfaya ulaşmaz; sürükleme boyunca önüne saydam bir katman konur
      const layer = document.createElement("div");
      layer.classList.add("har-text-editor--block-item");
      _container.value?.appendChild(layer);

      const handleMove = (event: MouseEvent) => resizeBy(event.movementY);
      window.addEventListener("mousemove", handleMove);
      window.addEventListener(
        "mouseup",
        () => {
          layer.remove();
          window.removeEventListener("mousemove", handleMove);
        },
        { once: true },
      );
    };

    const handleResizeKeyDown = (event: KeyboardEvent) => {
      if (props.disabled || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;

      event.preventDefault();
      resizeBy(event.key === "ArrowDown" ? EDITOR_RESIZE_STEP : -EDITOR_RESIZE_STEP);
    };

    // methods -> Setup
    const connect = () => {
      const doc = _iframe.value?.contentDocument;
      // Firefox boş belgeyi yüklenince yeniler, iframe taşınınca da belge değişir; aynı belge ikinci kez kurulmaz
      if (!doc || doc === iframeDocument.value) return;

      _disconnect?.();
      _lastHtml = "";
      iframeDocument.value = doc;
      doc.designMode = props.disabled ? "off" : "on";
      // Enter ile açılan satırlar <div> yerine <p> olur
      doc.execCommand("defaultParagraphSeparator", false, "p");

      const observer = new MutationObserver((records) => {
        // body'nin kendi nitelikleri (aria-label vb.) içerik değildir
        if (records.every((record) => record.type === "attributes" && record.target === doc.body)) return;

        syncContent(doc);
        if (props.disabled) return;
        clearTimeout(_changeTimer);
        _changeTimer = setTimeout(() => emitChange(doc), CHANGE_DELAY);
      });
      observer.observe(doc.body, {
        childList: true,
        subtree: true,
        characterData: true,
        // Hizalama ve bağlantı adresi yalnızca nitelik değiştirir
        attributes: true,
      });
      _observer = observer;

      const listeners = new AbortController();
      const options = { signal: listeners.signal };
      const handleSelection = () => {
        mentions.scheduleSync();
        syncTools(doc);
      };

      doc.addEventListener("selectionchange", handleSelection, options);
      doc.body.addEventListener("input", handleSelection, options);
      doc.body.addEventListener("keydown", handleEditorKeyDown, options);
      doc.body.addEventListener("paste", handlePaste, options);
      doc.body.addEventListener(
        "focus",
        () => {
          isFocused.value = true;
        },
        options,
      );
      doc.body.addEventListener(
        "blur",
        () => {
          isFocused.value = false;
          flushChange();
        },
        options,
      );

      _disconnect = () => {
        observer.disconnect();
        listeners.abort();
      };

      writeContent(doc);
    };

    const renderTool = (tool: TextEditorAction) => {
      // variables
      const { icon, label: labelKey, shortcut } = TOOLS[tool];
      const isHistory = tool === "undo" || tool === "redo";
      const isActive = activeTools.value.includes(tool) || (tool === "link" && link.value !== null);
      const toolLabel = t(labelKey);

      return (
        <Tooltip key={tool} text={shortcut ? `${toolLabel} (${Utils.GetOSShortCutIcons()} + ${shortcut})` : toolLabel}>
          {() => (
            <Button
              type="button"
              variant="borderless"
              color="gray"
              size="sm"
              shape="square"
              data-tool={tool}
              tabindex={!props.disabled && tool === tabStop.value ? 0 : -1}
              aria-label={toolLabel}
              aria-pressed={isHistory ? undefined : isActive}
              aria-disabled={props.disabled || unavailableTools.value.includes(tool) || undefined}
              class={isActive ? "is-active" : undefined}
              icon={{ element: <Icon icon={icon} fill="currentColor" /> }}
              onFocus={() => {
                focusedTool.value = tool;
              }}
              onMousedown={(event: MouseEvent) => event.preventDefault()}
              // detail, klavyeyle tetiklenen tıklamada 0'dır
              onClick={(event: MouseEvent) => handleTool(tool, event.detail === 0)}
            />
          )}
        </Tooltip>
      );
    };

    const renderToolbar = () => (
      <div
        ref={_toolbar}
        class="toolbar"
        role="toolbar"
        aria-label={t("TextEditor.Toolbar")}
        aria-disabled={props.disabled || undefined}
        onKeydown={handleToolbarKeyDown}
      >
        {tools.value.map((tool, index) =>
          tool === "divider" ? (
            <span key={`divider-${tools.value[index - 1]}`} class="divider" aria-hidden="true" />
          ) : (
            renderTool(tool)
          ),
        )}
      </div>
    );

    const renderLinkBar = ({ url, exists, invalid }: Link) => (
      <div class="link-bar" role="group" aria-label={t("TextEditor.Link")}>
        <div class="link-input">
          <Input
            ref={_linkInput}
            size="sm"
            placeholder={t("TextEditor.Link.Url")}
            aria-label={t("TextEditor.Link.Url")}
            aria-invalid={invalid}
            aria-describedby={invalid ? linkErrorId : undefined}
            color={invalid ? "red" : "gray"}
            modelValue={url}
            onUpdate:modelValue={(value: string) => {
              link.value = { url: value, exists, invalid: false };
            }}
            onKeydown={handleLinkKeyDown}
          />
        </div>
        <Button type="button" size="sm" onClick={applyLink}>
          {() => t("TextEditor.Link.Apply")}
        </Button>
        {exists ? (
          <Button type="button" size="sm" variant="borderless" color="red" onClick={removeLink}>
            {() => t("TextEditor.Link.Remove")}
          </Button>
        ) : null}
        <Button type="button" size="sm" variant="borderless" color="gray" onClick={closeLink}>
          {() => t("TextEditor.Link.Cancel")}
        </Button>
        {invalid ? (
          <span id={linkErrorId} class="har-validation-text" role="alert">
            {t("TextEditor.Link.Invalid")}
          </span>
        ) : null}
      </div>
    );

    const renderCounter = () => {
      // variables
      const counter = props.config?.counter;
      const max = typeof counter === "object" ? counter.max : undefined;
      const count = characterCount.value;

      if (!counter) return null;

      return (
        <div class={["counter", max !== undefined && count > max ? "is-over" : undefined]}>
          {max === undefined ? t("TextEditor.Counter", count) : t("TextEditor.Counter.Max", count, max)}
        </div>
      );
    };

    // effects
    onMounted(connect);

    onBeforeUnmount(() => {
      flushChange();
      _disconnect?.();
    });

    // Dışarıdan gelen değeri editöre yazar; kendi yayınladığımız içerik için çalışmaz
    watch(
      () => props.modelValue,
      () => {
        if (iframeDocument.value) writeContent(iframeDocument.value);
      },
    );

    watch(
      () => props.disabled,
      (disabled) => {
        if (iframeDocument.value) iframeDocument.value.designMode = disabled ? "off" : "on";
        if (disabled) link.value = null;
      },
    );

    // iframe içinden dışarıdaki etikete id ile bağlanılamaz; ad ve hata metni doğrudan yazılır
    watch(
      [iframeDocument, label, () => props.disabled, () => props.validation?.text],
      ([doc, name, disabled, error]) => {
        if (!doc) return;

        const { body, documentElement } = doc;
        documentElement.lang = document.documentElement.lang;
        body.setAttribute("role", "textbox");
        body.setAttribute("aria-multiline", "true");
        body.setAttribute("aria-label", name);
        body.setAttribute("aria-disabled", String(Boolean(disabled)));
        body.setAttribute("aria-invalid", String(Boolean(error)));
        if (error) body.setAttribute("aria-description", error);
        else body.removeAttribute("aria-description");
      },
    );

    // Öneri listesi sonradan yüklenirse içerikteki etiketler öğelerle eşleşir
    watch(
      () => props.dynamicList?.render?.items,
      () => {
        if (iframeDocument.value) syncContent(iframeDocument.value);
      },
    );

    watch(tagged, (items) => emit("tagged", items as never));

    // Bağlantı alanı açılınca doğrudan adres yazılabilsin
    watch(
      () => link.value !== null,
      (isOpen) => {
        if (isOpen) _linkInput.value?.focus();
      },
      { flush: "post" },
    );

    // Tema değişince token değerleri iframe'e yeniden kopyalanır
    watch([iframeDocument, () => props.dynamicList?.color], ([doc, color], _previous, onCleanup) => {
      if (!doc) return;

      const applyTheme = () => applyIframeTheme(doc, color);
      const observer = new MutationObserver(applyTheme);
      const media = window.matchMedia("(prefers-color-scheme: dark)");

      applyTheme();
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
      media.addEventListener("change", applyTheme);
      onCleanup(() => {
        observer.disconnect();
        media.removeEventListener("change", applyTheme);
      });
    });

    return () => {
      // variables
      const { placeholder, validation, disabled } = props;

      // refs
      const _wrapperClassName = [
        "har-text-editor-wrapper",
        ...Utils.GetClassName(props.variant, undefined, validation?.text ? "red" : props.color, props.border),
        disabled ? "disabled" : undefined,
      ];

      return (
        <div ref={_container} class={_wrapperClassName}>
          <div class="har-text-editor">
            {placeholder ? (
              <label onClick={() => iframeDocument.value?.body.focus()}>
                {validation ? "* " : null}
                {placeholder}
              </label>
            ) : null}

            <div class="field">
              {actions.value.length > 0 ? renderToolbar() : null}
              {link.value ? renderLinkBar(link.value) : null}

              <iframe
                ref={_iframe}
                class={{ focused: isFocused.value }}
                name={props.name}
                title={label.value}
                height={props.height}
                style={editorHeight.value === undefined ? undefined : { height: `${editorHeight.value}px` }}
                onLoad={connect}
              />

              {renderCounter()}

              <div
                class="resize"
                role="separator"
                aria-orientation="horizontal"
                aria-label={t("TextEditor.Resize")}
                aria-valuemin={EDITOR_MIN_HEIGHT}
                aria-valuenow={currentHeight.value}
                tabindex={disabled ? -1 : 0}
                onMousedown={handleMouseDown}
                onKeydown={handleResizeKeyDown}
              />
            </div>

            {validation?.text ? <span class="har-validation-text">{validation.text}</span> : null}
          </div>

          {iframeDocument.value ? <Teleport to="body">{mentions.renderPanel()}</Teleport> : null}
        </div>
      );
    };
  },
  {
    name: "TextEditor",
    props: {
      name: null,
      modelValue: null,
      dynamicList: null,
      placeholder: null,
      height: null,
      toolbar: { default: true },
      variant: { default: "outlined" },
      color: { default: "gray" },
      border: { default: () => ({ radius: "4" as const }) },
      validation: null,
      disabled: Boolean,
      config: null,
    },
    emits: {
      "update:modelValue": (_value: string) => true,
      tagged: (_tagged: never) => true,
    },
  },
);

export default TextEditor;
