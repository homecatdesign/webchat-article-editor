export function createPreviewFrameDocument(html, css) {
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
