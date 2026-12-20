# Tuzi Image Studio for DeepSeek Harness

![showcase](https://github.com/kant799/dsh-plugin-tuzi-image/blob/main/showcas.png?raw=true)

一个面向 DeepSeek Harness（DSH）的兔子 API 图像生成插件。它同时提供：

- 左侧主导航里的可视化 **画板工坊**（Canvas Studio），可绑定一个本地「画板项目」文件夹；
- 注册给 Agent 的 `tuzi_generate_image` 工具。

插件直接从 Tuzi 的 `/v1/models` 读取当前 API Key 可用的模型，不需要维护固定的模型白名单。

> 本项目是独立实现，基于 [tuziapi/tuzi-skills](https://github.com/tuziapi/tuzi-skills) 中 `tuzi-image-gen` 的 Tuzi 协议整理而成。

## 功能

- **动态上游模型目录**
  - 请求 `GET {TUZI_BASE_URL}/models`，展示当前 Key 可调用的模型。
  - 默认按模型 ID 规则筛选出可能用于图像生成的模型；可搜索、刷新、打开“显示全部上游模型”。
  - 上游列表做 2 分钟内存缓存；手动刷新会绕过缓存。
  - 已知 Gemini Image、GPT Image、Seedream 模型使用内置参数适配，其中 `gpt-image-2.6` 与 `gemini-nano-banana-3` 已按 Tuzi 文档和官方参数单独适配；未知模型提供自动尺寸和通用画幅控制。

- **画板工坊与项目文件夹绑定**
  - 入口位于 DSH 左侧主导航（插件、自动化任务附近），不再占用输入框工具栏；点击后直接在主面板中使用完整画板，而不是弹窗。
  - 首次打开时会引导选择一个本地文件夹作为 **画板项目文件夹**；绑定后，面板顶栏显示完整路径，并可随时 **更换文件夹** 或 **解绑项目**。
  - 绑定保存在当前浏览器 `localStorage` 的 `tuziImageStudio:projectBinding:v1` 键中，只包含文件夹路径与显示名，不包含 API Key，也不跨设备同步。
  - 绑定文件夹是该画板的项目根目录：生成结果保存到 `<项目文件夹>/tuzi-images/`，导入的参考图保存到 `<项目文件夹>/tuzi-images/references/`，`@` 图片搜索、预览与“打开所在文件夹”也都限定在这个项目文件夹内。
  - 画板工坊不会修改或删除绑定文件夹中已有的文件；解绑只会移除浏览器的绑定，不会删除任何图片。

- **模型置顶与完整名称**
  - 每张模型卡片右下角有独立星标，点击即可置顶 / 取消置顶。
  - 置顶模型排在列表前面，新置顶优先；搜索和“显示全部”时仍保持置顶优先。
  - 置顶 ID 保存在浏览器 `localStorage` 的 `tuziImageStudio:pinnedModels:v1` 键中，最多 100 个，不跨设备同步。
  - 模型区显示“当前模型”完整名称与完整模型 ID；长 ID 会自动换行，不被省略号截断。

- **参考图直接粘贴 / 拖入**
  - 描述框支持粘贴剪贴板图片、拖入本地图片，也提供“选择图片”按钮和项目文件夹内相对路径输入。
  - 图片按添加顺序编号为 **图一、图二…**（英文界面为 Image 1、Image 2…），并按同一顺序通过 `reference_images` 传给 Tuzi。
  - 描述框下方显示“图一 / 图二”等按钮，点击即可把对应指代插入当前光标位置。
  - 在描述框输入 `@` 可按文件名或路径搜索已绑定项目文件夹内的图片；用上下键选择、回车 / Tab 确认，或鼠标点击。选中后自动加入参考图，并把 `@查询` 替换成对应的“图N”指代。
  - 导入的参考图保存到绑定项目文件夹的 `tuzi-images/references/`。
  - 当前没有列表内拖拽重排；需要调整顺序时请移除后重新添加。

- **自动尺寸**
  - 画幅比例默认“自动”，Gemini 清晰度默认“自动”，Seedream 输出尺寸默认“自动”。
  - 选择自动时，请求会省略对应的 `size`、`quality` 或 `image_size` 字段，让模型结合提示词与参考图决定。
  - 需要固定构图时仍可选择 `16:9`、`1K`、`2K` 等显式参数。

- **GPT-Image-2.6 与 Gemini Nano Banana 3 参数适配**
  - `gpt-image-2.6`（以及 `gpt-image-2.6-flare` / `gpt-image-2.6-sunburst` 等 2.6 变体）：模型卡片不再显示“内置适配表之外”。输出尺寸提供 `auto` 和 `1024x1024`、`1536x1024`、`1024x1536`、`1536x864`、`864x1536`、`2048x2048`、`2560x1440`、`1440x2560`、`3840x2160`、`2160x3840` 等像素选项；生成质量提供 `auto`、`low`、`medium`、`high`、`xhigh`、`max`；规划复杂度提供 `auto`、`low`、`medium`、`high`；背景提供 `auto`、`opaque`、`transparent`。画布上选择显式尺寸时以 `size` 发送，不发送 `aspect_ratio` 或 `resolution`；参考图编辑使用 multipart `/v1/images/edits`。
  - `gemini-nano-banana-3`：画幅提供 `auto` 以及官方 14 组画幅（`1:1`、`16:9`、`9:16`、`4:3`、`3:4`、`3:2`、`2:3`、`5:4`、`4:5`、`21:9`、`1:4`、`4:1`、`1:8`、`8:1`）；清晰度提供 `auto`、`1K`、`2K`、`4K`、`8K`；背景提供 `auto`、`opaque`、`transparent`。请求时画幅以 `size`（例如 `16:9`）发送，清晰度以 `resolution` 发送，不再使用旧的 `quality` 字段；最多支持 14 张参考图。
  - 两个模型选择“自动”时都会省略对应字段，让 Tuzi 使用其上游默认值；`gpt-image-2.6` 会严格校验宽高均为 16 的倍数、宽高比不超过 3:1、最长边不超过 3840px、总像素在 655,360–8,294,400 之间。

- **生成与结果**
  - 支持 Tuzi 同步 `/images/generations`、GPT Image 的 multipart `/images/edits`、异步 `/v1/videos` 任务与轮询。
  - 画板工坊显示阶段提示、已等待时间、取消按钮、大图预览、分辨率、文件大小、保存路径、复制路径、**打开所在文件夹**、查看原图、下载和“再生成一张”。点击“打开所在文件夹”会让系统文件管理器打开保存目录并尽量选中该图片（Windows 资源管理器使用 `/select`，macOS Finder 使用 `open -R`，Linux 打开所在目录）。
  - 保留当前页面最近 6 张结果的历史缩略图；刷新页面后历史清空，但文件仍留在绑定的项目文件夹中。
  - 界面文案支持中文 / 英文；图标、locale 与界面均随插件包提供。

## 环境要求

- DeepSeek Harness `^0.3.0-rc.2`
- Node.js `>=22`（仅用于本地测试和语法检查；插件本身没有构建步骤）
- 无需安装第三方 npm 依赖
- 兔子 API 的模型调用密钥

## 安装

克隆或下载本仓库后，在 DSH 的 **Plugins** 页面使用 **Add plugin** 添加本地仓库目录，并启用插件。刷新或重启 DSH 后，左侧主导航（插件、自动化任务附近）应出现 **画板工坊** 入口；Agent 工具列表中应出现 `tuzi_generate_image`。

也可以在带有 `plugin_manager` 工具的环境中执行 `install_bundle`，目标参数为本仓库目录的路径。

插件加载的是本地目录，不依赖 npm 发布。仓库没有硬编码任何机器路径。

## 配置 API Key

不要把密钥写进插件配置、项目绑定或提交到 Git。可以在当前工作区、绑定的画板项目文件夹或用户目录创建 `.tuzi-skills/.env`；多个画板项目共用密钥时推荐使用用户目录 `~/.tuzi-skills/.env`：

```dotenv
TUZI_API_KEY=sk-your-tuzi-api-key
```

也可以在启动 DSH 前设置进程环境变量 `TUZI_API_KEY`。密钥申请地址：<https://api.tu-zi.com/token>。

仓库提供了 [`.tuzi-skills/.env.example`](.tuzi-skills/.env.example) 作为模板。复制为 `.tuzi-skills/.env` 后填入自己的 Key；真实 `.env` 已被 `.gitignore` 忽略。

读取顺序：

1. DSH 凭据服务中与 `apiKeyEnv` 同名的引用
2. 进程环境变量
3. 当前工作区或绑定的画板项目文件夹下的 `.tuzi-skills/.env`
4. 用户目录 `.tuzi-skills/.env`

密钥只在调用时读取，不会写入工具结果、浏览器存储或日志。

## 使用画板工坊

1. 点击 DSH 左侧主导航中的 **画板工坊**，主面板会直接打开完整画板。
2. 首次使用时点击 **选择项目文件夹**，在系统目录选择器中选择一个本地文件夹并确认绑定。绑定后，顶栏的“画板项目文件夹”会显示完整路径，可点击 **更换文件夹** 或 **解绑项目**。
3. 在模型区搜索、刷新或选择模型；点击卡片右下角星标可置顶。模型列表下方显示完整的“当前模型”信息。
4. 在描述框输入提示词；直接粘贴或拖入图片作为参考图，或使用“选择图片”/项目内相对路径输入。输入 `@` 会弹出当前项目文件夹的图片搜索框，按名称或路径筛选后用上下键和回车（或 Tab / 点击）选择。新图片按添加顺序编号，提示词下方出现“图一 / 图二…”按钮。
5. 选择画幅、清晰度或输出尺寸；默认全部支持自动。
6. 点击 **生成图片** 或按 `Ctrl / ⌘ + Enter`。生成期间模型和参数会锁定。
7. 在右侧查看结果，并复制路径、打开所在文件夹、查看原图、下载或使用当前设置再生成一张。

画板工坊接口与 Agent 工具共用同一套 Tuzi 请求、参数校验和密钥读取逻辑；画板工坊使用绑定的项目文件夹作为工作区。所有画板路由只允许本机 owner 访问。

## 通过 Agent 工具使用

工具名称：`tuzi_generate_image`

Agent 工具仍以当前会话工作区为读写根目录；只有主面板里的画板工坊使用绑定的画板项目文件夹。需要让 Agent 也读写同一个画板项目时，把该文件夹作为会话工作区打开即可。

| 参数 | 必填 | 说明 |
| --- | --- | --- |
| `prompt` | 是 | 提示词 |
| `output_path` | 否 | 当前工作区内的相对路径；不能越出工作区，不能覆盖已有文件；省略时保存到 `tuzi-images/` 下的唯一文件名 |
| `model` | 否 | 任意 Tuzi 可调用模型 ID；省略时使用配置、`EXTEND.md`、`TUZI_IMAGE_MODEL` 或内置默认值 |
| `aspect_ratio` | 否 | 如 `16:9`、`1:1`、`9:16`；`auto` 或省略表示不指定比例 |
| `size` | 否 | 显式像素尺寸（如 `2048x1152`）、模型尺寸预设（如 `2K`），或 `auto` |
| `quality` | 否 | 旧 Tuzi Gemini 模型：`normal`（映射为 `1k`）、`2k` 或 `auto`；`gpt-image-2.6`：`auto`、`low`、`medium`、`high`、`xhigh`、`max`；未指定时按模型采用对应默认值 |
| `image_size` | 否 | `1K`、`2K`、`4K` 或 `8K`；`gemini-nano-banana-3` 会以 `resolution` 发送（支持 8K），其他 Gemini 模型按原有质量映射处理 |
| `background` | 否 | `auto`、`opaque` 或 `transparent`，仅对 `gpt-image-2.6` 和 `gemini-nano-banana-3` 适配；`auto` 时省略字段 |
| `complexity` | 否 | `auto`、`low`、`medium` 或 `high`，仅 `gpt-image-2.6` 支持；`auto` 时省略字段（上游默认 `high`） |
| `reference_images` | 否 | 工作区内的参考图路径数组，**数组顺序即传入顺序**；支持 PNG / JPEG / WebP / GIF，单张上限 20 MiB |

使用自动尺寸和参考图的示例：

```json
{
  "prompt": "Use 图一 as the astronaut cat and 图二 as a small red planet, cinematic illustration",
  "size": "auto",
  "quality": "auto",
  "reference_images": [
    "tuzi-images/references/ref-001.png",
    "tuzi-images/references/ref-002.png"
  ]
}
```

返回值包含保存路径、模型、媒体类型和字节数；异步模型还返回 `taskId`。有附件服务时会附上图标预览。每次调用只保存 API 返回的第一张图片。

## 自动尺寸的请求行为

| 调用路径 | 自动时的请求行为 |
| --- | --- |
| 同步 Gemini / 通用模型 | 省略 `size`；`quality: "auto"` 时省略 `quality` |
| GPT Image edits | 省略 multipart 的 `size`；对应清晰度也省略 |
| Seedream | 省略 `size` |
| 异步 `/v1/videos` | 省略表单里的 `size` |

两个新适配模型的显式请求字段：

| 模型 | 请求字段 | 自动时的行为 |
| --- | --- | --- |
| `gpt-image-2.6` | `size`（像素尺寸）、`quality`（low–max）、`background`、`complexity` | 对应字段省略；不发送 `response_format` |
| `gemini-nano-banana-3` | `size`（如 `16:9`）、`resolution`（`1K`–`8K`）、`background` | 对应字段省略；仍使用 `response_format: "url"` |

是否真正根据参考图自适应由具体上游模型决定。如果某个模型强制要求尺寸，Tuzi 会返回错误；此时改用显式尺寸即可。

## 插件配置

常用设置通过画板工坊、工具参数、环境变量或 `EXTEND.md` 完成。下面的高级字段可写在 bundle `cordis.patch.yml` 对应插入行的 `config` 中。插件当前不导出 Schemastery 表单 schema，因此插件设置页不会自动生成这些字段。

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `apiKeyEnv` | `TUZI_API_KEY` | 要读取的环境变量 / 凭据引用名 |
| `baseUrl` | `https://api.tu-zi.com/v1` | 自定义 Tuzi 兼容端点，优先级高于 `TUZI_BASE_URL` |
| `model` | 未设置 | 默认模型，优先级高于 `EXTEND.md` 和 `TUZI_IMAGE_MODEL` |
| `quality` | 未设置（旧模型按 `2k`，新适配模型按 `auto`） | 默认质量预设，可设为 `normal`、`2k`、`auto`、`low`、`medium`、`high`、`xhigh` 或 `max` |
| `imageSize` | 未设置 | 默认分辨率标签，可设为 `1K`、`2K`、`4K` 或 `8K`，仅在支持该参数的模型上生效 |
| `timeoutMs` | `1860000` | 工具调用超时预算（毫秒），覆盖异步模型最长 30 分钟轮询 |
| `pollIntervalMs` | `5000` | 异步任务轮询间隔（毫秒） |
| `maxPollAttempts` | `360` | 异步任务最大轮询次数 |
| `attachImage` | `true` | 有附件服务时是否返回内嵌图片预览 |

例如将插入行配置设为 `{ "model": "gemini-3.1-flash-image-preview" }` 可改变默认模型；单次工具调用里的 `model` 参数优先级最高。

## 代码结构

| 路径 | 作用 |
| --- | --- |
| `index.js` | DSH Host 插件入口；注册 Agent 工具与 owner-only HTTP 路由（`/tuzi-image/status`、`/models`、`/files`、`/generate`、`/upload`、`/file`、`/reveal`）；画板路由支持通过 `project` 指定已绑定的项目文件夹 |
| `lib/tuzi.js` | Tuzi 协议客户端：模型家族与尺寸规则、同步 / GPT edits / 异步请求、响应解析 |
| `client.js` | 浏览器端模块：左侧主导航入口、主面板画板、项目文件夹绑定、模型卡片、置顶、参考图粘贴/拖入、自动尺寸、预览与历史、中英文词典 |
| `cordis.patch.yml` | DSH bundle patch，插入 Host 插件行 |
| `locale/` | 插件管理页使用的中英文元数据 |
| `icon.svg` | 插件图标 |
| `test/tuzi.test.js` | 使用本地模拟 HTTP 服务的自动测试（不需要真实 API Key） |
| `.tuzi-skills/.env.example` | 工作区密钥文件模板 |
| `.github/workflows/test.yml` | GitHub Actions 测试工作流 |
| `SECURITY.md` | 安全策略与密钥泄露处理说明 |
| `LICENSE` | MIT 许可证 |

## 安全与隐私

- 插件不存储、不回显 API Key；密钥只从 DSH 凭据、环境变量或 `.tuzi-skills/.env` 解析。浏览器本地只保存置顶模型与项目文件夹路径，不保存密钥。
- 画板项目文件夹路径只保存在当前浏览器 `localStorage`，由用户通过系统目录选择器显式指定；所有画板读写都会解析真实路径并限制在该项目文件夹内，拒绝通过 `..`、符号链接或绝对路径越界。
- 会话工具的工作区读写会做路径包含检查与 symlink 检查；拒绝覆盖已有文件、拒绝工作区外路径、只读沙箱下拒绝写入。画板工坊使用用户显式绑定的项目文件夹，不受会话只读沙箱影响。
- 上传、模型查询、生成、状态和预览路由只允许本机 owner 访问；请求体有大小上限，参考图单张不超过 20 MiB。
- “打开所在文件夹”只接受当前画板项目文件夹（或会话工作区）内确实存在的图片文件，由 Host 使用固定的系统文件管理器命令打开；不接受任意路径、任意文件类型或用户提供的命令。
- 提示词、参考图和生成参数会发送给配置的 Tuzi API；使用前请确认上游的隐私与数据保留政策。
- 仓库的 `.gitignore` 已忽略 `.tuzi-skills` 中的本地配置、`.env`、`node_modules`、生成图片目录和常见系统文件。
- 提交 issue、日志或截图前请先移除 API Key、本机绝对路径、工作区名称和其他个人信息。截图中的文件路径与凭据状态也可能泄露本地环境。

如果怀疑 API Key 已泄露，请立即在 <https://api.tu-zi.com/token> 吊销并重新生成，再检查提交历史和日志。更多说明见 [SECURITY.md](SECURITY.md)。

## 已知边界

- 仅支持 Tuzi，不包含原仓库的 Google、OpenAI、DashScope、Replicate 直连。
- `/v1/models` 只返回模型 `id` 与 `owned_by`，没有能力元数据；插件按 ID 规则判断图像模型，打开“显示全部”可能看到不能用于图片接口的聊天或视频模型。
- 未知模型默认使用自动尺寸与通用画幅；具体参数支持以 Tuzi API 为准。
- 不自动重试生成 POST，避免重复扣费或重复提交异步任务。
- 参考图不自动压缩；单张上限 20 MiB。
- 每次调用只保存一张图片；没有 `n > 1` 和多服务商切换。
- `gpt-image-2.6` 当前未暴露 `output_format`、`frame_count`、`frame_duration_ms`、`svg`、`markup` 等高级输入；本插件通过固定链路的 `size`、`quality`、`background`、`complexity` 和参考图进行适配。
- `gemini-nano-banana-3` 的 8K 选项走同步生成；Tuzi 文档建议较大尺寸使用异步 `/v1/videos`。同步下载单张图片仍受 64 MiB 上限约束，超出时请使用较小分辨率或上游异步方式。
- 工作区和临时文件只支持本地 execution host。
- `@` 图片搜索只扫描当前绑定的画板项目文件夹，最多返回 40 个结果；会跳过隐藏目录、`.git`、`node_modules`、`.tuzi-skills` 以及插件内部生成的 `tuzi-images/references/` 副本目录。
- 画板工坊的结果历史在页面内存中，切换或解绑项目会清空当前页面里的参考图与历史（不会删除文件）；置顶偏好和项目绑定在本浏览器 `localStorage` 中，不同步到其他设备。
- 深色主题、窄屏布局和读屏行为尚未逐项实机验证。

## 开发与测试

```bash
node test/tuzi.test.js
```

或：

```bash
npm test
npm run check
```

测试共 14 项，覆盖模型与尺寸规则、`gpt-image-2.6` 与 `gemini-nano-banana-3` 的请求字段和校验、自动尺寸字段省略、上游模型发现与筛选、画板路由权限与缓存、项目文件夹模式下的状态 / 生成 / 预览 / 上传 / 搜索 / 打开文件夹、参考图上传、打开文件夹命令、同步 / GPT edits / 异步请求、词典对齐和图片格式识别。测试使用本地 HTTP 服务，不消耗真实 Tuzi 额度。

## 许可证

[MIT](LICENSE)

## 致谢

- [tuziapi/tuzi-skills](https://github.com/tuziapi/tuzi-skills) 及其 `tuzi-image-gen` 实现，提供了 Tuzi 请求协议与模型参数规则的参考。
- [DeepSeek Harness](https://github.com/deepseek-ai) 提供插件、工具与客户端 UI 扩展机制。
