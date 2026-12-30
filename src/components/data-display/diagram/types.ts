export type Position = { x: number; y: number };

export type PortSide = "top" | "right" | "bottom" | "left";

export type Endpoint = { id: string | number; port: PortSide };

export type LinkDrag =
  | { mode: "create"; source: Endpoint & { start: Position } }
  | {
      mode: "reconnect";
      edgeId: string | number;
      end: "from" | "to";
      anchor: Endpoint & { start: Position };
    };

export type Interaction = {
  draggable: boolean;
  connectable: boolean;
  creatable: boolean;
  reconnectable: boolean;
  disconnectable: boolean;
};
