import type { EdgeData, NodeData } from "../../../libs/infrastructure/types";
import type { Config } from "./IProps";
import type { Endpoint, Interaction, PortSide, Position } from "./types";

/** Düğüm ölçülene kadar kullanılan boyut; gerçek boyut içerikten gelir. */
export const NEW_NODE_SIZE = { width: 120, height: 44 };

export const resolveInteraction = (config?: Config): Interaction => {
  const resolve = (flag?: boolean) => !config?.readOnly && (flag ?? true);

  return {
    draggable: resolve(config?.draggable),
    connectable: resolve(config?.connectable),
    creatable: resolve(config?.creatable),
    reconnectable: resolve(config?.reconnectable),
    disconnectable: resolve(config?.disconnectable),
  };
};

/** Düğümlerin kimlik ve konum özeti; içerik (`data`) değişikliği özeti değiştirmez. */
export const nodesKey = (nodes: NodeData[]) =>
  nodes.map((node) => `${node.id}:${node.position.x}:${node.position.y}`).join("|");

export const edgesKey = (edges: EdgeData[]) =>
  edges.map((edge) => `${edge.id}:${edge.from.id}.${edge.from.port}->${edge.to.id}.${edge.to.port}`).join("|");

export const sameEndpoint = (a: Endpoint, b: Endpoint) => a.id === b.id && a.port === b.port;

/** Aynı iki nokta, hangi yönde çizilmiş olursa olsun ikinci kez bağlanmaz. */
export const isDuplicateEdge = (edges: EdgeData[], from: Endpoint, to: Endpoint, ignoreId?: string | number) =>
  edges.some((edge) => {
    if (ignoreId !== undefined && edge.id === ignoreId) return false;

    return (
      (sameEndpoint(edge.from, from) && sameEndpoint(edge.to, to)) ||
      (sameEndpoint(edge.from, to) && sameEndpoint(edge.to, from))
    );
  });

export const portFromApproach = (from: Position, to: Position): PortSide => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;

  if (Math.abs(dx) > Math.abs(dy)) return dx >= 0 ? "left" : "right";
  return dy >= 0 ? "top" : "bottom";
};

export const positionForNewNode = (drop: Position, port: PortSide): Position => {
  const { width, height } = NEW_NODE_SIZE;

  switch (port) {
    case "left":
      return { x: drop.x, y: drop.y - height / 2 };
    case "right":
      return { x: drop.x - width, y: drop.y - height / 2 };
    case "top":
      return { x: drop.x - width / 2, y: drop.y };
    case "bottom":
      return { x: drop.x - width / 2, y: drop.y - height };
  }
};

export const portCenter = (position: Position, size: { width: number; height: number }, port: PortSide): Position => {
  switch (port) {
    case "top":
      return { x: position.x + size.width / 2, y: position.y };
    case "bottom":
      return { x: position.x + size.width / 2, y: position.y + size.height };
    case "left":
      return { x: position.x, y: position.y + size.height / 2 };
    case "right":
      return { x: position.x + size.width, y: position.y + size.height / 2 };
  }
};

const portOffset = (port: PortSide, distance: number): Position => {
  switch (port) {
    case "top":
      return { x: 0, y: -distance };
    case "bottom":
      return { x: 0, y: distance };
    case "left":
      return { x: -distance, y: 0 };
    case "right":
      return { x: distance, y: 0 };
  }
};

export const buildCurvePath = (from: Position, fromPort: PortSide, to: Position, toPort: PortSide): string => {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const offset = Math.min(60, Math.max(24, distance * 0.35));
  const c1 = portOffset(fromPort, offset);
  const c2 = portOffset(toPort, offset);

  return `M${from.x} ${from.y} C${from.x + c1.x} ${from.y + c1.y}, ${to.x + c2.x} ${to.y + c2.y}, ${to.x} ${to.y}`;
};
