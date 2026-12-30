import { test } from "node:test";
import assert from "node:assert/strict";
import type { IDecimalFormat } from "./helpers.ts";
import { convertToUpperCase, formatDecimalText } from "./helpers.ts";

test("convertToUpperCase Türkçe harfleri ASCII büyük harfe çevirir", () => {
  assert.equal(convertToUpperCase("çığ öşü abc"), "CIG OSU ABC");
  assert.equal(convertToUpperCase("react-19"), "REACT-19");
});

const TR: IDecimalFormat = {
  group: ".",
  decimal: ",",
  digits: { minimum: 0, maximum: 2 },
  formatInteger: (integer) => integer.replace(/\B(?=(\d{3})+$)/g, "."),
};
const PRICE: IDecimalFormat = { ...TR, digits: { minimum: 2, maximum: 2 } };

/** Metni tek tek yazar; her tuştan sonra imleç bileşendeki gibi yerleşir. */
const type = (keys: string, format: IDecimalFormat) => {
  let state = { text: "", value: "", caret: 0 };
  for (const key of keys) {
    const raw = state.text.slice(0, state.caret) + key + state.text.slice(state.caret);
    state = formatDecimalText(raw, state.caret + 1, format);
  }
  return state;
};

test("formatDecimalText: yazılan ayırıcıyı ve sıfırları korur", () => {
  assert.deepEqual(type("12,", TR), { text: "12,", value: "12", caret: 3 });
  assert.deepEqual(type("1234,56", TR), { text: "1.234,56", value: "1234.56", caret: 8 });
  assert.deepEqual(type("0,05", TR), { text: "0,05", value: "0.05", caret: 4 });
  assert.deepEqual(type(",5", TR), { text: "0,5", value: "0.5", caret: 3 });
  assert.deepEqual(type("007", TR), { text: "7", value: "7", caret: 1 });
});

test("formatDecimalText: sabit ondalıkta imleç yazılan rakamın yanında kalır", () => {
  assert.deepEqual(type("5321", PRICE), { text: "5.321,00", value: "5321.00", caret: 5 });
  assert.deepEqual(type("12,5", PRICE), { text: "12,50", value: "12.50", caret: 4 });
});

test("formatDecimalText: fazla ondalık basamak yuvarlanmaz, geçersiz karakter atılır", () => {
  assert.equal(type("5,999", TR).text, "5,99");
  assert.equal(type("1a2", TR).text, "12");
  assert.equal(formatDecimalText("12,5", 4, { ...TR, digits: { minimum: 0, maximum: 0 } }).text, "12");
});

test("formatDecimalText: silme", () => {
  assert.deepEqual(formatDecimalText("", 0, TR), { text: "", value: "", caret: 0 });
  assert.deepEqual(formatDecimalText(",00", 0, PRICE), { text: "", value: "", caret: 0 });
  assert.deepEqual(formatDecimalText("1.23,00", 4, PRICE), { text: "123,00", value: "123.00", caret: 3 });
  // Sabit ondalıkta ayırıcı silinmek istenince yalnızca imleç sola geçer
  assert.deepEqual(formatDecimalText("500", 1, PRICE, "5,00"), { text: "5,00", value: "5.00", caret: 1 });
  assert.equal(formatDecimalText("125", 2, TR, "12,5").text, "125");
});
