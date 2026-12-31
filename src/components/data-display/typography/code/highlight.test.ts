import assert from "node:assert/strict";
import { test } from "node:test";
import { highlightToHtml, registerHighlighter } from "./highlight.ts";

const toText = (html: string) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

test("highlighted text equals the source and is escaped", () => {
  const sources: [string, string][] = [
    ['<img src=x onerror="alert(1)"> a && b', "tsx"],
    ['const a: Map<string, number> = new Map(); // <b>\n/* & */ return <Foo bar={1}>Text</Foo>;', "tsx"],
    ['npm install "<script>" # not & <b>', "bash"],
  ];
  for (const [code, lang] of sources) {
    const html = highlightToHtml(code, lang);
    assert.equal(toText(html), code);
    assert.equal(/<(?!\/?span)/.test(html), false);
  }
});

test("registerHighlighter adds a language, unknown ones fall back to tsx", () => {
  registerHighlighter("Upper", (code) => code.toUpperCase());
  assert.equal(highlightToHtml("a", "upper"), "A");
  assert.equal(highlightToHtml("const", "unknown"), highlightToHtml("const", "tsx"));
});
