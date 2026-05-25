# WeChat HTML Editor

Chrome 扩展，用于在微信公众号后台文章编辑页中，通过自定义 HTML 内容实现更自由的排版，并将最终效果直接写入正文。

## 产品定位

- 自定义公众号文章排版
- 一键写入公众号后台
- 预览最终效果后再发布

## 当前功能

- 提供正式扩展图标与工具栏入口
- 点击扩展图标后，显示 `自定义编辑` popup
- popup 中可通过 Toggle 控制当前页面是否展示 floating button
- floating button 只在当前公众号后台页面内显示或隐藏
- 点击 floating button 后，打开 HTML 编辑弹窗
- 左侧输入 HTML，右侧在隔离的 `iframe` 中预览效果
- 点击 `插入到正文` 后，用新内容直接覆盖当前正文内容
- 插入前会做一层适配，尽量降低公众号富文本编辑器对 HTML 结构的破坏

## 使用方式

1. 打开 `chrome://extensions`
2. 开启开发者模式
3. 点击 `加载已解压的扩展程序`
4. 选择当前项目目录
5. 在 Chrome 右上角点击扩展图标
6. 打开 `自定义编辑` Toggle
7. 进入微信公众号后台文章编辑页面
8. 点击页面上的 floating button
9. 粘贴或输入 HTML 内容
10. 预览无误后点击 `插入到正文`

## 安装与构建

如果拿到的是项目源码，而不是已经打包好的扩展目录，需要先完成依赖安装和本地构建，才能加载到 Chrome 中使用。

- 只有源码时，不能直接安装
- 必须先生成 `dist/content.js`
- 构建完成后，才能在 `chrome://extensions` 中通过“加载已解压的扩展程序”使用

具体步骤：

1. 运行 `npm install`
2. 运行 `npm run build`
3. 按上面的使用方式加载扩展

## 开发说明

- 修改代码后重新运行 `npm run build`
- 然后回到 `chrome://extensions` 刷新扩展

## 目录说明

- [manifest.json](/Users/chen/Documents/03%20Wechat%20HTML%20editor/manifest.json)：扩展配置
- [src/content/content.js](/Users/chen/Documents/03%20Wechat%20HTML%20editor/src/content/content.js)：页面注入、floating button、编辑弹窗、正文写入
- [src/content/content.css](/Users/chen/Documents/03%20Wechat%20HTML%20editor/src/content/content.css)：页面 UI 样式
- [src/popup/popup.html](/Users/chen/Documents/03%20Wechat%20HTML%20editor/src/popup/popup.html)：扩展 popup 结构
- [src/popup/popup.css](/Users/chen/Documents/03%20Wechat%20HTML%20editor/src/popup/popup.css)：popup 样式
- [src/popup/popup.js](/Users/chen/Documents/03%20Wechat%20HTML%20editor/src/popup/popup.js)：popup Toggle 逻辑
- [src/shared/inline-render.js](/Users/chen/Documents/03%20Wechat%20HTML%20editor/src/shared/inline-render.js)：HTML 适配与写入前处理
- [src/shared/preview-frame.js](/Users/chen/Documents/03%20Wechat%20HTML%20editor/src/shared/preview-frame.js)：右侧预览 iframe 文档

## 注意事项

- 当前扩展只对 `https://mp.weixin.qq.com/*` 生效
- Toggle 控制的是“当前页面”上的 floating button，不是全局永久开关
- 公众号后台是富文本编辑器，不是完整网页容器，因此插入前需要做结构适配
- 某些极复杂网页结构在公众号编辑器里仍可能被重排，建议优先使用较稳定的排版结构

## 验证

- 测试命令：`npm test`
- 构建命令：`npm run build`
