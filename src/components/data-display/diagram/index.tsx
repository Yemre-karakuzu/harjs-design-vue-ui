import { computed, defineComponent, onBeforeUnmount, onMounted, onUpdated, ref, shallowRef, watch } from "vue";
import type { CSSProperties, SlotsType } from "vue";
import type IProps from "./IProps";
import type { IDiagramSlots } from "./IProps";
import type { Endpoint, LinkDrag, PortSide, Position } from "./types";
import "../../../assets/css/components/data-display/diagram/styles.css";
import type { EdgeData, NodeData } from "../../../libs/infrastructure/types";
import GridSystem from "../../layout/grid-system";
import Button from "../../form/button";
import Tooltip from "../../feedback/tooltip";
import { Icon } from "../../icons";
import {
  buildCurvePath,
  edgesKey,
  isDuplicateEdge,
  NEW_NODE_SIZE,
  nodesKey,
  portCenter,
  portFromApproach,
  positionForNewNode,
  resolveInteraction,
  sameEndpoint,
} from "./helpers";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IDiagramLocale from "../../../libs/core/application/locales/diagram/IDiagramLocale";
import DiagramTR from "../../../libs/core/application/locales/diagram/tr";
import DiagramEN from "../../../libs/core/application/locales/diagram/en";

const PORTS: PortSide[] = ["top", "right", "bottom", "left"];
const SNAP_THRESHOLD = 36;
const LINK_THRESHOLD = 12;
const CLICK_THRESHOLD = 5;
const ZOOM_INTENSITY = 0.1;
const MAX_SCALE = 4;
const MIN_SCALE = 0.1;

const { Box } = GridSystem;

const portKey = (id: string | number, port: PortSide) => `${id}:${port}`;

const Diagram = defineComponent(
  (props: IProps, { emit, slots }) => {
    // refs
    const _diagram = ref<HTMLDivElement | null>(null);
    const _content = ref<HTMLDivElement | null>(null);
    const _nodesWrapper = ref<HTMLDivElement | null>(null);
    const _tempPath = ref<SVGPathElement | null>(null);
    const _nodeElements = new Map<string, HTMLElement>();
    const _portElements = new Map<string, HTMLElement>();
    const _edgeGroups = new Map<string, SVGGElement>();
    // Sürükleme sırasında konumlar buradan okunur; her piksel için yeniden render yapılmaz
    const _positions = new Map<string, Position>();
    // Boş alana bırakılarak eklenen düğümler yer tutucu görünümüyle çizilir
    const _placeholders = new Set<string | number>();
    let _frame: number | null = null;
    let _targetPort: string | null = null;
    let _nodesKey = nodesKey(props.nodes);
    let _edgesKey = edgesKey(props.edges);
    // refs -> Pan / Zoom
    let _pan: Position = { x: 0, y: 0 };
    let _panStart: Position | null = null;
    let _scale = 1;
    // refs -> Drag
    let _dragged: { id: string | number; mouse: Position; origin: Position; moved: boolean } | null = null;
    // refs -> Drawing
    let _link: LinkDrag | null = null;
    let _linkGrab: Position | null = null;
    let _linkCursor: Position | null = null;

    // states
    const nodes = shallowRef<NodeData[]>(props.nodes);
    const edges = shallowRef<EdgeData[]>(props.edges);
    const scaleLabel = ref(100);
    const drawing = ref(false);
    const reconnectId = ref<string | number | null>(null);

    // hooks
    const { t } = useTranslation<IDiagramLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: { ...DiagramTR },
      en: { ...DiagramEN },
    });

    // variables
    const interaction = computed(() => resolveInteraction(props.config));

    // methods
    const register = <T extends Element>(map: Map<string, T>, key: string, element: unknown) => {
      if (element) map.set(key, element as T);
      else map.delete(key);
    };

    const syncPositions = () => {
      _positions.clear();
      nodes.value.forEach((node) => _positions.set(String(node.id), { ...node.position }));
    };

    const commitNodes = (next: NodeData[]) => {
      nodes.value = next;
      syncPositions();
      emit("update:nodes", next);
    };

    const commitEdges = (next: EdgeData[]) => {
      edges.value = next;
      emit("update:edges", next);
    };

    const applyViewTransform = () => {
      if (!_nodesWrapper.value || !_content.value) return;

      _nodesWrapper.value.style.transform = `translate(${_pan.x}px, ${_pan.y}px) scale(${_scale})`;
      _content.value.style.backgroundPosition = `${_pan.x}px ${_pan.y}px`;
      scaleLabel.value = Math.round(_scale * 100);
    };

    const getPortCenter = ({ id, port }: Endpoint): Position | null => {
      const position = _positions.get(String(id));
      if (!position) return null;

      const element = _nodeElements.get(String(id));
      return portCenter(
        position,
        {
          width: element?.offsetWidth || NEW_NODE_SIZE.width,
          height: element?.offsetHeight || NEW_NODE_SIZE.height,
        },
        port,
      );
    };

    const paintEdges = () => {
      edges.value.forEach((edge) => {
        const from = getPortCenter(edge.from);
        const to = getPortCenter(edge.to);
        const path = from && to ? buildCurvePath(from, edge.from.port, to, edge.to.port) : "";

        _edgeGroups
          .get(String(edge.id))
          ?.querySelectorAll("path")
          .forEach((element) => element.setAttribute("d", path));
      });
    };

    const clientToContent = (event: PointerEvent): Position => {
      const rect = _diagram.value!.getBoundingClientRect();

      return {
        x: (event.clientX - rect.left - _pan.x) / _scale,
        y: (event.clientY - rect.top - _pan.y) / _scale,
      };
    };

    const getClosestPort = (position: Position, ignore: Endpoint): Endpoint | null => {
      let best: Endpoint | null = null;
      let bestDistance = SNAP_THRESHOLD;

      for (const { id } of nodes.value) {
        for (const port of PORTS) {
          if (sameEndpoint({ id, port }, ignore)) continue;

          const center = getPortCenter({ id, port });
          if (!center) continue;

          const distance = Math.hypot(position.x - center.x, position.y - center.y);
          if (distance > bestDistance || (best && distance === bestDistance)) continue;

          best = { id, port };
          bestDistance = distance;
        }
      }

      return best;
    };

    const markTargetPort = (target: Endpoint | null) => {
      const next = target ? portKey(target.id, target.port) : null;
      if (_targetPort === next) return;

      if (_targetPort) _portElements.get(_targetPort)?.classList.remove("is-target");
      if (next) _portElements.get(next)?.classList.add("is-target");
      _targetPort = next;
    };

    const paintTempPath = (from: Position, fromPort: PortSide, to: Position) =>
      _tempPath.value?.setAttribute("d", buildCurvePath(from, fromPort, to, portFromApproach(from, to)));

    const capturePointer = (event: PointerEvent) => _diagram.value?.setPointerCapture(event.pointerId);

    // methods -> Zoom
    const zoomAround = (delta: number, point: Position) => {
      const next = Math.max(MIN_SCALE, Math.min(MAX_SCALE, _scale + delta));
      if (next === _scale) return;

      // İşaret edilen nokta yakınlaştırma sırasında yerinde kalır
      _pan = {
        x: point.x - ((point.x - _pan.x) / _scale) * next,
        y: point.y - ((point.y - _pan.y) / _scale) * next,
      };
      _scale = next;
      applyViewTransform();
    };

    const handleZoom = (delta: number) => {
      const rect = _content.value?.getBoundingClientRect();
      if (rect) zoomAround(delta, { x: rect.width / 2, y: rect.height / 2 });
    };

    const handleZoomReset = () => {
      _scale = 1;
      _pan = { x: 0, y: 0 };
      applyViewTransform();
    };

    const handleWheel = (event: WheelEvent) => {
      const rect = _content.value?.getBoundingClientRect();
      if (!rect) return;

      event.preventDefault();
      zoomAround(event.deltaY > 0 ? -ZOOM_INTENSITY : ZOOM_INTENSITY, {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
    };

    // methods -> Pointer
    const handlePanStart = (event: PointerEvent) => {
      if (event.button !== 0 || _dragged || _link) return;
      if ((event.target as Element).closest(".node, .zoom-buttons, .edge")) return;

      event.preventDefault();
      _panStart = { x: event.clientX - _pan.x, y: event.clientY - _pan.y };
      capturePointer(event);
    };

    const handleNodeDown = (event: PointerEvent, id: string | number) => {
      const position = _positions.get(String(id));
      if (event.button !== 0 || !position) return;

      event.stopPropagation();
      _dragged = { id, mouse: { x: event.clientX, y: event.clientY }, origin: { ...position }, moved: false };
      capturePointer(event);
    };

    const startLink = (event: PointerEvent, link: LinkDrag, point: Position) => {
      _link = link;
      _linkGrab = point;
      _linkCursor = point;
      reconnectId.value = link.mode === "reconnect" ? link.edgeId : null;
      drawing.value = true;
      capturePointer(event);
    };

    const handlePortDown = (event: PointerEvent, id: string | number, port: PortSide) => {
      if (event.button !== 0 || !interaction.value.connectable) return;

      event.stopPropagation();
      event.preventDefault();

      const start = getPortCenter({ id, port });
      if (start) startLink(event, { mode: "create", source: { id, port, start } }, start);
    };

    const handleEdgeDown = (event: PointerEvent, edge: EdgeData) => {
      if (event.button !== 0 || !interaction.value.reconnectable) return;

      event.stopPropagation();
      event.preventDefault();

      const point = clientToContent(event);
      const from = getPortCenter(edge.from);
      const to = getPortCenter(edge.to);
      if (!from || !to) return;

      // Tutulan noktaya yakın uç serbest kalır, öteki uç yerinde durur
      const isFrom = Math.hypot(point.x - from.x, point.y - from.y) <= Math.hypot(point.x - to.x, point.y - to.y);
      const anchor = isFrom ? { ...edge.to, start: to } : { ...edge.from, start: from };

      startLink(event, { mode: "reconnect", edgeId: edge.id, end: isFrom ? "from" : "to", anchor }, point);
      paintTempPath(anchor.start, anchor.port, point);
    };

    const moveNode = (event: PointerEvent) => {
      if (!_dragged || !interaction.value.draggable) return;

      const deltaX = event.clientX - _dragged.mouse.x;
      const deltaY = event.clientY - _dragged.mouse.y;
      if (!_dragged.moved && Math.hypot(deltaX, deltaY) <= CLICK_THRESHOLD) return;
      _dragged.moved = true;

      const key = String(_dragged.id);
      const position = { x: _dragged.origin.x + deltaX / _scale, y: _dragged.origin.y + deltaY / _scale };
      _positions.set(key, position);

      const element = _nodeElements.get(key);
      if (element) {
        element.style.left = `${position.x}px`;
        element.style.top = `${position.y}px`;
      }

      _frame ??= requestAnimationFrame(() => {
        _frame = null;
        paintEdges();
      });
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (_panStart) {
        _pan = { x: event.clientX - _panStart.x, y: event.clientY - _panStart.y };
        applyViewTransform();
        return;
      }

      if (_link) {
        const origin = _link.mode === "create" ? _link.source : _link.anchor;
        _linkCursor = clientToContent(event);
        paintTempPath(origin.start, origin.port, _linkCursor);
        markTargetPort(getClosestPort(_linkCursor, origin));
        return;
      }

      moveNode(event);
    };

    const createLinkedNode = (origin: Endpoint & { start: Position }, point: Position) => {
      const id = crypto.randomUUID();
      const port = portFromApproach(origin.start, point);

      _placeholders.add(id);
      commitNodes([...nodes.value, { id, position: positionForNewNode(point, port), data: t("Diagram.Node.New") }]);
      commitEdges([
        ...edges.value,
        { id: crypto.randomUUID(), from: { id: origin.id, port: origin.port }, to: { id, port } },
      ]);
    };

    const finishLink = (link: LinkDrag, point: Position) => {
      const { id, port, start } = link.mode === "create" ? link.source : link.anchor;
      const origin: Endpoint = { id, port };
      const grab = _linkGrab ?? start;
      const isDragged = Math.hypot(point.x - grab.x, point.y - grab.y) > LINK_THRESHOLD;
      const closest = getClosestPort(point, origin);

      if (link.mode === "create") {
        if (closest) {
          if (isDuplicateEdge(edges.value, origin, closest)) return;
          commitEdges([...edges.value, { id: crypto.randomUUID(), from: origin, to: closest }]);
        } else if (isDragged && interaction.value.creatable) {
          createLinkedNode({ ...origin, start }, point);
        }
        return;
      }

      if (closest) {
        const from = link.end === "from" ? closest : origin;
        const to = link.end === "to" ? closest : origin;
        if (isDuplicateEdge(edges.value, from, to, link.edgeId)) return;

        // Uç eski yerine bırakıldıysa değişiklik bildirilmez
        const current = edges.value.find((edge) => edge.id === link.edgeId);
        if (current && sameEndpoint(current.from, from) && sameEndpoint(current.to, to)) return;

        commitEdges(edges.value.map((edge) => (edge.id === link.edgeId ? { ...edge, from, to } : edge)));
      } else if (isDragged && interaction.value.disconnectable) {
        commitEdges(edges.value.filter((edge) => edge.id !== link.edgeId));
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      const isCancelled = event.type === "pointercancel";
      const link = _link;
      const dragged = _dragged;
      _link = null;
      _dragged = null;
      _panStart = null;

      if (link) {
        if (!isCancelled) finishLink(link, _linkCursor ?? clientToContent(event));
        _linkGrab = null;
        _linkCursor = null;
        markTargetPort(null);
        reconnectId.value = null;
        drawing.value = false;
        _tempPath.value?.setAttribute("d", "");
      }

      if (dragged?.moved) {
        const position = _positions.get(String(dragged.id));
        if (position) {
          commitNodes(
            nodes.value.map((node) => (node.id === dragged.id ? { ...node, position: { ...position } } : node)),
          );
        }
      } else if (dragged && event.type === "pointerup") {
        const node = nodes.value.find((item) => item.id === dragged.id);
        if (node) emit("nodeClick", node, event);
      }
    };

    // effects
    // Dışarıdan gelen düğümler değişince içerideki kopya yenilenir. Yalnız içerik değiştiyse
    // kullanıcının taşıdığı düğümler yerinde kalır.
    watch([() => props.nodes, () => nodesKey(props.nodes)], ([next, key]) => {
      if (key !== _nodesKey) {
        _nodesKey = key;
        nodes.value = next;
        return;
      }

      const incoming = new Map(next.map((node) => [node.id, node]));
      nodes.value = nodes.value.map((node) => {
        const match = incoming.get(node.id);
        return match && match !== node ? { ...match, position: node.position } : node;
      });
    });

    // Bağlantılar düğümlerden ayrı izlenir; yalnız biri `v-model` ile bağlandığında öteki geri alınmaz
    watch([() => props.edges, () => edgesKey(props.edges)], ([next, key]) => {
      if (key === _edgesKey) return;
      _edgesKey = key;
      edges.value = next;
    });

    onMounted(() => {
      syncPositions();
      applyViewTransform();
      paintEdges();
      // Vue tekerlek olayını pasif bağlayabilir; sayfanın kaymaması için elle bağlanır
      _content.value?.addEventListener("wheel", handleWheel, { passive: false });
    });

    // Bağlantılar düğümlerin ekrandaki boyutuna göre çizildiği için her render sonrası yenilenir
    onUpdated(() => {
      if (!_dragged) syncPositions();
      paintEdges();
    });

    onBeforeUnmount(() => {
      _content.value?.removeEventListener("wheel", handleWheel);
      if (_frame !== null) cancelAnimationFrame(_frame);
    });

    const renderNodeContent = (node: NodeData) => {
      if (slots.node) return slots.node({ node });
      if (!_placeholders.has(node.id) || typeof node.data !== "string") return node.data;

      return (
        <span class="node-placeholder">
          <span class="node-placeholder-dot" />
          <span>{node.data}</span>
        </span>
      );
    };

    return () => {
      // refs
      const _diagramClassName = [
        "har-diagram",
        drawing.value ? "is-linking" : undefined,
        props.config?.readOnly ? "is-readonly" : undefined,
        interaction.value.draggable ? "is-draggable" : undefined,
        interaction.value.connectable ? "is-connectable" : undefined,
        interaction.value.reconnectable ? "is-reconnectable" : undefined,
      ];

      return (
        <div
          ref={_diagram}
          class={_diagramClassName}
          style={props.config?.color ? ({ "--diagram-edge-color": props.config.color } as CSSProperties) : undefined}
          onPointerdown={handlePanStart}
          onPointermove={handlePointerMove}
          onPointerup={handlePointerUp}
          onPointercancel={handlePointerUp}
          onLostpointercapture={handlePointerUp}
        >
          <div ref={_content} class="content">
            <div ref={_nodesWrapper} class="nodes-wrapper">
              {/* Edges */}
              <div class="edges">
                <svg class="edge-layer" width="8000" height="8000">
                  {edges.value.map((edge) => (
                    <g
                      key={edge.id}
                      ref={(element) => register(_edgeGroups, String(edge.id), element)}
                      class="edge"
                      style={reconnectId.value === edge.id ? { visibility: "hidden" } : undefined}
                      onPointerdown={(event: PointerEvent) => handleEdgeDown(event, edge)}
                    >
                      <path class="hit" />
                      <path class="flow" />
                    </g>
                  ))}
                </svg>

                <svg class="edge-temp" width="8000" height="8000" aria-hidden={!drawing.value}>
                  <path ref={_tempPath} style={{ visibility: drawing.value ? "visible" : "hidden" }} />
                </svg>
              </div>

              {/* Nodes */}
              <div class="nodes">
                {nodes.value.map((node) => (
                  <div
                    key={node.id}
                    ref={(element) => register(_nodeElements, String(node.id), element)}
                    class="node"
                    style={{ left: `${node.position.x}px`, top: `${node.position.y}px` }}
                    onPointerdown={(event: PointerEvent) => handleNodeDown(event, node.id)}
                  >
                    {PORTS.map((port) => (
                      <span
                        key={port}
                        ref={(element) => register(_portElements, portKey(node.id, port), element)}
                        class={["port", port]}
                        onPointerdown={(event: PointerEvent) => handlePortDown(event, node.id, port)}
                      />
                    ))}

                    <span class="node-content">{renderNodeContent(node)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div class="zoom-buttons" onPointerdown={(event: PointerEvent) => event.stopPropagation()}>
            <Box>
              {() => [
                <Tooltip key="out" text={t("Diagram.Zoom.Out.Tooltip")}>
                  {() => (
                    <Button
                      variant="borderless"
                      color="gray"
                      shape="square"
                      icon={{ element: <Icon icon="Dash" fill="currentColor" /> }}
                      aria-label={t("Diagram.Zoom.Out.Tooltip")}
                      onClick={() => handleZoom(-ZOOM_INTENSITY)}
                    />
                  )}
                </Tooltip>,

                <div key="percent" class="zoom-percent">
                  {scaleLabel.value}%
                </div>,

                <Tooltip key="in" text={t("Diagram.Zoom.In.Tooltip")}>
                  {() => (
                    <Button
                      variant="borderless"
                      color="gray"
                      shape="square"
                      icon={{ element: <Icon icon="Add" fill="currentColor" /> }}
                      aria-label={t("Diagram.Zoom.In.Tooltip")}
                      onClick={() => handleZoom(ZOOM_INTENSITY)}
                    />
                  )}
                </Tooltip>,

                scaleLabel.value !== 100 && (
                  <Tooltip key="reset" text={t("Diagram.Zoom.Reset.Tooltip")}>
                    {() => (
                      <Button variant="borderless" color="gray" onClick={handleZoomReset}>
                        {() => t("Diagram.Zoom.Reset.Text")}
                      </Button>
                    )}
                  </Tooltip>
                ),
              ]}
            </Box>
          </div>
        </div>
      );
    };
  },
  {
    name: "Diagram",
    props: {
      nodes: { type: Array as unknown as () => NodeData[], default: () => [] },
      edges: { type: Array as unknown as () => EdgeData[], default: () => [] },
      config: null,
    },
    emits: {
      "update:nodes": (_nodes: NodeData[]) => true,
      "update:edges": (_edges: EdgeData[]) => true,
      nodeClick: (_node: NodeData, _event: PointerEvent) => true,
    },
    slots: Object as SlotsType<IDiagramSlots>,
  },
);

export default Diagram;
