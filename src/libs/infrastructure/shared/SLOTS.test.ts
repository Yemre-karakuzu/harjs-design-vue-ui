import assert from "node:assert/strict";
import test from "node:test";
import { Comment, Fragment, createTextVNode, h } from "vue";
import SLOTS from "./SLOTS.ts";

test("IsEmpty yorum, boş metin ve boş fragment'i boş sayar", () => {
  assert.equal(SLOTS.IsEmpty(undefined), true);
  assert.equal(SLOTS.IsEmpty([h(Comment), createTextVNode("  "), h(Fragment, [])]), true);
  assert.equal(SLOTS.IsEmpty([createTextVNode("Metin")]), false);
});

test("Resolve dolu slot'u, yoksa prop değerini döner", () => {
  const nodes = [h("b")];
  assert.equal(
    SLOTS.Resolve(() => nodes, "prop"),
    nodes,
  );
  assert.equal(
    SLOTS.Resolve(() => [h(Comment)], "prop"),
    "prop",
  );
  assert.equal(SLOTS.Resolve(undefined, null), null);
});

test("GetElements iç içe fragment'leri açar, metin ve yorumları atar", () => {
  const nodes = [h("a"), createTextVNode(" "), h(Fragment, [h("b"), h(Comment), h(Fragment, [h("i")])])];
  assert.deepEqual(
    SLOTS.GetElements(nodes).map((node) => node.type),
    ["a", "b", "i"],
  );
});
