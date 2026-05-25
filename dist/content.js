(() => {
  // src/shared/inline-render.js
  var BLOCKED_TAGS = /* @__PURE__ */ new Set([
    "script",
    "style",
    "link",
    "meta",
    "base",
    "head",
    "title",
    "iframe",
    "object",
    "embed"
  ]);
  var RICH_TEXT_BLOCK_TAG_MAP = /* @__PURE__ */ new Map([
    ["div", "section"],
    ["article", "section"],
    ["main", "section"],
    ["header", "section"],
    ["footer", "section"],
    ["aside", "section"],
    ["figure", "section"]
  ]);
  function replaceTag(element, newTagName) {
    const replacement = element.ownerDocument.createElement(newTagName);
    for (const attribute of [...element.attributes]) {
      replacement.setAttribute(attribute.name, attribute.value);
    }
    while (element.firstChild) {
      replacement.appendChild(element.firstChild);
    }
    element.replaceWith(replacement);
    return replacement;
  }
  function removeComments(root, documentRef) {
    const walker = documentRef.createTreeWalker(
      root,
      documentRef.defaultView.NodeFilter.SHOW_COMMENT
    );
    const comments = [];
    let current = walker.nextNode();
    while (current) {
      comments.push(current);
      current = walker.nextNode();
    }
    for (const comment of comments) {
      comment.remove();
    }
  }
  function needsInvisiblePlaceholder(element) {
    if (element.children.length > 0) {
      return false;
    }
    if (element.textContent.trim() !== "") {
      return false;
    }
    if (!element.hasAttribute("style")) {
      return false;
    }
    const tagName = element.tagName.toLowerCase();
    return tagName === "span" || tagName === "section";
  }
  function addDurablePlaceholder(element) {
    element.textContent = "\xA0";
    element.style.setProperty("font-size", "0");
    element.style.setProperty("line-height", "0");
    element.style.setProperty("color", "transparent");
  }
  function normalizeForRichText(root, documentRef) {
    const elements = [...root.querySelectorAll("*")];
    for (const originalElement of elements) {
      if (!originalElement.parentNode) {
        continue;
      }
      let element = originalElement;
      const newTagName = RICH_TEXT_BLOCK_TAG_MAP.get(element.tagName.toLowerCase());
      if (newTagName) {
        element = replaceTag(element, newTagName);
      }
      if (needsInvisiblePlaceholder(element)) {
        addDurablePlaceholder(element);
      }
    }
  }
  function sanitizeTree(root) {
    const elements = [root, ...root.querySelectorAll("*")];
    for (const element of elements) {
      if (BLOCKED_TAGS.has(element.tagName.toLowerCase())) {
        element.remove();
        continue;
      }
      for (const attribute of [...element.attributes]) {
        const name = attribute.name.toLowerCase();
        if (name.startsWith("on")) {
          element.removeAttribute(attribute.name);
        }
      }
    }
  }
  function applyCssRules(root, css, documentRef) {
    if (!css.trim()) {
      return;
    }
    const styleTag = documentRef.createElement("style");
    styleTag.textContent = css;
    documentRef.head.appendChild(styleTag);
    const rules = [...styleTag.sheet?.cssRules || []];
    for (const rule of rules) {
      if (rule.type !== documentRef.defaultView.CSSRule.STYLE_RULE) {
        continue;
      }
      const selectors = rule.selectorText.split(",").map((selector) => selector.trim()).filter(Boolean);
      const matchedElements = /* @__PURE__ */ new Set();
      for (const selector of selectors) {
        if (root.matches?.(selector)) {
          matchedElements.add(root);
        }
        for (const element of root.querySelectorAll(selector)) {
          matchedElements.add(element);
        }
      }
      for (const element of matchedElements) {
        for (const propName of rule.style) {
          element.style.setProperty(
            propName,
            rule.style.getPropertyValue(propName),
            rule.style.getPropertyPriority(propName)
          );
        }
      }
    }
    styleTag.remove();
  }
  function renderMarkupToInlineHtml(html, css, documentRef = document) {
    const root = documentRef.createElement("div");
    root.innerHTML = html || "";
    removeComments(root, documentRef);
    sanitizeTree(root);
    applyCssRules(root, css || "", documentRef);
    normalizeForRichText(root, documentRef);
    for (const element of [root, ...root.querySelectorAll("*")]) {
      element.removeAttribute("class");
      element.removeAttribute("id");
    }
    return root.innerHTML;
  }

  // src/shared/preview-frame.js
  function createPreviewFrameDocument(html, css) {
    const safeCss = css || "";
    const safeHtml = html || "";
    return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>
      html, body {
        margin: 0;
        padding: 0;
        background: #fff;
      }

      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #1b1f23;
      }

      .wechat-html-editor-preview-stage {
        width: min(100%, 720px);
        min-height: 100vh;
        margin: 0 auto;
        padding: 24px;
        box-sizing: border-box;
        background: #fff;
      }
    </style>
    <style>${safeCss}</style>
  </head>
  <body>
    <div class="wechat-html-editor-preview-stage">${safeHtml}</div>
  </body>
</html>`;
  }

  // src/shared/floating-button-state.js
  var FLOATING_BUTTON_MESSAGE = "wechat-html-editor:floating-button";
  function isFloatingButtonVisible(state) {
    return state === true;
  }

  // src/content/content.js
  var EXTENSION_ROOT_ID = "wechat-html-editor-extension-root";
  var BUTTON_ID = "wechat-html-editor-trigger";
  var EDITING_ICON_SVG = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 20h4.75l9.85-9.85a2.1 2.1 0 0 0 0-2.97l-1.78-1.78a2.1 2.1 0 0 0-2.97 0L4 15.25V20z"></path>
    <path d="M12.5 6.5l5 5"></path>
  </svg>
`;
  var floatingButtonVisible = false;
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
    const editableCandidates = [...document.querySelectorAll('[contenteditable="true"]')].filter(isVisible).sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height);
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
      throw new Error("\u6CA1\u6709\u627E\u5230\u516C\u4F17\u53F7\u6B63\u6587\u7F16\u8F91\u533A\u3002");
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
    <div class="wechat-html-editor-panel" role="dialog" aria-modal="true" aria-label="\u516C\u4F17\u53F7 HTML \u7F16\u8F91\u5668">
      <button class="wechat-html-editor-close" type="button" aria-label="\u5173\u95ED">\xD7</button>
      <div class="wechat-html-editor-body">
        <div class="wechat-html-editor-pane">
          <div class="wechat-html-editor-pane-title">\u63D2\u5165 HTML \u4EE3\u7801</div>
          <textarea class="wechat-html-editor-input" spellcheck="false"></textarea>
        </div>
        <div class="wechat-html-editor-pane">
          <div class="wechat-html-editor-pane-title">\u6548\u679C\u5C55\u793A</div>
          <div class="wechat-html-editor-preview-shell">
            <iframe class="wechat-html-editor-preview-frame" title="HTML preview" sandbox=""></iframe>
          </div>
        </div>
      </div>
      <div class="wechat-html-editor-footer">
        <button class="wechat-html-editor-insert" type="button" data-action="insert">\u63D2\u5165\u5230\u6B63\u6587</button>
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
    button.setAttribute("aria-label", "\u6253\u5F00 HTML \u7F16\u8F91\u5668");
    button.title = "\u6253\u5F00 HTML \u7F16\u8F91\u5668";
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
})();
