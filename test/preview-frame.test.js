import test from "node:test";
import assert from "node:assert/strict";

import { createPreviewFrameDocument } from "../src/shared/preview-frame.js";

test("builds an isolated iframe document with user html and css", () => {
  const output = createPreviewFrameDocument(
    '<section class="card"><p>Hello</p></section>',
    ".card { color: red; }"
  );

  assert.match(output, /<!doctype html>/i);
  assert.doesNotMatch(output, /<iframe/i);
  assert.match(output, /<style>\.card \{ color: red; \}<\/style>/);
  assert.match(output, /<div class="wechat-html-editor-preview-stage"><section class="card"><p>Hello<\/p><\/section><\/div>/);
});
