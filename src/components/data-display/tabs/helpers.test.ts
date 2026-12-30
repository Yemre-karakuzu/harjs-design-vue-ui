import assert from "node:assert/strict";
import { test } from "node:test";
import { clampIndex, getOverflow, parseStoredIndex } from "./helpers.ts";

test("sıra sekme sayısının içinde kalır", () => {
  assert.equal(clampIndex(-2, 3), 0);
  assert.equal(clampIndex(1, 3), 1);
  assert.equal(clampIndex(9, 3), 2);
  assert.equal(clampIndex(4, 0), 0);
});

test("saklanan değer yalnızca var olan bir sekmeyi gösteriyorsa kullanılır", () => {
  assert.equal(parseStoredIndex("1", 3), 1);
  assert.equal(parseStoredIndex("3", 3), null);
  assert.equal(parseStoredIndex("-1", 3), null);
  assert.equal(parseStoredIndex("1.5", 3), null);
  assert.equal(parseStoredIndex("", 3), null);
  assert.equal(parseStoredIndex(null, 3), null);
});

test("taşma, kaydırma konumuna göre iki uçta ayrı hesaplanır", () => {
  assert.deepEqual(getOverflow(0, 100, 100), { active: false, start: false, end: false });
  assert.deepEqual(getOverflow(0, 300, 100), { active: true, start: false, end: true });
  assert.deepEqual(getOverflow(80, 300, 100), { active: true, start: true, end: true });
  assert.deepEqual(getOverflow(200, 300, 100), { active: true, start: true, end: false });
});
