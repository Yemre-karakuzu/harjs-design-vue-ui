import { computed, onBeforeUnmount, ref, shallowRef, watch } from "vue";
import type { Ref } from "vue";
import type IProps from "./IProps";
import type ITextEditorLocale from "../../../libs/core/application/locales/text-editor/ITextEditorLocale";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import {
  ALIAS_ITEM_HEIGHT,
  ALIAS_PANEL_MIN_WIDTH,
  ALIAS_VISIBLE_COUNT,
  DEFAULT_TRIGGER_KEY,
  calculateAliasPanelPosition,
  escapeHtml,
  estimateAliasPanelHeight,
  filterAliasItems,
  getAliasWindow,
  getAvatarTone,
  getDisplayText,
  getInitials,
  getTriggerQuery,
  scrollIndexIntoView,
  splitMatchParts,
  wrapIndex,
} from "./helpers";

type Item = Record<string, unknown>;

type Options = {
  _iframe: Ref<HTMLIFrameElement | null>;
  iframeDocument: Ref<Document | null>;
  t: (key: keyof ITextEditorLocale) => string;
};

/** TextEditor'ün tetikleyici karakterle açılan öneri paneli: konum, süzme, klavye ve etiketin eklenmesi. */
const useMentions = (props: IProps, { _iframe, iframeDocument, t }: Options) => {
  // refs
  const _panel = ref<HTMLDivElement | null>(null);
  const _list = ref<HTMLDivElement | null>(null);
  // Panele tıklanınca seçim kaybolabilir; etiketin yazılacağı metin düğümü saklanır
  let _target: Node | null = null;
  let _syncFrame = 0;
  let _scrollFrame = 0;

  // states
  const caretRect = shallowRef<DOMRect | null>(null);
  const query = ref("");
  const navigationIndex = ref(0);
  const scrollTop = ref(0);
  const position = shallowRef<{ top: number; left: number; placement: "top" | "bottom" } | null>(null);
  const isReady = ref(false);

  // variables
  const triggerKey = computed(() => props.dynamicList?.triggerKey ?? DEFAULT_TRIGGER_KEY);
  const isOpen = computed(() => Boolean(props.dynamicList) && caretRect.value !== null);
  const filteredItems = computed<Item[]>(() =>
    isOpen.value
      ? filterAliasItems(
          props.dynamicList?.render?.items as Item[] | undefined,
          props.dynamicList?.render?.display,
          query.value,
        )
      : [],
  );

  // methods
  const close = () => {
    _target = null;
    caretRect.value = null;
    query.value = "";
    navigationIndex.value = 0;
    scrollTop.value = 0;
    position.value = null;
    isReady.value = false;
  };

  const insertItem = (item: Item) => {
    const doc = iframeDocument.value;
    const selection = doc?.getSelection();
    const node = selection?.anchorNode?.nodeType === Node.TEXT_NODE ? selection.anchorNode : _target;
    if (!props.dynamicList || !doc || !selection?.rangeCount || node?.nodeType !== Node.TEXT_NODE) return;

    const trigger = triggerKey.value;
    const match = getTriggerQuery(node.textContent ?? "", trigger);
    if (!match) return;

    const range = selection.getRangeAt(0).cloneRange();
    range.setStart(node, match.atIndex);
    range.setEnd(node, match.atIndex + trigger.length + match.query.length);
    selection.removeAllRanges();
    selection.addRange(range);

    // DOM'a doğrudan yazmak tarayıcının geri alma geçmişini bozar; komutla eklenir
    const tag = escapeHtml(getDisplayText(item, props.dynamicList.render.display));
    doc.execCommand(
      "insertHTML",
      false,
      `<span data-tag="${tag}" class="har-alias-token">${escapeHtml(trigger)}${tag}</span> \u200B`,
    );
    doc.body.focus();

    close();
  };

  const syncPanel = () => {
    const selection = iframeDocument.value?.getSelection();
    const node = selection?.anchorNode;

    // Var olan bir etiketin içindeyken liste açılmaz
    const isText = node?.nodeType === Node.TEXT_NODE && !node.parentElement?.dataset.tag;
    const match =
      props.dynamicList && !props.disabled && selection?.rangeCount && isText
        ? getTriggerQuery(node.textContent ?? "", triggerKey.value)
        : null;

    if (!match || !selection || !node) {
      if (isOpen.value) close();
      return;
    }

    const range = selection.getRangeAt(0).cloneRange();
    range.setStart(node, match.atIndex);
    range.collapse(true);

    _target = node;
    caretRect.value = range.getBoundingClientRect();
    if (query.value === match.query) return;

    query.value = match.query;
    navigationIndex.value = 0;
    scrollTop.value = 0;
    if (_list.value) _list.value.scrollTop = 0;
  };

  const scheduleSync = () => {
    if (!props.dynamicList || _syncFrame) return;

    _syncFrame = window.requestAnimationFrame(() => {
      _syncFrame = 0;
      syncPanel();
    });
  };

  /** Tuş panele aitse uygular ve true döner. */
  const handleKeyDown = (event: KeyboardEvent): boolean => {
    if (!isOpen.value) return false;

    const { key } = event;
    if (key === "ArrowDown" || key === "ArrowUp") {
      const next = navigationIndex.value + (key === "ArrowDown" ? 1 : -1);
      navigationIndex.value = wrapIndex(next, filteredItems.value.length);
    } else if (key === "Enter" || key === "Tab") {
      const item = filteredItems.value[navigationIndex.value];
      if (!item) return true;
      insertItem(item);
    } else if (key === "Escape") {
      close();
    } else {
      return false;
    }

    event.preventDefault();
    return true;
  };

  const handleScroll = (event: Event) => {
    const top = (event.currentTarget as HTMLElement).scrollTop;
    if (_scrollFrame) window.cancelAnimationFrame(_scrollFrame);
    _scrollFrame = window.requestAnimationFrame(() => {
      _scrollFrame = 0;
      scrollTop.value = top;
    });
  };

  const renderItem = (item: Item, index: number) => {
    // variables
    const text = getDisplayText(item, props.dynamicList?.render.display);
    const isActive = index === navigationIndex.value;

    return (
      <div
        key={`${text}-${index}`}
        id={`har-alias-option-${index}`}
        role="option"
        aria-selected={isActive}
        class={["har-alias-panel__option", isActive ? "is-active" : undefined]}
        style={{ height: `${ALIAS_ITEM_HEIGHT}px` }}
        onMouseenter={() => {
          navigationIndex.value = index;
        }}
        onMousedown={(event: MouseEvent) => {
          event.preventDefault();
          event.stopPropagation();
          insertItem(item);
        }}
      >
        <span class={["har-alias-panel__avatar", `is-${getAvatarTone(text)}`]} aria-hidden="true">
          {getInitials(text)}
        </span>
        <span class="har-alias-panel__label">
          {splitMatchParts(text, query.value).map((part, order) => (
            <span key={order} class={part.match ? "har-alias-panel__match" : undefined}>
              {part.text}
            </span>
          ))}
        </span>
      </div>
    );
  };

  const renderPanel = () => {
    if (!isOpen.value) return null;

    // variables
    const items = filteredItems.value;
    // Uzun listede yalnızca görünen satırlar çizilir
    const visible = getAliasWindow(items.length, scrollTop.value);

    return (
      <div
        ref={_panel}
        class={[
          "har-alias-panel",
          position.value?.placement === "top" ? "is-top" : "is-bottom",
          isReady.value ? "is-ready" : undefined,
        ]}
        role="listbox"
        aria-label={t("TextEditor.Mentions")}
        aria-activedescendant={items[navigationIndex.value] ? `har-alias-option-${navigationIndex.value}` : undefined}
        style={{
          top: `${position.value?.top ?? 0}px`,
          left: `${position.value?.left ?? 0}px`,
          minWidth: `${ALIAS_PANEL_MIN_WIDTH}px`,
        }}
      >
        <div class="har-alias-panel__header">
          <span class="har-alias-panel__query">
            {triggerKey.value}
            {query.value}
          </span>
          <span class="har-alias-panel__count">{items.length}</span>
        </div>

        {items.length > 0 ? (
          <div
            ref={_list}
            class="har-alias-panel__list"
            style={{ maxHeight: `${ALIAS_VISIBLE_COUNT * ALIAS_ITEM_HEIGHT}px` }}
            onScroll={handleScroll}
          >
            <div class="har-alias-panel__spacer" style={{ height: `${visible.height}px` }}>
              <div class="har-alias-panel__window" style={{ transform: `translateY(${visible.offsetTop}px)` }}>
                {items
                  .slice(visible.start, visible.end)
                  .map((item, offset) => renderItem(item, visible.start + offset))}
              </div>
            </div>
          </div>
        ) : (
          <div class="har-alias-panel__empty">{t("TextEditor.Mentions.Empty")}</div>
        )}

        <div class="har-alias-panel__hint">
          <span>↑↓ {t("TextEditor.Mentions.Navigate")}</span>
          <span>↵ {t("TextEditor.Mentions.Select")}</span>
          <span>esc {t("TextEditor.Mentions.Close")}</span>
        </div>
      </div>
    );
  };

  // effects
  // Liste sonradan kısalırsa vurgu son satırda kalır
  watch(
    () => filteredItems.value.length,
    (count) => {
      navigationIndex.value = Math.min(navigationIndex.value, Math.max(count - 1, 0));
    },
  );

  // Editörün kendi tıklamaları iframe içindedir; sayfada panel dışına basılınca kapanır
  watch(isOpen, (value, _previous, onCleanup) => {
    if (!value) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (_panel.value && event.composedPath().includes(_panel.value)) return;
      close();
    };

    document.addEventListener("mousedown", handlePointerDown);
    onCleanup(() => document.removeEventListener("mousedown", handlePointerDown));
  });

  watch(
    [navigationIndex, caretRect],
    () => {
      const list = _list.value;
      if (list) list.scrollTop = scrollIndexIntoView(list.scrollTop, navigationIndex.value, list.clientHeight);
    },
    { flush: "post" },
  );

  // Panel çizildikten sonra ölçülüp imlecin altına ya da üstüne yerleşir
  watch(
    [caretRect, () => filteredItems.value.length],
    ([caret, count], _previous, onCleanup) => {
      if (!caret || !_panel.value || !_iframe.value) return;

      const panelRect = _panel.value.getBoundingClientRect();
      const iframeRect = _iframe.value.getBoundingClientRect();
      position.value = calculateAliasPanelPosition({
        caret,
        iframe: { top: iframeRect.top, left: iframeRect.left },
        panel: {
          width: Math.max(panelRect.width, ALIAS_PANEL_MIN_WIDTH),
          height: panelRect.height || estimateAliasPanelHeight(count),
        },
        viewport: { width: window.innerWidth, height: window.innerHeight },
      });

      if (OVERLAY.PrefersReducedMotion()) {
        isReady.value = true;
        return;
      }
      onCleanup(
        OVERLAY.AfterPaint(() => {
          isReady.value = true;
        }),
      );
    },
    { flush: "post" },
  );

  onBeforeUnmount(() => {
    window.cancelAnimationFrame(_syncFrame);
    window.cancelAnimationFrame(_scrollFrame);
  });

  return { handleKeyDown, scheduleSync, renderPanel };
};

export default useMentions;
