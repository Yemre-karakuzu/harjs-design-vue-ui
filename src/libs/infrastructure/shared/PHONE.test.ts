import assert from "node:assert/strict";
import { test } from "node:test";
import PHONE from "./PHONE.ts";

test("maske boşluğu silinince önceki rakam da silinir", () => {
  assert.equal(PHONE.FormatByMask("+90", PHONE.ReadTyped("555 123 45 ", "555 123 45")), "555 123 4");
  assert.equal(PHONE.FormatByMask("+90", PHONE.ReadTyped("555 123 4", "555123 4")), "551 234 ");
});

test("Delete tuşu boşluktan sonraki rakamı siler", () => {
  assert.equal(PHONE.FormatByMask("+90", PHONE.ReadTyped("555 123 4", "555123 4", true)), "555 234 ");
});

test("rakam yazılınca, silinince ya da alan boşalınca metne dokunulmaz", () => {
  assert.equal(PHONE.ReadTyped("555 ", "555 1"), "555 1");
  assert.equal(PHONE.ReadTyped("555 123 4", "555 123 "), "555 123 ");
  assert.equal(PHONE.ReadTyped("5", ""), "");
});

test("sondan silme her ülke maskesinde numarayı tamamen boşaltır", () => {
  for (const code of ["+90", "+49", "+55", "+1", "+33", "+47"]) {
    let text = PHONE.FormatByMask(code, "1234567890");
    for (let step = 0; step < 10; step += 1) {
      text = PHONE.FormatByMask(code, PHONE.ReadTyped(text, text.slice(0, -1)));
    }
    assert.equal(text, "", code);
  }
});
