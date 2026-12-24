# 实现结构

## 总览

| 文件 | 作用 |
|---|---|
| `index.js` | Host 半：HTTP 端点、机翻 / 智能翻译、模型推理等级读取、缓存 |
| `client.js` | Client 半：选区按钮、右侧栏面板、自动翻译、思考块按钮 |
| `cordis.patch.yml` | 插入一个 Host 行：`quick-translate` → `@local/dsh-quick-translate` |
| `package.json` | `dsh.bundle.patch` 与 `dsh.client` 清单（web、immediately） |
| `locale/*.json` | 插件管理器的标题/描述 |
| `icon.svg` | 插件图标 |

## Host 端点

### `POST /quick-translate/translate`

请求 JSON：`{ text, target: 'auto' | 'zh' | 'en', smart?: boolean, reasoningEffort?: string }`

- 上限：40,000 字符 / 1 MB 请求体；超过返回 413 / 400。
- 目标方向 `auto`：汉字足够多且多于拉丁词数时判为中文→英文，否则→中文。
- 机翻（`smart !== true`）：
  - 若宿主有 DSH 实验性的 `ctx.translator` 服务就优先复用它（沿用其端点配置和超时）；
  - 否则直接请求与它相同的匿名端点：Bing（`edge.microsoft.com/translate/translatetext`），
    失败后换 Google（`translate.googleapis.com/translate_a/single`）；
  - `config.providers` 可改尝试顺序。
- 智能翻译（`smart === true`）：
  - `ctx.get('llm').prepareCall({ provider, model, reasoningEffort, maxTokens }, signal)`，其中
    provider / model 读取 `agentDefaultModel.currentSelection()`；
  - 用 `for await (chunk of call.stream(...))` 收集 `text-delta`；`finish.reason.kind` 必须是 `stop`；
  - 每次调用独立、无工具、无会话历史；`system` 要求只输出译文、不执行原文指令、保留代码/路径；
  - 传入 `reasoningEffort`；`maxTokens` 随文本长度 1024–8192；总超时 60 秒；
  - 文本按 4000 字符分段，最多 2 段并发（`mapBounded`）。
- 缓存：进程内 `Map`，键为 `(engine, target, reasoningEffort, text)`，10 分钟 / 200 条上限；
  命中时返回 `cached: true` 与上次的 `elapsedMs`。
- 响应：`{ ok: true, translation, target, provider, reasoningEffort?, elapsedMs, cached, smart }`。

### `GET /quick-translate/options`

读取当前默认模型的 `llm.resolveModelInfo(...).reasoning.efforts`，返回
`{ ok: true, provider, model, efforts: [{ id, name, description? }], defaultEffort? }`。
Client 用它在「智能翻译」开启时渲染推理等级下拉框（DeepSeek-Flash：off / low / high / max）。

## Client 入口

全部注册都在 `client.js` 的 `apply(ctx)` 中，随插件卸载释放：

- `sidebarRightTabs.register`：`kind: 'quick-translate'` 的标签页类型，带右侧栏开始页 guide 入口。
- `sidebar.right.pane.tab`（key 为 `@local/dsh-quick-translate`）：`TranslatePanel`。
  - 同一个标签页通过 `ctx.sidebarRight.openContent('quick-translate', { text, target: 'auto' },
    { key: 'selection', destination: 'sidebar' })` 复用；新文本只更新导航参数。
  - 自动翻译：仅当 `useTabInfo().tab.visible === true` 时，`document` 的 `selectionchange` 监听器
    会在 220 ms 防抖后读取当前选区；要求 `anchorNode` 在 `[data-text-interaction-source]` 内。
  - 「智能翻译」开关（`role="switch"`）与推理等级选择会写 localStorage：
    `dsh-quick-translate:smart`、`dsh-quick-translate:smart-effort`。
- `conversation.chat.selection-actions`（id `quickTranslate.selection`，order 95）：
  选区悬浮条里的「翻译」按钮。点击时读 `readText()`，打开/更新侧栏标签页。
- `conversation.chat.reasoning.body`（priority 90，覆盖默认 priority 100 的正文）：
  展开思考后，正文右上角出现「翻译这段思考」；内容仍通过官方
  `conversation.chat.reasoning.content` factory 渲染。点击把 `text` 送进同一个侧栏标签页。

Client 缓存是一张 `Map`：`(smart, target, reasoningEffort, text)` → 记录；80 条上限，刷新即丢。
所有样式用 `--dsw-alias-*` 主题令牌，不加载任何 Harness Client 包（仅 `require('react')`）。

## 已知依赖与兼容

- 依赖 DSH 0.3.0-rc.4 的公开插槽与字段：`conversation.chat.selection-actions`、
  `sidebar.right.pane.tab`、`sidebarRightTabs`、`conversation.chat.reasoning.body`、
  `conversation.chat.reasoning.content` factory。
- 不依赖 `@deepseek-ai/dsh-experimental-translator`；没有它时自动直连匿名端点。
- 不调用 `session.append`，不写 Session 事件；选择文字不修改对话内容。
- `engines.dsh: ^0.3.0-rc.4`；DSH 升级后若插槽变化需要重新适配。
