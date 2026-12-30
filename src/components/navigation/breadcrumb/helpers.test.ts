import assert from "node:assert/strict";
import { test } from "node:test";
import { getTrail, placeMenu, toEntry } from "./helpers.ts";

const items = ["a", "b", "c", "d", "e"].map((label) => ({ label }));
const labels = (entries: { item: { label: unknown } }[]) => entries.map(({ item }) => item.label);

test("maxItems aşılmadıkça bütün öğeler görünür", () => {
  for (const maxItems of [undefined, 0, 1, 5, 9]) {
    const trail = getTrail(items, maxItems);
    assert.deepEqual(labels(trail.head), ["a", "b", "c", "d", "e"]);
    assert.equal(trail.hidden.length, 0);
  }
});

test("maxItems aşılınca ortadaki öğeler menüye ayrılır", () => {
  const trail = getTrail(items, 3);
  assert.deepEqual(labels(trail.head), ["a"]);
  assert.deepEqual(labels(trail.hidden), ["b", "c"]);
  assert.deepEqual(labels(trail.tail), ["d", "e"]);
});

test("anahtar verilmezse öğenin sırasından üretilir", () => {
  assert.equal(toEntry({ label: "a", key: 0 }, 4).key, "0");
  assert.equal(getTrail(items, 3).tail[0].key, "breadcrumb-3");
});

test("menü sığmadığında üste açılır ve ekranın içinde kalır", () => {
  const menu = { width: 200, height: 100 };
  const viewport = { width: 400, height: 300 };
  const at = (top: number, left: number) => ({ top, bottom: top + 20, left, width: 40, height: 20 });

  assert.deepEqual(placeMenu(at(10, 50), menu, viewport), { top: 34, left: 50 });
  assert.deepEqual(placeMenu(at(250, 380), menu, viewport), { top: 146, left: 192 });
});
