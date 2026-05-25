import { renderMarkupToInlineHtml } from "../shared/inline-render.js";
import { createPreviewFrameDocument } from "../shared/preview-frame.js";
import { FLOATING_BUTTON_MESSAGE, isFloatingButtonVisible } from "../shared/floating-button-state.js";

const EXTENSION_ROOT_ID = "wechat-html-editor-extension-root";
const BUTTON_ID = "wechat-html-editor-trigger";
const EDITING_ICON_SVG = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 20h4.75l9.85-9.85a2.1 2.1 0 0 0 0-2.97l-1.78-1.78a2.1 2.1 0 0 0-2.97 0L4 15.25V20z"></path>
    <path d="M12.5 6.5l5 5"></path>
  </svg>
`;

let floatingButtonVisible = false;


function extractBodyContent(html) {
  const trimmed = (html || "").trim();
  if (!/^<!doctype|^<html/i.test(trimmed)) return trimmed;
  const parser = new DOMParser();
  const doc = parser.parseFromString(trimmed, "text/html");
  return doc.body.innerHTML;
}

function createRoot() {
  let root = document.getElementById(EXTENSION_ROOT_ID);
  if (!root) {
    root = document.createElement("div");
    root.id = EXTENSION_ROOT_ID;
    document.body.appendChild(root);
  }
  return root;
}

function isVisible(node) {
  const rect = node.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function findEditorTarget() {
  const editableCandidates = [...document.querySelectorAll('[contenteditable="true"]')]
    .filter(isVisible)
    .sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height);

  if (editableCandidates[0]) {
    return { type: "contenteditable", node: editableCandidates[0] };
  }

  for (const iframe of document.querySelectorAll("iframe")) {
    try {
      const body = iframe.contentDocument?.body;
      if (body && isVisible(iframe)) {
        return { type: "iframe", node: body, frame: iframe.contentWindow };
      }
    } catch {
      continue;
    }
  }

  return null;
}

function selectAllContents(target) {
  const doc = target.ownerDocument;
  const selection = doc.defaultView.getSelection();
  const range = doc.createRange();
  range.selectNodeContents(target);
  selection.removeAllRanges();
  selection.addRange(range);
}

function placeCaretAtEnd(target) {
  const doc = target.ownerDocument;
  const selection = doc.defaultView.getSelection();
  const range = doc.createRange();
  range.selectNodeContents(target);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

function replaceNodeContentsWithHtml(target, html) {
  const doc = target.ownerDocument;
  const selection = doc.defaultView.getSelection();
  const range = doc.createRange();
  range.selectNodeContents(target);
  range.deleteContents();

  const fragment = range.createContextualFragment(html);
  target.appendChild(fragment);

  range.selectNodeContents(target);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

function insertHtmlIntoEditor(html) {
  const target = findEditorTarget();
  if (!target) {
    throw new Error("没有找到公众号正文编辑区。");
  }

  target.node.focus();
  selectAllContents(target.node);
  replaceNodeContentsWithHtml(target.node, html);
  placeCaretAtEnd(target.node);

  target.node.dispatchEvent(new Event("input", { bubbles: true }));
  target.node.dispatchEvent(new Event("change", { bubbles: true }));
}

function buildPanel() {
  const overlay = document.createElement("div");
  overlay.className = "wechat-html-editor-overlay";

  overlay.innerHTML = `
    <div class="wechat-html-editor-panel" role="dialog" aria-modal="true" aria-label="公众号 HTML 编辑器">
      <button class="wechat-html-editor-close" type="button" aria-label="关闭">×</button>
      <div class="wechat-html-editor-body">
        <div class="wechat-html-editor-pane">
          <div class="wechat-html-editor-pane-title">插入 HTML 代码</div>
          <textarea class="wechat-html-editor-input" spellcheck="false"></textarea>
        </div>
        <div class="wechat-html-editor-pane">
          <div class="wechat-html-editor-pane-title">效果展示</div>
          <div class="wechat-html-editor-preview-shell">
            <iframe class="wechat-html-editor-preview-frame" title="HTML preview" sandbox=""></iframe>
          </div>
        </div>
      </div>
      <div class="wechat-html-editor-footer">
        <button class="wechat-html-editor-insert" type="button" data-action="insert">插入到正文</button>
      </div>
    </div>
  `;

  const htmlInput = overlay.querySelector(".wechat-html-editor-input");
  const previewFrame = overlay.querySelector(".wechat-html-editor-preview-frame");

  function updatePreview() {
    previewFrame.srcdoc = createPreviewFrameDocument(extractBodyContent(htmlInput.value), "");
  }

  overlay.querySelector(".wechat-html-editor-close").addEventListener("click", () => {
    overlay.remove();
  });

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
      overlay.remove();
    }
  });

  overlay.querySelector('[data-action="insert"]').addEventListener("click", () => {
    try {
      const output = renderMarkupToInlineHtml(extractBodyContent(htmlInput.value), "", document);
      insertHtmlIntoEditor(output);
      overlay.remove();
    } catch (error) {
      console.error(error);
    }
  });

  htmlInput.addEventListener("input", updatePreview);
  htmlInput.addEventListener("paste", () => requestAnimationFrame(updatePreview));
  updatePreview();
  return overlay;
}

function openPanel() {
  const existing = document.querySelector(".wechat-html-editor-overlay");
  if (existing) {
    return;
  }
  createRoot().appendChild(buildPanel());
}

function removeTrigger() {
  document.getElementById(BUTTON_ID)?.remove();
}

function ensureTrigger() {
  if (!floatingButtonVisible) {
    removeTrigger();
    return;
  }

  if (document.getElementById(BUTTON_ID)) {
    return;
  }

  const button = document.createElement("button");
  button.id = BUTTON_ID;
  button.type = "button";
  button.innerHTML = EDITING_ICON_SVG;
  button.className = "wechat-html-editor-trigger";
  button.setAttribute("aria-label", "打开 HTML 编辑器");
  button.title = "打开 HTML 编辑器";
  button.addEventListener("click", openPanel);
  document.body.appendChild(button);
}

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type !== FLOATING_BUTTON_MESSAGE) {
    return;
  }

  if (message.action === "get") {
    return Promise.resolve({ visible: floatingButtonVisible });
  }

  if (message.action === "set") {
    floatingButtonVisible = isFloatingButtonVisible(message.visible);
    ensureTrigger();
    return Promise.resolve({ visible: floatingButtonVisible });
  }
});

function bootstrap() {
  ensureTrigger();

  const observer = new MutationObserver(() => {
    ensureTrigger();
  });

  observer.observe(document.body, { childList: true, subtree: true });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
