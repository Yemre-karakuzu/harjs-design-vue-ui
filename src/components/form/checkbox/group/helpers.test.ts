import assert from "node:assert/strict";
import { test } from "node:test";
import { splitGroupAttributes } from "./helpers.ts";

test("splitGroupAttributes kök nitelikleri ortak ayarlardan ayırır", () => {
  assert.deepEqual(splitGroupAttributes({ class: "a", "aria-label": "Plan", "data-id": 1, size: "md", disabled: "" }), {
    root: { class: "a", "aria-label": "Plan", "data-id": 1 },
    shared: { size: "md", disabled: "" },
  });
});
