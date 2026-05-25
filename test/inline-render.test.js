import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

import { renderMarkupToInlineHtml } from "../src/shared/inline-render.js";

test("renders html and css into inline styles", () => {
  const { window } = new JSDOM("<!doctype html><html><body></body></html>");

  const output = renderMarkupToInlineHtml(
    '<section class="card"><h2>Hello</h2><p>World</p></section>',
    ".card { background: rgb(255, 244, 204); padding: 16px; border-radius: 12px; } .card h2 { color: rgb(204, 85, 0); font-size: 24px; } .card p { line-height: 1.8; text-align: center; }",
    window.document
  );

  assert.match(output, /background(?:-color)?:\s*rgb\(255,\s*244,\s*204\)/);
  assert.match(output, /padding:\s*16px/);
  assert.match(output, /border-radius:\s*12px/);
  assert.match(output, /font-size:\s*24px/);
  assert.match(output, /line-height:\s*1.8/);
  assert.match(output, /text-align:\s*center/);
  assert.doesNotMatch(output, /<script/i);
  assert.doesNotMatch(output, /<style/i);
});

test("removes scripts and inline event handlers", () => {
  const { window } = new JSDOM("<!doctype html><html><body></body></html>");

  const output = renderMarkupToInlineHtml(
    '<div onclick="alert(1)"><script>alert(1)</script><span>Safe</span></div>',
    "div { color: rgb(51, 51, 51); }",
    window.document
  );

  assert.match(output, /color:\s*rgb\(51,\s*51,\s*51\)/);
  assert.doesNotMatch(output, /onclick=/i);
  assert.doesNotMatch(output, /<script/i);
});

test("removes html comments that become blank paragraphs in editors", () => {
  const { window } = new JSDOM("<!doctype html><html><body></body></html>");

  const output = renderMarkupToInlineHtml(
    '<p>Before</p><!-- marker --><section style="margin-top: 20px;">Title</section>',
    "",
    window.document
  );

  assert.doesNotMatch(output, /<!--/);
  assert.match(output, /<p>Before<\/p><section style="margin-top: 20px;">Title<\/section>/);
});

test("normalizes styled div wrappers into section wrappers", () => {
  const { window } = new JSDOM("<!doctype html><html><body></body></html>");

  const output = renderMarkupToInlineHtml(
    '<div style="background:#f6f6f6;border-radius:8px;padding:16px 18px;"><p style="margin:0;">Code</p></div>',
    "",
    window.document
  );

  assert.match(output, /^<section style="background:#f6f6f6;border-radius:8px;padding:16px 18px;"><p style="margin:0;">Code<\/p><\/section>$/);
  assert.doesNotMatch(output, /<div/i);
});

test("preserves empty decorative elements by adding a durable placeholder", () => {
  const { window } = new JSDOM("<!doctype html><html><body></body></html>");

  const output = renderMarkupToInlineHtml(
    '<section><span style="width:9px;height:9px;background:#252525;border-radius:50%;display:inline-block;"></span></section>',
    "",
    window.document
  );

  assert.match(output, /&nbsp;|\u00a0/);
  assert.match(output, /font-size:\s*0/);
  assert.match(output, /color:\s*transparent/);
});
