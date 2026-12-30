import assert from "node:assert/strict";
import { test } from "node:test";
import { getCardLook, getControlLook } from "./helpers.ts";

test("nötr kart Brand renkli dolu kontrol kullanır", () => {
  assert.deepEqual(getControlLook({}), { variant: "filled", color: "primary" });
  assert.deepEqual(getCardLook({}), { variant: "outlined", color: "white" });
});

test("dolu renkli kartta kontrol beyaza döner", () => {
  assert.deepEqual(getControlLook({ variant: "filled", color: "blue" }), { variant: "filled", color: "white" });
  assert.deepEqual(getControlLook({ variant: "dashed", color: "blue" }), { variant: "dashed", color: "blue" });
});

test("hata rengi disabled'dan önce gelir", () => {
  assert.deepEqual(getControlLook({ color: "blue", disabled: true, invalid: true }), {
    variant: "surface-borderless",
    color: "red",
  });
  assert.deepEqual(getCardLook({ color: "blue", disabled: true }), { variant: "surface-borderless", color: "gray" });
});
