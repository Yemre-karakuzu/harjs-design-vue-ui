import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildCurvePath,
  isDuplicateEdge,
  nodesKey,
  portCenter,
  portFromApproach,
  positionForNewNode,
  resolveInteraction,
} from "./helpers.ts";

const edge = (id: string, from: string, to: string) => ({
  id,
  from: { id: from, port: "right" as const },
  to: { id: to, port: "left" as const },
});

test("resolveInteraction enables everything unless readOnly", () => {
  assert.deepEqual(new Set(Object.values(resolveInteraction())), new Set([true]));
  assert.deepEqual(new Set(Object.values(resolveInteraction({ readOnly: true, draggable: true }))), new Set([false]));
  assert.equal(resolveInteraction({ creatable: false }).creatable, false);
});

test("nodesKey ignores node content", () => {
  const node = { id: 1, position: { x: 1, y: 2 }, data: "a" };
  assert.equal(nodesKey([node]), nodesKey([{ ...node, data: "b" }]));
  assert.notEqual(nodesKey([node]), nodesKey([{ ...node, position: { x: 1, y: 3 } }]));
});

test("isDuplicateEdge matches both directions and skips the ignored edge", () => {
  const list = [edge("e1", "a", "b")];
  assert.equal(isDuplicateEdge(list, list[0].from, list[0].to), true);
  assert.equal(isDuplicateEdge(list, list[0].to, list[0].from), true);
  assert.equal(isDuplicateEdge(list, list[0].from, list[0].to, "e1"), false);
  assert.equal(isDuplicateEdge(list, { id: "a", port: "top" }, list[0].to), false);
});

test("a new node touches the drop point with the port facing the source", () => {
  const drop = { x: 300, y: 100 };
  const port = portFromApproach({ x: 0, y: 90 }, drop);
  assert.equal(port, "left");
  assert.deepEqual(portCenter(positionForNewNode(drop, port), { width: 120, height: 44 }, port), drop);
});

test("buildCurvePath starts and ends on the ports", () => {
  const path = buildCurvePath({ x: 0, y: 0 }, "right", { x: 100, y: 0 }, "left");
  assert.equal(path, "M0 0 C35 0, 65 0, 100 0");
});
