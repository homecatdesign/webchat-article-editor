const BLOCKED_TAGS = new Set([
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

const RICH_TEXT_BLOCK_TAG_MAP = new Map([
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
  element.textContent = "\u00A0";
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

  const rules = [...(styleTag.sheet?.cssRules || [])];

  for (const rule of rules) {
    if (rule.type !== documentRef.defaultView.CSSRule.STYLE_RULE) {
      continue;
    }

    const selectors = rule.selectorText
      .split(",")
      .map((selector) => selector.trim())
      .filter(Boolean);

    const matchedElements = new Set();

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

export function renderMarkupToInlineHtml(html, css, documentRef = document) {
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
