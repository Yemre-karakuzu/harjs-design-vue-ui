import assert from "node:assert/strict";
import { test } from "node:test";
import { Fragment, h } from "vue";
import {
  cssVars,
  getSiderStorageKey,
  hasDescendantSider,
  hasDirectSider,
  LAYOUT_SLOT,
  parseStoredPinned,
  pickTheme,
  toCssSize,
} from "./helpers.ts";

test("toCssSize: number becomes px, string passes through", () => {
  assert.equal(toCssSize(280), "280px");
  assert.equal(toCssSize("4.85rem"), "4.85rem");
  assert.equal(toCssSize(undefined), undefined);
});

test("parseStoredPinned: boolean json, string flags, invalid", () => {
  assert.equal(parseStoredPinned("true"), true);
  assert.equal(parseStoredPinned("false"), false);
  assert.equal(parseStoredPinned("null"), null);
  assert.equal(parseStoredPinned(null), null);
});

test("storage key: default enum vs named instance", () => {
  assert.equal(getSiderStorageKey(undefined, "/app"), "is-menu-locked");
  assert.equal(getSiderStorageKey("shell", "/app"), "/app::shell::sider-pinned");
});

test("pickTheme prefers specific then fallback", () => {
  assert.equal(pickTheme("red", "blue"), "red");
  assert.equal(pickTheme(undefined, "blue"), "blue");
});

test("cssVars drops empty values", () => {
  const style = cssVars({ "--a": "1px", "--b": undefined });
  assert.equal(style["--a"], "1px");
  assert.equal(style["--b"], undefined);
});

const part = (name: string) => ({ name, render: () => null });
const Layout = part("Layout");
const Sider = part(LAYOUT_SLOT.Sider);
const Content = part(LAYOUT_SLOT.Content);

test("hasDirectSider only matches a sider sibling", () => {
  assert.equal(hasDirectSider([h(Sider)]), true);
  assert.equal(hasDirectSider([h(Content, null, () => [h(Sider)])]), false);
  assert.equal(hasDirectSider([h(Fragment, null, [h(Sider), h(Content)])]), true);
  assert.equal(hasDirectSider(undefined), false);
});

test("hasDescendantSider walks nested layout children", () => {
  assert.equal(hasDescendantSider([h(Layout, null, () => [h(Sider)])]), true);
  assert.equal(hasDescendantSider([h("div", null, [h(Layout, null, () => [h(Sider)])])]), true);
  assert.equal(hasDescendantSider([h(Layout, null, () => [h("span")])]), false);
});

test("hasDescendantSider does not call the slots of other components", () => {
  const slot = () => {
    throw new Error("slot çağrılmamalı");
  };
  assert.equal(hasDescendantSider([h(part("Table"), null, slot)]), false);
});
