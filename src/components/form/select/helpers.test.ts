import assert from "node:assert/strict";
import { test } from "node:test";
import { filterOptions, hasOption, toggleOption, toggleOptions } from "./helpers.ts";

const A = { value: 1, text: "Ankara" };
const B = { value: 2, text: "Bursa" };
const C = { value: 3, text: "Çanakkale" };

test("filterOptions büyük/küçük harfe bakmaz, boş metinde hepsini döner", () => {
  assert.deepEqual(filterOptions([A, B, C], "KA"), [A, C]);
  assert.deepEqual(filterOptions([A, B], ""), [A, B]);
  assert.deepEqual(filterOptions(undefined, "a"), []);
});

test("hasOption değer ve metni birlikte karşılaştırır", () => {
  assert.equal(hasOption([A], { ...A }), true);
  assert.equal(hasOption([A], { value: 1, text: "Adana" }), false);
});

test("toggleOption seçimi ekler ya da çıkarır", () => {
  assert.deepEqual(toggleOption([A], B), [A, B]);
  assert.deepEqual(toggleOption([A, B], { ...A }), [B]);
});

test("toggleOptions görünmeyen seçimleri korur", () => {
  assert.deepEqual(toggleOptions([C, A], [A, B]), [C, A, B]);
  assert.deepEqual(toggleOptions([C, A, B], [A, B]), [C]);
});
