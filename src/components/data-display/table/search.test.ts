import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BuildSearchQuery,
  CountActiveSearches,
  InNumberRange,
  MatchesGlobalSearch,
  MergeVisibleOrder,
  NextSortDirection,
} from "./search.ts";

test("global search matches any primitive cell value", () => {
  assert.equal(MatchesGlobalSearch(["Northstar", "Maya Chen", 12], "maya"), true);
  assert.equal(MatchesGlobalSearch(["Northstar", "Maya Chen", 12], "12"), true);
  assert.equal(MatchesGlobalSearch(["Northstar", { a: "maya" }], "maya"), false);
  assert.equal(MatchesGlobalSearch(["Northstar"], "   "), true);
  assert.equal(MatchesGlobalSearch(["İSTANBUL"], "istanbul", "tr"), true);
});

test("sort cycles asc, desc, off", () => {
  assert.equal(NextSortDirection(undefined), "asc");
  assert.equal(NextSortDirection("asc"), "desc");
  assert.equal(NextSortDirection("desc"), null);
  assert.equal(NextSortDirection(null), "asc");
});

test("active search count ignores empty values", () => {
  assert.equal(CountActiveSearches(null), 0);
  assert.equal(
    CountActiveSearches({
      name: { value: "a" },
      owner: { value: "" },
      due: { value: { start: "2026-01-01", end: "" } },
      flag: [{ value: true }],
      empty: [],
    }),
    3,
  );
});

test("number range keeps values between min and max", () => {
  assert.equal(InNumberRange(5, {}), true);
  assert.equal(InNumberRange(5, { min: 1, max: 10 }), true);
  assert.equal(InNumberRange(0, { min: 1 }), false);
  assert.equal(InNumberRange(11, { max: 10 }), false);
  assert.equal(InNumberRange("7", { min: 7, max: 7 }), true);
  assert.equal(InNumberRange("abc", { min: 1 }), false);
  assert.equal(InNumberRange(null, { max: 3 }), false);
});

test("active search count includes operators that need no value", () => {
  const params = { name: { value: "", operator: 7 }, city: { value: "", operator: 1 } };
  assert.equal(CountActiveSearches(params, [7, 8]), 1);
  assert.equal(CountActiveSearches(params), 0);
});

test("search query joins options with commas and range ends with a pipe", () => {
  const params = {
    name: { value: "ali veli" },
    city: [{ value: "ist" }, { value: "ank" }],
    date: { value: { start: "2026-01-01", end: "2026-02-01" } },
    price: { value: { max: 20 } },
  };
  const query = new URLSearchParams(BuildSearchQuery(params));
  assert.equal(query.get("name"), "ali veli");
  assert.equal(query.get("city"), "ist,ank");
  assert.equal(query.get("date"), "2026-01-01|2026-02-01");
  assert.equal(query.get("price"), "|20");
  assert.equal(BuildSearchQuery(null), "");
});

test("search query skips a column whose options are all selected", () => {
  assert.equal(BuildSearchQuery({ active: [{ value: true }, { value: false }] }, { active: 2 }), "");
});

test("reordering a page keeps rows outside the page in place", () => {
  assert.deepEqual(MergeVisibleOrder(["a", "b", "c", "d"], ["b", "d"], ["d", "b"]), ["a", "d", "c", "b"]);
  assert.deepEqual(MergeVisibleOrder(["a", "b", "c", "d"], ["d", "b"], ["b", "d"]), ["a", "b", "c", "d"]);
});
