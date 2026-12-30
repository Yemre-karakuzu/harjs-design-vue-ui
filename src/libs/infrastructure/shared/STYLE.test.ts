import assert from "node:assert/strict";
import test from "node:test";
import STYLE from "./STYLE.ts";

test("ToLength sayıya px ekler, metni ve boş değeri olduğu gibi bırakır", () => {
  assert.equal(STYLE.ToLength(0), "0px");
  assert.equal(STYLE.ToLength(12), "12px");
  assert.equal(STYLE.ToLength("50%"), "50%");
  assert.equal(STYLE.ToLength(undefined), undefined);
});

test("Compact verilmeyen alanları atar, 0 değerini korur", () => {
  assert.deepEqual(STYLE.Compact({ gap: "8px", rowGap: undefined, flexGrow: 0 }), { gap: "8px", flexGrow: 0 });
});
