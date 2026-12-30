import assert from "node:assert/strict";
import test from "node:test";
import { Comment, Fragment, createTextVNode, h } from "vue";
import type { VNode } from "vue";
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

test("Flatten fragment'leri açar, dolu metni korur", () => {
  const nodes = [createTextVNode("Kaydet"), createTextVNode(" "), h(Fragment, [h("b"), h(Comment)])];
  assert.equal(SLOTS.Flatten(nodes).length, 2);
  assert.equal(SLOTS.Flatten(nodes)[0].children, "Kaydet");
});

test("WithDefaults çocuğun kendi prop'unu ezmez, yazım farkını gözetmez", () => {
  const node = SLOTS.WithDefaults(h("b", { size: "sm", "upper-case": true, color: undefined }), {
    size: "lg",
    upperCase: false,
    color: "red",
  });
  assert.deepEqual(node.props, { size: "sm", "upper-case": true, color: "red" });
});

test("InjectProps yalnızca prop'u bildiren bileşenlere veri geçirir", () => {
  const errors = { name: "Zorunlu" };
  const update = () => {};
  const values = { data: 1, errors, "onUpdate:data": update };
  const Full = { props: ["errors", "data"], render: () => null };
  const Partial = { props: { errors: null }, render: () => null };

  const [full, partial, element, text] = SLOTS.InjectProps(
    [h(Full, { id: "a" }), h(Partial), h("p"), "metin"],
    values,
  ) as VNode[];

  assert.deepEqual(full.props, { id: "a", ...values });
  assert.deepEqual(partial.props, { errors });
  assert.equal(element.props, null);
  assert.equal(text, "metin");
});

test("InjectProps v-if ve v-for sarmalayıcılarının içine de bakar", () => {
  const Field = { props: ["errors"], render: () => null };
  const wrapper = SLOTS.InjectProps(h(Fragment, [h(Field)]), { errors: {} }) as VNode;
  assert.deepEqual((wrapper.children as VNode[])[0].props, { errors: {} });
});
