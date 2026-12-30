import {
  Fragment,
  Text,
  cloneVNode,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  provide,
  ref,
  shallowRef,
  useId,
} from "vue";
import type { SlotsType, VNode } from "vue";
import type IProps from "./IProps";
import type { ISplitterPanelConfig } from "./IProps";
import "../../../assets/css/components/layout/splitter/styles.css";
import Handle from "./Handle";
import Panel from "./Panel";
import { SplitterContext } from "./context";
import {
  getHandleRange,
  isAbsolute,
  isCollapsedAt,
  isSameSize,
  moveHandle,
  resolvePanels,
  setPanelSize,
  toPercent,
  toSize,
} from "./helpers";
import type { SplitterMetrics, SplitterPanelState, SplitterSize } from "./helpers";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import Utils from "../../../libs/infrastructure/shared/Utils";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";
import type ISplitterLocale from "../../../libs/core/application/locales/splitter/ISplitterLocale";
import SplitterTR from "../../../libs/core/application/locales/splitter/tr";
import SplitterEN from "../../../libs/core/application/locales/splitter/en";

/** Etkileşim anında ölçülen durum; sürükleme boyunca başlangıçtaki hali kullanılır. */
interface ISnapshot {
  panels: SplitterPanelState[];
  /** Pikselle ölçülen, yani alan değişince ölçüsünü koruyan paneller. */
  absolute: boolean[];
  metrics?: SplitterMetrics;
}

interface IDrag extends ISnapshot {
  handle: number;
  pointerId: number;
  start: number;
  direction: 1 | -1;
  sizes: number[];
  moved: boolean;
}

/** Slot'tan okunan paneller ve ölçüleri; her render'da yenilenir, olay işleyicileri buradan okur. */
interface IView {
  elements: VNode[];
  keys: string[];
  configs: ISplitterPanelConfig[];
  defaults: (SplitterSize | undefined)[];
  values: (SplitterSize | undefined)[];
  panels: SplitterPanelState[];
  needsMetrics: boolean;
}

const SHIFT_MULTIPLIER = 10;

// v-if ile gizlenen çocuklar atlanır ama sıradaki yerlerini korur; böylece bir panel gizlenip gösterildiğinde
// diğerlerinin anahtarı, dolayısıyla ölçüsü karışmaz.
const collectPanels = (nodes: VNode[] = [], prefix = ""): VNode[] =>
  nodes.flatMap((node, index) => {
    const key = `${prefix}${node.key === null ? index : `$${String(node.key)}`}`;
    if (node.type === Fragment) {
      return collectPanels(Array.isArray(node.children) ? (node.children as VNode[]) : [], `${key}/`);
    }
    if (node.type === Text || SLOTS.IsEmpty([node])) return [];

    return node.type === Panel ? cloneVNode(node, { key }) : <Panel key={key}>{() => node}</Panel>;
  });

const isSameList = <T,>(a: T[], b: T[]) => a.length === b.length && a.every((value, index) => value === b[index]);

const SplitterBase = defineComponent(
  (props: IProps, { emit, slots }) => {
    // refs
    const _root = ref<HTMLDivElement | null>(null);
    // Daraltılan panelin açılınca döneceği ölçü
    const _expanded = new Map<string, SplitterSize>();
    let _drag: IDrag | null = null;
    let _view: IView = {
      elements: [],
      keys: [],
      configs: [],
      defaults: [],
      values: [],
      panels: [],
      needsMetrics: false,
    };
    let _measured = "";
    let _count = 0;

    // states
    const uncontrolled = shallowRef<ReadonlyMap<string, SplitterSize>>(new Map());
    const metrics = shallowRef<SplitterMetrics>();
    const activeHandle = ref<number | null>(null);
    // useSplitter ile okunan değerler
    const currentSizes = shallowRef<SplitterSize[]>([]);
    const currentCollapsed = shallowRef<boolean[]>([]);

    // hooks
    const id = useId();
    const { t } = useTranslation<ISplitterLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: SplitterTR,
      en: SplitterEN,
    });

    // methods
    const isHorizontal = () => props.orientation !== "vertical";

    const readView = (): IView => {
      const elements = collectPanels(slots.default?.());
      const keys = elements.map((element) => String(element.key));
      const configs = elements.map((element) => (element.props?.config as ISplitterPanelConfig | undefined) ?? {});
      const defaults = configs.map((config) => config.defaultSize);
      const values = keys.map(
        (key, index) => (props.sizes ? props.sizes[index] : uncontrolled.value.get(key)) ?? defaults[index],
      );

      return {
        elements,
        keys,
        configs,
        defaults,
        values,
        panels: resolvePanels(configs, values, metrics.value),
        // Yalnız yüzde kullanılıyorsa ölçüm gerekmez, kapsayıcı değişince yeniden render edilmez
        needsMetrics: [
          ...values,
          ...configs.flatMap((config) => [config.minSize, config.maxSize, config.collapsedSize]),
        ].some(isAbsolute),
      };
    };

    // Daraltılmış panelin birimi `collapsedSize` değerinden değil, açık halinden okunur
    const getAbsolute = ({ keys, defaults, values }: IView, panels: SplitterPanelState[]) =>
      panels.map((panel, index) =>
        isAbsolute(panel.collapsed ? (_expanded.get(keys[index]) ?? defaults[index]) : values[index]),
      );

    const measure = (): SplitterMetrics | undefined => {
      const root = _root.value;
      if (!root) return undefined;

      const available = Array.from(root.children)
        .filter((element) => element.classList.contains("panel"))
        .reduce((total, element) => {
          const rect = element.getBoundingClientRect();
          return total + (isHorizontal() ? rect.width : rect.height);
        }, 0);
      // Gizli bir kapsayıcıda (ör. kapalı sekme) ölçü yoktur
      if (available <= 0) return undefined;

      return {
        available: Math.round(available * 100) / 100,
        rem: parseFloat(getComputedStyle(document.documentElement).fontSize) || 16,
        vw: window.innerWidth,
        vh: window.innerHeight,
      };
    };

    const updateMetrics = () => {
      if (!_view.needsMetrics) return;

      const next = measure();
      const previous = metrics.value;
      if (!next) return;
      if (
        previous?.available === next.available &&
        previous.rem === next.rem &&
        previous.vw === next.vw &&
        previous.vh === next.vh
      ) {
        return;
      }
      metrics.value = next;
    };

    const takeSnapshot = (): ISnapshot => {
      const measured = measure();
      const panels = resolvePanels(_view.configs, _view.values, measured);
      return { panels, absolute: getAbsolute(_view, panels), metrics: measured };
    };

    const toValues = (next: number[], snapshot: ISnapshot): SplitterSize[] =>
      next.map((size, index) =>
        isCollapsedAt(snapshot.panels[index], size)
          ? (_view.configs[index].collapsedSize ?? 0)
          : toSize(size, snapshot.absolute[index], snapshot.metrics),
      );

    const commit = (previous: number[], next: number[], snapshot: ISnapshot) => {
      const { keys, elements } = _view;
      const nextValues = toValues(next, snapshot);
      const changes = snapshot.panels.flatMap((panel, index) => {
        const before = isCollapsedAt(panel, previous[index]);
        const after = isCollapsedAt(panel, next[index]);
        if (after && !panel.collapsed)
          _expanded.set(keys[index], toSize(panel.size, snapshot.absolute[index], snapshot.metrics));
        return before === after ? [] : [{ index, collapsed: after }];
      });

      if (!props.sizes) {
        const merged = new Map(uncontrolled.value);
        nextValues.forEach((value, index) => merged.set(keys[index], value));
        uncontrolled.value = merged;
      }
      emit("update:sizes", nextValues);
      changes.forEach(({ index, collapsed }) => {
        const listener = elements[index].props?.onCollapse as
          ((collapsed: boolean) => void) | ((collapsed: boolean) => void)[] | undefined;
        [listener ?? []].flat().forEach((handler) => handler(collapsed));
      });
    };

    /** Sürükleme dışındaki değişiklikler tek adımda başlar ve biter. */
    const applyOnce = (snapshot: ISnapshot, next: number[]) => {
      const current = snapshot.panels.map((panel) => panel.size);
      if (next.every((size, index) => isSameSize(size, current[index]))) return;

      emit("resizeStart", toValues(current, snapshot));
      commit(current, next, snapshot);
      emit("resizeEnd", toValues(next, snapshot));
    };

    const collapse = (index: number) => {
      const snapshot = takeSnapshot();
      const panel = snapshot.panels[index];
      if (!panel?.collapsible || panel.collapsed) return;

      applyOnce(snapshot, setPanelSize(snapshot.panels, index, panel.collapsedSize));
    };

    const expand = (index: number) => {
      const snapshot = takeSnapshot();
      const panel = snapshot.panels[index];
      if (!panel?.collapsed) return;

      const previous = toPercent(_expanded.get(_view.keys[index]) ?? _view.defaults[index], snapshot.metrics);
      const target =
        previous !== undefined && !isCollapsedAt(panel, previous) ? previous : 100 / snapshot.panels.length;
      applyOnce(snapshot, setPanelSize(snapshot.panels, index, Math.min(panel.max, Math.max(panel.min, target))));
    };

    const toggle = (index: number) => {
      if (_view.panels[index]?.collapsed) expand(index);
      else collapse(index);
    };

    const reset = () => {
      const snapshot = takeSnapshot();
      const target = resolvePanels(_view.configs, _view.defaults, snapshot.metrics);

      _expanded.clear();
      applyOnce(
        { ...snapshot, absolute: _view.defaults.map(isAbsolute) },
        target.map((panel) => panel.size),
      );
    };

    const isHandleDisabled = (handle: number) =>
      Boolean(props.disabled) || _view.panels[handle].locked || _view.panels[handle + 1].locked;

    const getDirection = (): 1 | -1 =>
      isHorizontal() && _root.value && getComputedStyle(_root.value).direction === "rtl" ? -1 : 1;

    const handlePointerDown = (event: PointerEvent, handle: number) => {
      if (event.button !== 0 || _drag || isHandleDisabled(handle)) return;

      const snapshot = takeSnapshot();
      if (!snapshot.metrics) return;

      // İşaretçi tutamağın ya da bir iframe'in üstüne geçse de olaylar buraya gelmeye devam eder
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      _drag = {
        ...snapshot,
        handle,
        pointerId: event.pointerId,
        start: isHorizontal() ? event.clientX : event.clientY,
        direction: getDirection(),
        sizes: snapshot.panels.map((panel) => panel.size),
        moved: false,
      };
      activeHandle.value = handle;
    };

    const handlePointerMove = (event: PointerEvent) => {
      const drag = _drag;
      // Sürüklerken panel eklenir ya da kaldırılırsa başlangıç ölçüleri geçersiz kalır
      if (!drag?.metrics || drag.pointerId !== event.pointerId || drag.panels.length !== _view.panels.length) return;

      const distance = ((isHorizontal() ? event.clientX : event.clientY) - drag.start) * drag.direction;
      const next = moveHandle(drag.panels, drag.handle, (distance / drag.metrics.available) * 100, true);
      if (next.every((size, index) => isSameSize(size, drag.sizes[index]))) return;

      if (!drag.moved) emit("resizeStart", toValues(drag.sizes, drag));
      commit(drag.sizes, next, drag);
      drag.sizes = next;
      drag.moved = true;
    };

    const handlePointerEnd = (event: PointerEvent) => {
      const drag = _drag;
      if (!drag || drag.pointerId !== event.pointerId) return;

      _drag = null;
      activeHandle.value = null;
      if (drag.moved && drag.panels.length === _view.panels.length) emit("resizeEnd", toValues(drag.sizes, drag));
    };

    const handleKeyDown = (event: KeyboardEvent, handle: number) => {
      if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
      if (_drag || isHandleDisabled(handle)) return;

      const horizontal = isHorizontal();
      const snapshot = takeSnapshot();
      const range = getHandleRange(snapshot.panels, handle);
      const { size } = snapshot.panels[handle];
      const step =
        (toPercent(props.config?.keyboardStep ?? 1, snapshot.metrics) ?? 1) * (event.shiftKey ? SHIFT_MULTIPLIER : 1);

      switch (event.key) {
        case horizontal ? "ArrowLeft" : "ArrowUp":
          applyOnce(snapshot, moveHandle(snapshot.panels, handle, -step * getDirection(), false));
          break;
        case horizontal ? "ArrowRight" : "ArrowDown":
          applyOnce(snapshot, moveHandle(snapshot.panels, handle, step * getDirection(), false));
          break;
        case "Home":
          applyOnce(snapshot, moveHandle(snapshot.panels, handle, range.min - size, true));
          break;
        case "End":
          applyOnce(snapshot, moveHandle(snapshot.panels, handle, range.max - size, false));
          break;
        case "Enter":
          if (_view.panels[handle].collapsible) toggle(handle);
          else if (_view.panels[handle + 1].collapsible) toggle(handle + 1);
          else return;
          break;
        default:
          return;
      }

      event.preventDefault();
    };

    const getHandleLabel = (handle: number) => {
      const label = props.config?.texts?.handle;
      if (typeof label === "function") return label(handle);
      return label ?? t("Splitter.Handle", handle + 1);
    };

    const getPanelFlex = ({ values, panels, needsMetrics }: IView, index: number): string => {
      const value = values[index];
      // Ölçümden önce (SSR) sabit birimler doğrudan CSS'e yazılır ki ilk görünüm kaymasın
      if (needsMetrics && !metrics.value) {
        if (value === undefined) return "1 1 0%";
        if (isAbsolute(value)) return `0 1 ${value}`;
        if (values.some((entry) => entry === undefined)) return `0 1 ${toPercent(value)}%`;
      }
      return `${panels[index].size} 1 0%`;
    };

    const syncContext = ({ panels, configs }: IView, absolute: boolean[]) => {
      const sizes = panels.map((panel, index) =>
        panel.collapsed ? (configs[index].collapsedSize ?? 0) : toSize(panel.size, absolute[index], metrics.value),
      );
      const collapsed = panels.map((panel) => panel.collapsed);

      // Değer değişmediyse useSplitter kullanan bileşenler yeniden render edilmez
      if (!isSameList(sizes, currentSizes.value)) currentSizes.value = sizes;
      if (!isSameList(collapsed, currentCollapsed.value)) currentCollapsed.value = collapsed;
    };

    // Sabit birimli ölçüler kullanılabilir alana göre yüzdeye çevrilir; yalnız yön ya da panel sayısı değişince
    // yeniden ölçülür, kapsayıcının değişimini ResizeObserver bildirir
    const syncLayout = () => {
      const count = _view.elements.length;
      const key = `${_view.needsMetrics}:${isHorizontal()}:${count}`;
      if (key !== _measured) {
        _measured = key;
        updateMetrics();
      }

      // Sürüklenen tutamak DOM'dan kalkarsa bırakma olayı gelmez; sürükleme burada sonlanır
      if (count !== _count) {
        _count = count;
        _drag = null;
        activeHandle.value = null;
      }
    };

    provide(SplitterContext, {
      sizes: currentSizes,
      collapsed: currentCollapsed,
      collapse,
      expand,
      toggle,
      reset,
    });

    // effects
    onMounted(() => {
      syncLayout();

      const observer = new ResizeObserver(updateMetrics);
      if (_root.value) observer.observe(_root.value);
      onBeforeUnmount(() => observer.disconnect());
    });

    onUpdated(syncLayout);

    return () => {
      // variables
      const { variant, color, border, orientation, disabled, config } = props;
      const horizontal = isHorizontal();
      const view = readView();
      const { elements, panels } = view;
      _view = view;
      syncContext(view, getAbsolute(view, panels));

      // refs
      const _splitterClassName = [
        "har-splitter",
        ...Utils.GetClassName(variant, undefined, color, border),
        `is-${orientation}`,
        { "is-dragging": activeHandle.value !== null, "is-disabled": disabled },
      ];

      return (
        <div ref={_root} class={_splitterClassName}>
          {elements.map((element, index) => {
            const panel = panels[index];
            const panelId = (element.props?.id as string | undefined) ?? `${id}-panel-${index}`;
            const range = index < elements.length - 1 ? getHandleRange(panels, index) : undefined;

            return (
              <Fragment key={element.key as string}>
                {cloneVNode(element, {
                  id: panelId,
                  class: { "is-collapsed": panel.collapsed, "is-hidden": panel.size <= 0 },
                  style: { flex: getPanelFlex(view, index) },
                })}
                {range ? (
                  <Handle
                    config={config?.handle}
                    active={activeHandle.value === index}
                    disabled={isHandleDisabled(index)}
                    aria-label={getHandleLabel(index)}
                    aria-controls={panelId}
                    aria-orientation={horizontal ? "vertical" : "horizontal"}
                    aria-valuenow={Math.round(panel.size)}
                    aria-valuemin={Math.round(range.min)}
                    aria-valuemax={Math.round(range.max)}
                    onPointerdown={(event: PointerEvent) => handlePointerDown(event, index)}
                    onPointermove={handlePointerMove}
                    onLostpointercapture={handlePointerEnd}
                    onKeydown={(event: KeyboardEvent) => handleKeyDown(event, index)}
                    onDblclick={config?.resetOnDoubleClick && !isHandleDisabled(index) ? reset : undefined}
                  />
                ) : null}
              </Fragment>
            );
          })}
        </div>
      );
    };
  },
  {
    name: "Splitter",
    props: {
      variant: { default: "outlined" },
      color: { default: "primary" },
      border: { default: () => ({ radius: "8" as const }) },
      orientation: { default: "horizontal" },
      disabled: Boolean,
      sizes: null,
      config: null,
    },
    emits: {
      "update:sizes": (_sizes: SplitterSize[]) => true,
      resizeStart: (_sizes: SplitterSize[]) => true,
      resizeEnd: (_sizes: SplitterSize[]) => true,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default SplitterBase;
