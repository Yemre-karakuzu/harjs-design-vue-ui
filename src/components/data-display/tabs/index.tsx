import { computed, defineComponent, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { ITabsSlots } from "./IProps";
import "../../../assets/css/components/data-display/tabs/styles.css";
import Button from "../../form/button";
import { Icon } from "../../icons";
import { clampIndex, getOverflow, readStoredIndex, writeStoredIndex } from "./helpers";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ITabsLocale from "../../../libs/core/application/locales/tabs/ITabsLocale";
import TabsTR from "../../../libs/core/application/locales/tabs/tr";
import TabsEN from "../../../libs/core/application/locales/tabs/en";

/** Bu mesafeden (px) kısa hareketler sürükleme değil, tıklama sayılır. */
const DRAG_THRESHOLD = 5;

const Tabs = defineComponent(
  (props: IProps, { emit, slots }) => {
    // refs
    const _tabs = ref<HTMLDivElement | null>(null);
    const _container = ref<HTMLDivElement | null>(null);
    const _indicator = ref<HTMLSpanElement | null>(null);
    const _items: (HTMLElement | null)[] = [];
    let _hasDragged = false;
    let _stopDrag: (() => void) | undefined;

    // states
    const uncontrolled = ref(clampIndex(props.defaultValue ?? 0, props.tabs.length));
    const overflow = shallowRef({ active: false, start: false, end: false });
    const instant = ref(true);

    // hooks
    const uid = useId();
    const { t } = useTranslation<ITabsLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: TabsTR,
      en: TabsEN,
    });

    // variables
    const panelId = `${uid}-panel`;
    const isControlled = computed(() => props.modelValue !== undefined);
    const isHorizontal = computed(() => props.orientation !== "vertical");
    const currentTab = computed(() => clampIndex(props.modelValue ?? uncontrolled.value, props.tabs.length));

    // methods
    const selectTab = (index: number) => {
      const tab = props.tabs[index];
      if (!tab || tab.disabled) return;

      if (!isControlled.value) {
        uncontrolled.value = index;
        writeStoredIndex(props.name, index);
      }
      emit("update:modelValue", index);
    };

    const measureOverflow = () => {
      const container = _container.value;
      if (!container) return;

      overflow.value = isHorizontal.value
        ? getOverflow(container.scrollLeft, container.scrollWidth, container.clientWidth)
        : getOverflow(container.scrollTop, container.scrollHeight, container.clientHeight);
    };

    const scrollToTab = (index: number) => {
      const container = _container.value;
      const target = _items[index];
      if (!container || !target) return;

      if (isHorizontal.value) {
        const left = target.offsetLeft - container.offsetLeft;
        const right = left + target.offsetWidth;
        if (left < container.scrollLeft) container.scrollTo({ left, behavior: "smooth" });
        else if (right > container.scrollLeft + container.clientWidth)
          container.scrollTo({ left: right - container.clientWidth, behavior: "smooth" });
        return;
      }

      const top = target.offsetTop - container.offsetTop;
      const bottom = top + target.offsetHeight;
      if (top < container.scrollTop) container.scrollTo({ top, behavior: "smooth" });
      else if (bottom > container.scrollTop + container.clientHeight)
        container.scrollTo({ top: bottom - container.clientHeight, behavior: "smooth" });
    };

    // Caner: seçili göstergesi (underline çizgisi, segmented zemini) yeni sekmeye kayar.
    const placeIndicator = () => {
      const indicator = _indicator.value;
      if (!indicator) return;

      const target = _items[currentTab.value];
      if (!target) {
        indicator.style.opacity = "0";
        return;
      }

      const segmented = props.variant === "segmented";
      const horizontal = segmented || isHorizontal.value;
      const vertical = segmented || !isHorizontal.value;

      // Yön ya da görünüm değişince önceki eksenden kalan ölçü silinir
      indicator.style.opacity = "1";
      indicator.style.left = horizontal ? `${target.offsetLeft}px` : "";
      indicator.style.width = horizontal ? `${target.offsetWidth}px` : "";
      indicator.style.top = vertical ? `${target.offsetTop}px` : "";
      indicator.style.height = vertical ? `${target.offsetHeight}px` : "";
    };

    // Oklar seçimi değiştirmez; görünür alanı kaydırır.
    const scrollByPage = (direction: -1 | 1) => {
      const container = _container.value;
      if (!container) return;

      if (isHorizontal.value) {
        container.scrollBy({ left: direction * Math.max(container.clientWidth * 0.72, 120), behavior: "smooth" });
        return;
      }

      container.scrollBy({ top: direction * Math.max(container.clientHeight * 0.72, 80), behavior: "smooth" });
    };

    const handlePointerDown = (event: PointerEvent) => {
      const container = _container.value;
      _hasDragged = false;
      if (event.button !== 0 || !container || !overflow.value.active) return;

      const horizontal = isHorizontal.value;
      const start = horizontal ? event.pageX : event.pageY;
      const scroll = horizontal ? container.scrollLeft : container.scrollTop;

      const handleMove = (moveEvent: PointerEvent) => {
        const walk = (horizontal ? moveEvent.pageX : moveEvent.pageY) - start;
        if (Math.abs(walk) > DRAG_THRESHOLD) _hasDragged = true;
        if (horizontal) container.scrollLeft = scroll - walk;
        else container.scrollTop = scroll - walk;
      };

      _stopDrag?.();
      _stopDrag = () => {
        document.removeEventListener("pointermove", handleMove);
        document.removeEventListener("pointerup", stop);
        _stopDrag = undefined;
      };
      const stop = _stopDrag;

      document.addEventListener("pointermove", handleMove);
      document.addEventListener("pointerup", stop);
    };

    const handleTabListKeyDown = (event: KeyboardEvent) => {
      const enabled = props.tabs.flatMap((tab, index) => (tab.disabled ? [] : [index]));
      if (enabled.length === 0) return;

      const position = Math.max(0, enabled.indexOf(currentTab.value));
      const targets: Record<string, number> = {
        [isHorizontal.value ? "ArrowLeft" : "ArrowUp"]: enabled[(position - 1 + enabled.length) % enabled.length],
        [isHorizontal.value ? "ArrowRight" : "ArrowDown"]: enabled[(position + 1) % enabled.length],
        Home: enabled[0],
        End: enabled[enabled.length - 1],
      };

      const next = targets[event.key];
      if (next === undefined) return;

      event.preventDefault();
      selectTab(next);
      scrollToTab(next);
      _items[next]?.focus();
    };

    const handleTabClick = (index: number) => {
      // Listeyi sürükleyip bırakmak altta kalan sekmeyi seçmesin
      if (!_hasDragged) selectTab(index);
    };

    const handleTabKeyDown = (event: KeyboardEvent, index: number) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      selectTab(index);
    };

    // effects
    // Saklanan sekme sunucuda bilinemez; ilk render'dan sonra okunur
    onMounted(() => {
      const stored = isControlled.value ? null : readStoredIndex(props.name, props.tabs.length);
      if (stored !== null) uncontrolled.value = stored;

      placeIndicator();
      scrollToTab(currentTab.value);
      measureOverflow();

      const observer = new ResizeObserver(() => {
        measureOverflow();
        placeIndicator();
      });
      if (_container.value) observer.observe(_container.value);
      if (_tabs.value) observer.observe(_tabs.value);
      window.addEventListener("resize", measureOverflow);

      // İlk yerleşim geçişsiz yapılır; sonraki sekme değişimleri kayarak gelir
      const frame = window.requestAnimationFrame(() => {
        instant.value = false;
      });

      onBeforeUnmount(() => {
        observer.disconnect();
        window.removeEventListener("resize", measureOverflow);
        window.cancelAnimationFrame(frame);
        _stopDrag?.();
      });
    });

    // Aynı bileşen başka bir ada geçerse o adla saklanan sekmeyi aç
    watch(
      () => props.name,
      (name) => {
        const stored = isControlled.value ? null : readStoredIndex(name, props.tabs.length);
        if (stored !== null) uncontrolled.value = stored;
      },
    );

    // Seçili sekme listeden kalkınca son sekmeye geç
    watch(
      () => props.tabs.length,
      (length) => {
        if (isControlled.value || length === 0 || uncontrolled.value < length) return;
        uncontrolled.value = length - 1;
        writeStoredIndex(props.name, length - 1);
      },
    );

    watch(
      [currentTab, () => props.tabs.length, () => props.variant, () => props.orientation],
      () => {
        placeIndicator();
        scrollToTab(currentTab.value);
        measureOverflow();
      },
      { flush: "post" },
    );

    return () => {
      // variables
      const { tabs, variant = "underline", orientation = "horizontal" } = props;
      const horizontal = isHorizontal.value;
      const active = tabs[currentTab.value];
      const hasIndicator = variant === "underline" || variant === "segmented";

      const renderNav = (side: "start" | "end") => (
        <Button
          class={`nav ${side}`}
          variant="outlined"
          color="gray"
          size="sm"
          shape="circle"
          border={{ radius: "full" }}
          aria-label={
            side === "start"
              ? t(horizontal ? "Tabs.Scroll.Left" : "Tabs.Scroll.Up")
              : t(horizontal ? "Tabs.Scroll.Right" : "Tabs.Scroll.Down")
          }
          disabled={!overflow.value[side]}
          icon={{
            element:
              side === "start" ? (
                <Icon icon={horizontal ? "CaretLeft" : "ArrowUp"} size={16} />
              ) : (
                <Icon icon={horizontal ? "CaretRight" : "ArrowDown"} size={16} />
              ),
          }}
          onClick={() => scrollByPage(side === "start" ? -1 : 1)}
        />
      );

      return (
        <div class={["har-tabs", `is-${orientation}`, variant]}>
          <div ref={_tabs} class={["tabs", { "is-overflow": overflow.value.active }]}>
            {overflow.value.active ? renderNav("start") : null}
            {overflow.value.active ? renderNav("end") : null}

            <div
              ref={_container}
              class="container"
              role="tablist"
              aria-orientation={orientation}
              onScroll={measureOverflow}
              onPointerdown={handlePointerDown}
              onKeydown={handleTabListKeyDown}
            >
              {hasIndicator ? (
                <span ref={_indicator} class={["indicator", { "is-instant": instant.value }]} aria-hidden="true" />
              ) : null}
              {tabs.map((tab, index) => {
                const selected = currentTab.value === index;
                const icon = tab.icon?.element ? <span class="icon">{tab.icon.element}</span> : null;
                const iconPosition = tab.icon?.position ?? "start";

                return (
                  <div
                    key={`${tab.title}-${index}`}
                    ref={(element) => {
                      _items[index] = element as HTMLElement | null;
                    }}
                    id={`${uid}-tab-${index}`}
                    class={["item", { "is-active": selected, "is-disabled": tab.disabled }]}
                    role="tab"
                    tabindex={selected ? 0 : -1}
                    aria-selected={selected}
                    aria-controls={panelId}
                    aria-disabled={tab.disabled || undefined}
                    onClick={() => handleTabClick(index)}
                    onKeydown={(event) => handleTabKeyDown(event, index)}
                  >
                    {iconPosition === "start" ? icon : null}
                    <span class="label">{tab.title}</span>
                    {iconPosition === "end" ? icon : null}

                    {tab.config?.canBeClosed ? (
                      <Button
                        class="close"
                        variant="borderless"
                        color="gray"
                        size="xs"
                        shape="circle"
                        border={{ radius: "full" }}
                        aria-label={t("Tabs.Close", tab.title)}
                        icon={{ element: <Icon icon="X" size={12} /> }}
                        onClick={(event: PointerEvent) => {
                          event.stopPropagation();
                          emit("close", index);
                        }}
                        onKeydown={(event: KeyboardEvent) => event.stopPropagation()}
                      />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div class="content" role="tabpanel" id={panelId} aria-labelledby={`${uid}-tab-${currentTab.value}`}>
            {active ? (active.content ?? slots.default?.({ tab: active, index: currentTab.value })) : null}
          </div>
        </div>
      );
    };
  },
  {
    name: "Tabs",
    props: {
      name: { required: true },
      tabs: { type: Array, default: () => [] },
      modelValue: null,
      defaultValue: null,
      variant: { default: "underline" },
      orientation: { default: "horizontal" },
      config: null,
    },
    emits: {
      "update:modelValue": (_currentTab: number) => true,
      close: (_closeTab: number) => true,
    },
    slots: Object as SlotsType<ITabsSlots>,
  },
);

export default Tabs;
