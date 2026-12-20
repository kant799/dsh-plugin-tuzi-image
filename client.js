window.__ModuleLoader__.load({
  id: '@local/tuzi-image-gen',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React
    const NS = 'tuziImageStudio'
    const COMMON_RATIOS = ['1:1', '4:3', '3:4', '16:9', '9:16', '3:2', '2:3', '21:9']
    const GPT_IMAGE_26_SIZES = [
      'auto', '1024x1024', '1536x1024', '1024x1536', '1536x864', '864x1536',
      '2048x2048', '2560x1440', '1440x2560', '3840x2160', '2160x3840',
    ]
    const GPT_IMAGE_26_QUALITIES = ['auto', 'low', 'medium', 'high', 'xhigh', 'max']
    const GPT_IMAGE_26_COMPLEXITIES = ['auto', 'low', 'medium', 'high']
    const NANO_BANANA_3_RATIOS = [
      'auto', '1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3',
      '5:4', '4:5', '21:9', '1:4', '4:1', '1:8', '8:1',
    ]
    const BACKGROUND_OPTIONS = ['auto', 'opaque', 'transparent']

    const DICTIONARY = {
      zh: {
        trigger: '画板工坊',
        triggerAria: '打开 Tuzi 画板工坊',
        title: 'Tuzi 画板工坊',
        subtitle: '以项目文件夹为画板，从想法到画面',
        close: '关闭画板工坊',
        panelLabel: '画板工坊',
        projectLabel: '画板项目',
        projectBindTitle: '为画板项目绑定文件夹',
        projectBindCopy: '选择一个本地项目文件夹作为这块画板的工作区。生成的图片、导入的参考图和 @ 引用的素材都会围绕这个文件夹保存与读取。',
        projectBindHint: '绑定只保存在当前浏览器；可随时更换或解绑。API Key 仍由 DSH 凭据、环境变量或 .tuzi-skills/.env 提供。',
        projectChoose: '选择项目文件夹',
        projectOpening: '正在选择…',
        projectBoundLabel: '画板项目文件夹',
        projectChange: '更换文件夹',
        projectUnbind: '解绑项目',
        projectBindFailed: '绑定项目文件夹失败：',
        projectUnavailable: '绑定的画板项目文件夹不可用，请重新选择文件夹。',
        modelHeading: '选择模型',
        modelHint: '按场景选择画质与速度',
        modelsLoading: '正在读取 Tuzi 上游模型…',
        modelsError: '读取模型列表失败：',
        modelsRetry: '重试',
        modelsRefresh: '刷新模型',
        modelsSearchPlaceholder: '搜索模型名称或 ID…',
        modelsShowAll: '显示全部上游模型',
        modelsAllHint: '“全部”包含非图像模型，仅供尝试 Tuzi 新上线的型号。',
        modelsEmpty: '没有匹配的模型',
        modelsCount: 'Tuzi 上游 · {count} 个可用',
        currentModelLabel: '当前模型',
        pinModel: '置顶模型',
        unpinModel: '取消置顶',
        badgeUpstream: '上游模型',
        upstreamSummary: '来自 Tuzi 上游列表',
        upstreamDetail: '该型号不在内置适配表中；界面默认提供画幅和自动尺寸，具体参数支持以 Tuzi API 为准。',
        promptHeading: '描述画面',
        promptPlaceholder: '例如：雨后的江南小巷，青石板倒映暖黄灯笼，电影感构图，细腻光影…',
        promptHint: '主体 + 场景 + 光线 + 风格，描述越具体越好',
        promptPasteHint: '可粘贴或拖入图片，输入 @ 引用工作区图片',
        promptTooLong: '提示词超过 4000 字上限',
        mentionLoading: '正在查找工作区图片…',
        mentionEmpty: '没有匹配的工作区图片',
        mentionHint: '从工作区选择图片并加入参考图',
        mentionError: '查找图片失败：',
        mentionLabel: '工作区图片引用',
        settingsHeading: '生成设置',
        aspectLabel: '画幅比例',
        auto: '自动',
        resolutionLabel: '清晰度',
        qualityLabel: '生成质量',
        sizeLabel: '输出尺寸',
        builtin: '模型内置分辨率',
        builtinNote: '清晰度已经写在模型里，无需额外选择。',
        referencesHeading: '参考图',
        referencePlaceholder: '或输入工作区内的图片路径…',
        referenceHint: '在描述框中粘贴或拖入图片，顺序即“图一、图二…”的传入顺序。',
        referenceUploading: '正在导入参考图…',
        referenceUploadFailed: '参考图导入失败：',
        referenceUnsupported: '仅支持 PNG、JPEG、WebP 或 GIF 图片',
        referenceTooLargeFile: '图片超过 20 MiB 上限',
        referenceAdd: '添加',
        referenceChoose: '选择图片',
        referenceEmpty: '可选：添加参考图进行风格迁移、角色一致性或参考图改图',
        referenceLimit: '最多 14 张参考图',
        referenceExists: '这张参考图已经添加过了',
        referenceTooMany: '参考图已达上限',
        refMentionLabel: '点击插入提示词',
        refLabel: '图{n}',
        generate: '生成图片',
        generating: '正在生成…',
        cancel: '取消',
        regenerate: '再生成一张',
        shortcut: 'Ctrl / ⌘ + Enter 快速生成',
        stageHeading: '作品预览',
        emptyTitle: '你的下一张图，会出现在这里',
        emptyBody: '挑选模型、写下画面，让 Tuzi 把它变成图像。',
        stageTip: '写清主体、环境、光线和风格，出图会更稳定。',
        waiting: '正在与 Tuzi 通信',
        elapsed: '已等待',
        stage0: '正在连接 Tuzi API…',
        stage1: '正在生成画面…',
        stage2: '正在细化细节与光影…',
        stage3: '复杂提示词需要一点时间，请稍候…',
        statusLoading: '读取配置中',
        statusReady: '凭据已就绪',
        statusNoKey: '尚未配置 Tuzi API Key。请在 .tuzi-skills/.env 中设置 TUZI_API_KEY 后重试。',
        statusConfigError: '读取插件状态失败：',
        workspaceLabel: '工作区',
        previewAlt: 'Tuzi 生成的图像',
        previewBroken: '预览加载失败，文件仍保存在工作区。',
        openOriginal: '查看原图',
        download: '下载',
        openFolder: '打开所在文件夹',
        revealing: '正在打开…',
        revealed: '已在文件夹中显示',
        revealFailed: '打开文件夹失败：',
        copyPath: '复制路径',
        copied: '路径已复制',
        copyFailed: '复制失败，请手动复制路径',
        historyHeading: '本次结果',
        resultStatus: '生成完成',
        requestCancelled: '已取消本次生成。',
        requestFailed: '生成失败：',
        networkError: '网络请求失败，请确认 DSH 仍在运行。',
        badgeRecommended: '推荐',
        badgeFast: '快速',
        badgeVip: '4K · VIP',
        badgeEdit: '精准编辑',
        badgeChinese: '中文海报',
        badgeAsync: '异步',
        badgeCustom: '自定义',
        badgeNew: '新适配',
        proSummary: '旗舰画质 · 成品封面与海报',
        proDetail: '人物、文字与复杂构图表现稳定，支持 1K–4K 和参考图。',
        flashSummary: '响应更快 · 草稿与批量创作',
        flashDetail: '支持 1K–4K、更多极端画幅与参考图。',
        vipSummary: '内置 4K · 成品直出',
        vipDetail: '适合封面、印刷物料与大幅海报。',
        gptSummary: '指令遵循 · 参考图精修',
        gptDetail: '擅长文字渲染和图片编辑，按 GPT Image 2 规则计算尺寸。',
        gpt26Summary: '新一代 GPT Image · 多档画质与复杂度',
        gpt26Detail: '支持 low / medium / high / xhigh / max 画质、low–high 规划复杂度与透明背景；按 GPT-Image-2.6 的像素规则以 size 传参。',
        nanoBanana3Summary: '1K–8K · 14 组画幅 · 透明背景',
        nanoBanana3Detail: 'OpenAI 兼容图像接口：画幅以 size 传入，清晰度通过 resolution 传 1K/2K/4K/8K，最多支持 14 张参考图。',
        seedreamSummary: '中文海报 · 2K / 3K 输出',
        seedreamDetail: '适合中文海报与商业视觉，请使用尺寸预设。',
        asyncSummary: '后台生成 · 自动取回结果',
        asyncDetail: '适合耗时较长的高质量生成，模型内置 2K。',
        customAlias: '来自插件配置的默认模型',
        customSummary: '当前配置的自定义模型',
        resolution1k: '1K 标准',
        resolution2k: '2K 高清',
        resolution4k: '4K 超清',
        resolution8k: '8K 超清',
        qualityNormal: '标准 · 1K',
        quality2k: '高清 · 2K',
        qualityLow: '低档',
        qualityMedium: '中档',
        qualityHigh: '高档',
        qualityXhigh: '超高档',
        qualityMax: '最高档',
        backgroundLabel: '背景',
        backgroundOpaque: '不透明',
        backgroundTransparent: '透明',
        complexityLabel: '规划复杂度',
        complexityLow: '低',
        complexityMedium: '中',
        complexityHigh: '高',
        workspacePrefix: '工作区',
        errorKey: 'Tuzi API Key 尚未配置，请检查 DSH 凭据或 .tuzi-skills/.env。',
        errorReadonly: '当前是只读沙箱，请切换到可写模式后再生成。',
        errorExists: '目标文件已存在，请更换保存路径。',
        errorRemote: '当前会话使用远程执行主机，画板工坊暂时只支持本地项目文件夹。',
      },
      en: {
        trigger: 'Canvas studio',
        triggerAria: 'Open the Tuzi canvas studio',
        title: 'Tuzi canvas studio',
        subtitle: 'A project-backed canvas for turning ideas into images',
        close: 'Close canvas studio',
        panelLabel: 'Canvas Studio',
        projectLabel: 'Artboard project',
        projectBindTitle: 'Bind a folder to your artboard project',
        projectBindCopy: 'Choose a local project folder as the canvas workspace. Generated images, imported references, and @ mentions are saved to and read from this folder.',
        projectBindHint: 'The binding stays in this browser and can be changed or removed anytime. The API key still comes from DSH credentials, environment variables, or .tuzi-skills/.env.',
        projectChoose: 'Choose project folder',
        projectOpening: 'Choosing…',
        projectBoundLabel: 'Artboard project folder',
        projectChange: 'Change folder',
        projectUnbind: 'Unbind project',
        projectBindFailed: 'Could not bind the project folder: ',
        projectUnavailable: 'The bound artboard project folder is unavailable. Choose a folder again.',
        modelHeading: 'Choose a model',
        modelHint: 'Match quality and speed to the task',
        modelsLoading: 'Loading models from Tuzi…',
        modelsError: 'Could not load the model list: ',
        modelsRetry: 'Retry',
        modelsRefresh: 'Refresh models',
        modelsSearchPlaceholder: 'Search model name or ID…',
        modelsShowAll: 'Show all upstream models',
        modelsAllHint: '“All” includes non-image models, for trying newly listed Tuzi IDs.',
        modelsEmpty: 'No matching models',
        modelsCount: 'Tuzi upstream · {count} available',
        currentModelLabel: 'Current model',
        pinModel: 'Pin model',
        unpinModel: 'Unpin model',
        badgeUpstream: 'Upstream',
        upstreamSummary: 'From the Tuzi upstream list',
        upstreamDetail: 'This ID is outside the built-in adapter list. Aspect-ratio and auto-size controls are offered by default; parameter support depends on Tuzi.',
        promptHeading: 'Describe the image',
        promptPlaceholder: 'For example: a rain-washed Jiangnan alley, warm lanterns reflected in wet stone, cinematic composition, fine light and shadow…',
        promptHint: 'Subject + setting + light + style. More specific prompts usually work better.',
        promptPasteHint: 'Paste or drop images, or type @ to pick from the workspace',
        promptTooLong: 'Prompt exceeds the 4,000-character limit',
        mentionLoading: 'Searching workspace images…',
        mentionEmpty: 'No matching workspace images',
        mentionHint: 'Choose a workspace image and add it as a reference',
        mentionError: 'Could not search images: ',
        mentionLabel: 'Workspace image mentions',
        settingsHeading: 'Generation settings',
        aspectLabel: 'Aspect ratio',
        auto: 'Auto',
        resolutionLabel: 'Resolution',
        qualityLabel: 'Quality',
        sizeLabel: 'Output size',
        builtin: 'Resolution is built into this model',
        builtinNote: 'No extra resolution choice is needed for this model.',
        referencesHeading: 'Reference images',
        referencePlaceholder: 'Or enter a workspace image path…',
        referenceHint: 'Paste or drop images into the description; their order becomes Image 1, Image 2, …',
        referenceUploading: 'Importing reference images…',
        referenceUploadFailed: 'Reference import failed: ',
        referenceUnsupported: 'Only PNG, JPEG, WebP, or GIF images are supported',
        referenceTooLargeFile: 'Image exceeds the 20 MiB limit',
        referenceAdd: 'Add',
        referenceChoose: 'Choose images',
        referenceEmpty: 'Optional: add references for style transfer, character consistency, or reference-guided editing',
        referenceLimit: 'Up to 14 reference images',
        referenceExists: 'That reference image is already added',
        referenceTooMany: 'Reference image limit reached',
        refMentionLabel: 'Insert into prompt',
        refLabel: 'Image {n}',
        generate: 'Generate image',
        generating: 'Generating…',
        cancel: 'Cancel',
        regenerate: 'Generate another',
        shortcut: 'Ctrl / ⌘ + Enter to generate',
        stageHeading: 'Preview',
        emptyTitle: 'Your next image will appear here',
        emptyBody: 'Pick a model, describe the scene, and let Tuzi bring it to life.',
        stageTip: 'Name the subject, setting, lighting, and style for more predictable results.',
        waiting: 'Talking to Tuzi',
        elapsed: 'Elapsed',
        stage0: 'Connecting to the Tuzi API…',
        stage1: 'Creating the image…',
        stage2: 'Refining detail and lighting…',
        stage3: 'Complex prompts can take a little longer. Please hold on…',
        statusLoading: 'Reading configuration',
        statusReady: 'Credentials ready',
        statusNoKey: 'No Tuzi API key is configured. Set TUZI_API_KEY in .tuzi-skills/.env and try again.',
        statusConfigError: 'Could not read plugin status: ',
        workspaceLabel: 'Workspace',
        previewAlt: 'Image generated by Tuzi',
        previewBroken: 'Preview failed to load. The file is still saved in your workspace.',
        openOriginal: 'Open original',
        download: 'Download',
        openFolder: 'Show in folder',
        revealing: 'Opening…',
        revealed: 'Revealed in folder',
        revealFailed: 'Could not open the folder: ',
        copyPath: 'Copy path',
        copied: 'Path copied',
        copyFailed: 'Copy failed. Please copy the path manually.',
        historyHeading: 'This session',
        resultStatus: 'Generated',
        requestCancelled: 'Generation cancelled.',
        requestFailed: 'Generation failed: ',
        networkError: 'The request failed. Check that DSH is still running.',
        badgeRecommended: 'Recommended',
        badgeFast: 'Fast',
        badgeVip: '4K · VIP',
        badgeEdit: 'Precise edits',
        badgeChinese: 'Chinese posters',
        badgeAsync: 'Async',
        badgeCustom: 'Custom',
        badgeNew: 'New',
        proSummary: 'Flagship quality for final art',
        proDetail: 'Strong with people, text, and complex compositions. Supports 1K–4K and reference images.',
        flashSummary: 'Faster drafts and batches',
        flashDetail: 'Supports 1K–4K, additional extreme ratios, and reference images.',
        vipSummary: 'Built-in 4K output',
        vipDetail: 'Made for covers, print assets, and large posters.',
        gptSummary: 'Precise edits, strong text',
        gptDetail: 'Strong text rendering and image editing, with GPT Image 2 size rules.',
        gpt26Summary: 'Next-gen GPT Image · quality and complexity',
        gpt26Detail: 'Supports low / medium / high / xhigh / max quality, low–high planning complexity, and transparent backgrounds; sends pixel sizes using GPT-Image-2.6 constraints.',
        nanoBanana3Summary: '1K–8K · 14 aspect ratios · transparent backgrounds',
        nanoBanana3Detail: 'OpenAI-compatible image endpoint: aspect ratio is sent as size and resolution as 1K/2K/4K/8K; supports up to 14 reference images.',
        seedreamSummary: 'Chinese posters, 2K / 3K',
        seedreamDetail: 'Good for Chinese posters and commercial visuals. Uses size presets.',
        asyncSummary: 'Background job, auto-fetch',
        asyncDetail: 'For long-running high-quality generations. Resolution is built in at 2K.',
        customAlias: 'Default model from plugin configuration',
        customSummary: 'Custom model configured for this workspace',
        resolution1k: '1K Standard',
        resolution2k: '2K HD',
        resolution4k: '4K Ultra',
        resolution8k: '8K Ultra',
        qualityNormal: 'Standard · 1K',
        quality2k: 'HD · 2K',
        qualityLow: 'Low',
        qualityMedium: 'Medium',
        qualityHigh: 'High',
        qualityXhigh: 'XHigh',
        qualityMax: 'Max',
        backgroundLabel: 'Background',
        backgroundOpaque: 'Opaque',
        backgroundTransparent: 'Transparent',
        complexityLabel: 'Planning complexity',
        complexityLow: 'Low',
        complexityMedium: 'Medium',
        complexityHigh: 'High',
        workspacePrefix: 'Workspace',
        errorKey: 'No Tuzi API key is configured. Check DSH credentials or .tuzi-skills/.env.',
        errorReadonly: 'This session is read-only. Switch to a writable mode and try again.',
        errorExists: 'That output file already exists. Choose another path.',
        errorRemote: 'This session uses a remote execution host. Canvas Studio currently supports local project folders only.',
      },
    }

    const MODELS = [
      {
        id: 'gemini-3-pro-image-preview',
        name: 'Gemini 3 Pro Image',
        alias: 'Nano Banana Pro',
        glyph: 'pro',
        badge: 'badgeRecommended',
        summary: 'proSummary',
        detail: 'proDetail',
        ratios: ['auto', ...COMMON_RATIOS],
        resolutions: ['auto', '1K', '2K', '4K'],
        refs: 14,
      },
      {
        id: 'gemini-3.1-flash-image-preview',
        name: 'Gemini 3.1 Flash',
        alias: 'Nano Banana 2',
        glyph: 'flash',
        badge: 'badgeFast',
        summary: 'flashSummary',
        detail: 'flashDetail',
        ratios: ['auto', ...COMMON_RATIOS, '4:1', '1:4'],
        resolutions: ['auto', '1K', '2K', '4K'],
        refs: 14,
      },
      {
        id: 'gemini-3-pro-image-preview-4k-vip',
        name: 'Gemini 3 Pro 4K VIP',
        alias: 'Nano Banana 4K',
        glyph: 'vip',
        badge: 'badgeVip',
        summary: 'vipSummary',
        detail: 'vipDetail',
        ratios: ['auto', ...COMMON_RATIOS],
        builtIn: '4K',
        refs: 14,
      },
      {
        id: 'gpt-image-2',
        name: 'GPT Image 2',
        alias: 'OpenAI Image',
        glyph: 'gpt',
        badge: 'badgeEdit',
        summary: 'gptSummary',
        detail: 'gptDetail',
        ratios: ['auto', '1:1', '4:3', '3:4', '16:9', '9:16', '3:2', '2:3'],
        qualities: ['normal', '2k'],
        refs: 14,
      },
      {
        id: 'gpt-image-2.6',
        name: 'GPT Image 2.6',
        alias: 'OpenAI · GPT-Image-2.6',
        glyph: 'gpt',
        badge: 'badgeNew',
        summary: 'gpt26Summary',
        detail: 'gpt26Detail',
        sizes: GPT_IMAGE_26_SIZES,
        qualities: GPT_IMAGE_26_QUALITIES,
        complexities: GPT_IMAGE_26_COMPLEXITIES,
        backgrounds: BACKGROUND_OPTIONS,
        refs: 14,
      },
      {
        id: 'gemini-nano-banana-3',
        name: 'Gemini Nano Banana 3',
        alias: 'Google · 1K–8K',
        glyph: 'pro',
        badge: 'badgeNew',
        summary: 'nanoBanana3Summary',
        detail: 'nanoBanana3Detail',
        ratios: NANO_BANANA_3_RATIOS,
        resolutions: ['auto', '1K', '2K', '4K', '8K'],
        backgrounds: BACKGROUND_OPTIONS,
        refs: 14,
      },
      {
        id: 'doubao-seedream-5-0-260128',
        name: 'Seedream 5.0',
        alias: 'Doubao 5.0',
        glyph: 'brush',
        badge: 'badgeChinese',
        summary: 'seedreamSummary',
        detail: 'seedreamDetail',
        sizes: ['auto', '2K', '3K'],
        refs: 14,
      },
      {
        id: 'gemini-3-pro-image-preview-2k-async',
        name: 'Gemini 3 Pro Async',
        alias: 'Async 2K',
        glyph: 'async',
        badge: 'badgeAsync',
        summary: 'asyncSummary',
        detail: 'asyncDetail',
        ratios: ['auto', ...COMMON_RATIOS],
        builtIn: '2K',
        refs: 14,
        async: true,
      },
    ]

    const CURATED_BY_ID = new Map(MODELS.map((model) => [model.id, model]))
    const ASYNC_MODEL_IDS = [
      'gemini-3-pro-image-preview-async',
      'gemini-3-pro-image-preview-2k-async',
      'gemini-3-pro-image-preview-4k-async',
      'mj-imagine',
    ]
    const QUALITY_MODEL_IDS = [
      'gemini-3-pro-image-preview',
      'gemini-3.1-flash-image-preview',
    ]

    function modelFamily(id) {
      const value = String(id).trim().toLowerCase()
      if (/^doubao-seedream-5-0(?:-lite)?-\d+$/u.test(value)) return 'seedream5'
      if (/^doubao-seedream-4-5-\d+$/u.test(value)) return 'seedream45'
      if (/^doubao-seedream-4-0-\d+$/u.test(value)) return 'seedream40'
      if (/^doubao-seedream-3-0-t2i-\d+$/u.test(value)) return 'seedream30'
      if (/^gpt-image-2\.6(?:[-_]|$)/u.test(value)) return 'gpt-image-26'
      if (/^gemini-nano-banana-3(?:[-_]|$)/u.test(value)) return 'nano-banana-3'
      if (value.includes('gpt-image')) return 'gpt-image'
      if (value.includes('gemini')) return 'gemini'
      return 'unknown'
    }

    function deriveModel(item) {
      const curated = CURATED_BY_ID.get(item.id)
      if (curated) {
        return {
          ...curated,
          imageLikely: item.imageLikely ?? true,
          ownedBy: item.ownedBy ?? null,
        }
      }
      const value = String(item.id)
      const lower = value.toLowerCase()
      const family = modelFamily(value)
      const asyncModel = ASYNC_MODEL_IDS.some((id) => lower.includes(id))
      let glyph = 'spark'
      let badge = 'badgeUpstream'
      let ratios
      let resolutions
      let qualities
      let sizes
      let complexities
      let backgrounds
      let builtIn

      if (family === 'seedream5') {
        sizes = ['auto', '2K', '3K']
      } else if (family === 'seedream45') {
        sizes = ['auto', '2K', '4K']
      } else if (family === 'seedream40') {
        sizes = ['auto', '1K', '2K', '4K']
      } else if (family === 'seedream30') {
        sizes = ['auto', '1024x1024', '2048x2048']
      } else if (family === 'gpt-image-26') {
        sizes = GPT_IMAGE_26_SIZES
        qualities = GPT_IMAGE_26_QUALITIES
        complexities = GPT_IMAGE_26_COMPLEXITIES
        backgrounds = BACKGROUND_OPTIONS
      }

      if (family.startsWith('seedream')) {
        glyph = 'brush'
        badge = 'badgeChinese'
      } else if (family === 'gpt-image-26') {
        glyph = 'gpt'
        badge = 'badgeNew'
      } else if (family === 'nano-banana-3') {
        glyph = 'pro'
        badge = 'badgeNew'
        ratios = NANO_BANANA_3_RATIOS
        resolutions = ['auto', '1K', '2K', '4K', '8K']
        backgrounds = BACKGROUND_OPTIONS
      } else if (family === 'gpt-image') {
        glyph = 'gpt'
        badge = 'badgeEdit'
        ratios = ['auto', '1:1', '4:3', '3:4', '16:9', '9:16', '3:2', '2:3']
        qualities = ['normal', '2k']
      } else if (family === 'gemini') {
        glyph = lower.includes('flash') ? 'flash' : 'pro'
        ratios = ['auto', ...COMMON_RATIOS]
        if (QUALITY_MODEL_IDS.includes(lower)) resolutions = ['auto', '1K', '2K', '4K']
        else if (lower.includes('4k')) builtIn = '4K'
        else if (lower.includes('2k')) builtIn = '2K'
        else if (lower.includes('hd')) builtIn = 'HD'
      } else {
        ratios = ['auto', ...COMMON_RATIOS]
        if (lower.includes('flux')) glyph = 'brush'
        if (lower.includes('midjourney') || lower.includes('mj-')) glyph = 'vip'
      }

      return {
        id: value,
        name: value,
        alias: item.ownedBy || 'Tuzi',
        glyph,
        badge: asyncModel ? 'badgeAsync' : badge,
        summary: 'upstreamSummary',
        detail: 'upstreamDetail',
        ratios,
        resolutions,
        qualities,
        sizes,
        complexities,
        backgrounds,
        builtIn,
        refs: family === 'seedream30' ? 0 : 14,
        ...(asyncModel ? { async: true } : {}),
        imageLikely: item.imageLikely ?? true,
        ownedBy: item.ownedBy ?? null,
      }
    }

    const CSS = `
.tz-overlay{position:fixed;inset:0;z-index:10040;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;background:color-mix(in srgb,var(--dsw-alias-bg-base) 74%,transparent);backdrop-filter:blur(12px);font-family:inherit;color:var(--dsw-alias-label-primary)}
.tz-dialog{width:min(1160px,100%);height:min(820px,100%);max-height:100%;display:flex;flex-direction:column;overflow:hidden;border-radius:22px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);box-shadow:0 24px 70px color-mix(in srgb,var(--dsw-alias-border-l2) 65%,transparent);outline:none}
.tz-dialog *{box-sizing:border-box}
.tz-panel{height:100%;min-height:0;display:flex;flex-direction:column;overflow:hidden;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:inherit}
.tz-panel-frame{flex:1;min-height:0;display:flex;align-items:stretch;justify-content:center;padding:14px 18px 18px;box-sizing:border-box;overflow:hidden}
.tz-panel-frame .tz-dialog{width:100%;height:100%;max-width:none;max-height:none;border-radius:18px;box-shadow:none}
.tz-project-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 20px;border-bottom:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 52%,var(--dsw-alias-bg-layer-1))}
.tz-project-bar-info{display:flex;align-items:center;gap:8px;min-width:0;flex:1}
.tz-project-bar-icon{flex:none;display:grid;place-items:center;color:var(--dsw-alias-brand-primary)}
.tz-project-bar-copy{display:flex;align-items:baseline;gap:8px;min-width:0;flex:1}
.tz-project-bar-label{flex:none;font-size:10.5px;font-weight:650;line-height:1.4;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.tz-project-bar-path{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",monospace;font-size:10.5px;line-height:1.4;color:var(--dsw-alias-label-secondary)}
.tz-project-bar-actions{display:flex;align-items:center;gap:6px;flex:none}
.tz-project-bar-actions .tz-add-btn{height:30px;padding:0 10px;font-size:11px}
.tz-project-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:36px;box-sizing:border-box;border-radius:18px;border:1px solid var(--dsw-alias-border-l1);background:radial-gradient(120% 110% at 16% 8%,color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,var(--dsw-alias-bg-layer-1)) 0%,var(--dsw-alias-bg-layer-1) 45%,var(--dsw-alias-bg-layer-2) 100%)}
.tz-project-empty-icon{width:64px;height:64px;border-radius:20px;display:grid;place-items:center;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 13%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary);margin-bottom:2px}
.tz-project-empty-title{margin:0;font-size:20px;font-weight:720;line-height:1.4;letter-spacing:-.01em}
.tz-project-empty-copy{margin:0;max-width:560px;font-size:12.5px;line-height:1.7;color:var(--dsw-alias-label-secondary)}
.tz-project-empty-hint{margin:2px 0 0;max-width:560px;font-size:11px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.tz-generate.tz-project-bind-btn{flex:none;min-width:190px;height:42px;margin-top:8px;padding:0 18px}
.tz-project-bind-btn svg{flex:none}
.tz-header{display:flex;align-items:center;gap:12px;padding:16px 20px;border-bottom:1px solid var(--dsw-alias-border-l1);background:linear-gradient(125deg,color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,var(--dsw-alias-bg-layer-1)),var(--dsw-alias-bg-layer-1) 58%)}
.tz-brand{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;flex:none;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary)}
.tz-title-wrap{min-width:0;flex:1}
.tz-title{margin:0;font-size:16px;font-weight:720;letter-spacing:-.01em;line-height:1.3}
.tz-subtitle{margin:3px 0 0;font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tz-status{display:inline-flex;align-items:center;gap:6px;flex:none;max-width:260px;padding:5px 10px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);font-size:11px;line-height:1.35;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tz-status-dot{width:6px;height:6px;border-radius:50%;flex:none;background:var(--dsw-alias-state-idle-primary)}
.tz-status[data-tone="ready"] .tz-status-dot{background:var(--dsw-alias-state-success-primary)}
.tz-status[data-tone="warn"] .tz-status-dot{background:var(--dsw-alias-state-warn-primary)}
.tz-icon-btn{width:34px;height:34px;border-radius:11px;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);display:grid;place-items:center;cursor:pointer;flex:none}
.tz-icon-btn:hover{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary)}
.tz-body{display:flex;flex:1;min-height:0}
.tz-left{width:432px;flex:none;display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 46%,var(--dsw-alias-bg-layer-1))}
.tz-left-scroll{flex:1;min-height:0;overflow-y:auto;padding:18px 20px 20px;display:flex;flex-direction:column;gap:14px;scrollbar-width:thin;scrollbar-color:var(--dsw-alias-border-l2) transparent}
.tz-left-footer{flex:none;padding:13px 20px 16px;border-top:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.tz-right{flex:1;min-width:0;min-height:0;padding:18px 20px 20px;display:flex;flex-direction:column;gap:13px;background:var(--dsw-alias-bg-layer-1)}
.tz-section{margin:0}
.tz-section-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:9px}
.tz-eyebrow{margin:0;font-size:13px;font-weight:670;line-height:1.4}
.tz-muted{margin:0;font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.tz-model-tools{display:flex;align-items:center;gap:7px;margin-bottom:8px}
.tz-model-search{flex:1;min-width:0;height:34px;padding:0 10px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;outline:none}
.tz-model-search::placeholder{color:var(--dsw-alias-label-secondary);opacity:.78}
.tz-model-search:focus{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}
.tz-model-toggle,.tz-model-refresh{height:34px;flex:none;padding:0 9px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:inherit;font-size:10.5px;line-height:1.2;cursor:pointer;white-space:nowrap}
.tz-model-toggle:hover,.tz-model-refresh:hover{border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}
.tz-model-toggle[aria-pressed="true"]{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font-weight:600}
.tz-model-toggle:disabled,.tz-model-refresh:disabled{opacity:.5;cursor:not-allowed}
.tz-model-scroll{max-height:248px;overflow-y:auto;padding-right:2px;scrollbar-width:thin;scrollbar-color:var(--dsw-alias-border-l2) transparent}
.tz-model-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.tz-model-state{display:flex;align-items:center;justify-content:center;gap:8px;min-height:92px;padding:10px;border-radius:12px;border:1px dashed var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.5;text-align:center}
.tz-model-state--error{flex-direction:column;border-style:solid;border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 32%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary)}
.tz-model-shell{position:relative;min-width:0}
.tz-model-card{position:relative;display:flex;align-items:flex-start;gap:9px;width:100%;min-height:76px;padding:10px 9px 8px;text-align:left;border-radius:14px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;cursor:pointer;transition:border-color .16s ease,background .16s ease,transform .16s ease}
.tz-model-card:hover{border-color:var(--dsw-alias-border-l2);transform:translateY(-1px)}
.tz-model-card[aria-pressed="true"]{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1));box-shadow:inset 0 0 0 1px var(--dsw-alias-brand-primary)}
.tz-model-card:disabled{opacity:.58;cursor:not-allowed;transform:none}
.tz-model-pin{position:absolute;z-index:1;bottom:5px;right:5px;width:25px;height:25px;padding:0;display:grid;place-items:center;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
.tz-model-pin:hover{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary)}
.tz-model-pin[aria-pressed="true"]{color:var(--dsw-alias-state-warn-primary)}
.tz-model-pin:disabled{opacity:.4;cursor:not-allowed}
.tz-model-icon{width:31px;height:31px;flex:none;display:grid;place-items:center;border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 11%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary)}
.tz-model-card[aria-pressed="true"] .tz-model-icon{background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-layer-1)}
.tz-model-copy{min-width:0;flex:1}
.tz-model-name-row{display:flex;align-items:center;gap:5px;min-width:0}
.tz-model-name{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:660;line-height:1.3}
.tz-badge{flex:none;padding:2px 5px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 11%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary);font-size:9px;font-weight:650;line-height:1.35;white-space:nowrap}
.tz-model-alias-row{display:flex;align-items:center;gap:5px;min-width:0;margin-top:1px;padding-right:24px}
.tz-model-alias{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10.5px;line-height:1.4;color:var(--dsw-alias-label-secondary)}
.tz-model-summary{margin:3px 0 0;padding-right:24px;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;font-size:10.5px;line-height:1.42;color:var(--dsw-alias-label-secondary)}
.tz-model-detail{margin-top:8px;padding:9px 11px;border-radius:11px;border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 19%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 5%,var(--dsw-alias-bg-layer-1));font-size:11.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.tz-current-model{display:flex;align-items:flex-start;gap:8px;margin-top:8px;padding:8px 10px;border-radius:11px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);min-width:0}
.tz-current-model-label{flex:none;padding-top:1px;font-size:10.5px;font-weight:650;line-height:1.45;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.tz-current-model-name{min-width:0;flex:1;font-size:12px;font-weight:650;line-height:1.45;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;word-break:break-word}
.tz-current-model-id{display:block;margin-top:2px;font-family:ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",monospace;font-size:10.5px;font-weight:500;line-height:1.4;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;word-break:break-word}
.tz-textarea{display:block;width:100%;min-height:112px;max-height:240px;padding:11px 12px;resize:vertical;border-radius:14px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.65;outline:none}
.tz-textarea::placeholder,.tz-ref-input::placeholder{color:var(--dsw-alias-label-secondary);opacity:.78}
.tz-textarea:focus,.tz-ref-input:focus{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}
.tz-textarea.tz-drop-active{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1));box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent)}
.tz-mention-popover{display:flex;flex-direction:column;gap:2px;max-height:230px;overflow-y:auto;margin-top:6px;padding:5px;border-radius:12px;border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 24%,var(--dsw-alias-border-l2));background:var(--dsw-alias-bg-layer-1);box-shadow:0 12px 30px color-mix(in srgb,var(--dsw-alias-border-l2) 58%,transparent);scrollbar-width:thin;scrollbar-color:var(--dsw-alias-border-l2) transparent}
.tz-mention-head{display:flex;align-items:center;gap:6px;padding:4px 7px 5px;font-size:10.5px;line-height:1.45;color:var(--dsw-alias-label-secondary)}
.tz-mention-head svg{flex:none;color:var(--dsw-alias-brand-primary)}
.tz-mention-state{display:flex;align-items:center;gap:7px;padding:9px 8px;font-size:11px;line-height:1.45;color:var(--dsw-alias-label-secondary)}
.tz-mention-item{display:flex;align-items:center;gap:8px;width:100%;min-width:0;padding:6px 7px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer}
.tz-mention-item:hover,.tz-mention-item[aria-selected="true"]{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,var(--dsw-alias-bg-layer-2))}
.tz-mention-thumb{width:30px;height:30px;flex:none;border-radius:7px;object-fit:cover;background:var(--dsw-alias-bg-layer-2)}
.tz-mention-copy{min-width:0;flex:1}
.tz-mention-name{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;font-weight:600;line-height:1.35}
.tz-mention-path{display:block;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",monospace;font-size:10px;line-height:1.35;color:var(--dsw-alias-label-secondary)}
.tz-mention-size{flex:none;font-size:10px;line-height:1.35;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.tz-prompt-foot{display:flex;justify-content:flex-end;gap:10px;margin-top:7px}
.tz-controls{display:flex;flex-direction:column;gap:12px;padding:12px;border-radius:15px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2)}
.tz-control-group{display:flex;flex-direction:column;gap:7px}
.tz-control-label{font-size:11.5px;font-weight:600;line-height:1.4;color:var(--dsw-alias-label-secondary)}
.tz-ratio-grid{display:flex;flex-wrap:wrap;gap:6px}
.tz-chip{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:5px 8px;border-radius:9px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:1.2;cursor:pointer}
.tz-chip:hover{border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}
.tz-chip[aria-pressed="true"]{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font-weight:600}
.tz-chip:disabled,.tz-segment:disabled{opacity:.55;cursor:not-allowed}
.tz-ratio-glyph{display:block;flex:none;border:1.5px solid currentColor;border-radius:3px}
.tz-ratio-auto{display:grid;place-items:center;width:18px;flex:none;color:var(--dsw-alias-brand-primary);font-size:12px;line-height:1}
.tz-segments{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:3px;border-radius:11px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.tz-segment{min-height:30px;padding:5px 8px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;line-height:1.2;cursor:pointer}
.tz-segment:hover{color:var(--dsw-alias-label-primary)}
.tz-segment[aria-pressed="true"]{background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-layer-1);font-weight:650}
.tz-builtin{display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:10px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1)}
.tz-builtin-mark{display:grid;place-items:center;width:25px;height:25px;flex:none;border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 11%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary);font-size:10px;font-weight:700}
.tz-ref-row{display:flex;gap:7px}
.tz-ref-input{min-width:0;flex:1;height:36px;padding:0 11px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;outline:none}
.tz-add-btn{height:36px;padding:0 12px;border-radius:10px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}
.tz-add-btn:hover{background:var(--dsw-alias-bg-layer-2)}
.tz-add-btn:disabled,.tz-ref-remove:disabled{opacity:.45;cursor:not-allowed}
.tz-ref-empty{margin:0;padding:9px 10px;border:1px dashed var(--dsw-alias-border-l2);border-radius:10px;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.tz-ref-list{display:flex;flex-direction:column;gap:6px}
.tz-ref-chip{display:flex;align-items:center;gap:7px;width:100%;min-width:0;padding:5px 6px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);font-size:11px;color:var(--dsw-alias-label-secondary)}
.tz-ref-order{flex:none;padding:2px 6px;border-radius:6px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 11%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-brand-primary);font-size:10.5px;font-weight:650;line-height:1.35;white-space:nowrap}
.tz-ref-thumb{width:28px;height:28px;flex:none;border-radius:7px;object-fit:cover;background:var(--dsw-alias-bg-layer-2)}
.tz-ref-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tz-ref-mentions{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-top:7px}
.tz-ref-mention-label{font-size:10.5px;line-height:1.4;color:var(--dsw-alias-label-secondary);margin-right:1px}
.tz-ref-mention{height:25px;padding:0 8px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:10.5px;line-height:1.2;cursor:pointer}
.tz-ref-mention:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.tz-ref-mention:disabled{opacity:.45;cursor:not-allowed}
.tz-ref-progress{display:inline-flex;align-items:center;gap:6px;margin-top:7px;font-size:11px;line-height:1.4;color:var(--dsw-alias-label-secondary)}
.tz-ref-tip{display:flex;align-items:flex-start;gap:6px;margin:0 0 7px;padding:8px 9px;border-radius:10px;border:1px dashed var(--dsw-alias-border-l2);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 4%,var(--dsw-alias-bg-layer-1));font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.tz-ref-tip svg{flex:none;margin-top:1px;color:var(--dsw-alias-brand-primary)}
.tz-ref-remove{width:20px;height:20px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font:inherit;line-height:1}
.tz-ref-remove:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-state-error-primary)}
.tz-banner{display:flex;gap:8px;align-items:flex-start;padding:9px 11px;border-radius:11px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 30%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,var(--dsw-alias-bg-layer-1));font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-primary)}
.tz-banner--error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 34%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,var(--dsw-alias-bg-layer-1))}
.tz-footer-actions{display:flex;align-items:stretch;gap:8px}
.tz-generate{flex:1;height:45px;border:0;border-radius:13px;display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-layer-1);font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
.tz-generate:hover:not(:disabled){opacity:.9}
.tz-generate:disabled{opacity:.46;cursor:not-allowed}
.tz-cancel{height:45px;padding:0 15px;border-radius:13px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;cursor:pointer}
.tz-cancel:hover{background:var(--dsw-alias-bg-layer-2)}
.tz-shortcut{margin:8px 0 0;text-align:center;font-size:10.5px;line-height:1.4;color:var(--dsw-alias-label-secondary)}
.tz-preview-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.tz-preview-head .tz-eyebrow{font-size:14px}
.tz-preview-badge{max-width:62%;font-size:11px;line-height:1.4;color:var(--dsw-alias-label-secondary);text-align:right;white-space:normal;overflow-wrap:anywhere}
.tz-stage{position:relative;flex:1;min-height:260px;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:18px;border:1px solid var(--dsw-alias-border-l1);background:radial-gradient(120% 110% at 16% 8%,color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,var(--dsw-alias-bg-layer-1)) 0%,var(--dsw-alias-bg-layer-1) 45%,var(--dsw-alias-bg-layer-2) 100%)}
.tz-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:26px;text-align:center;max-width:430px}
.tz-empty-art{width:220px;max-width:100%;color:var(--dsw-alias-label-secondary);opacity:.95}
.tz-empty-title{margin:0;font-size:16px;font-weight:690;line-height:1.45;letter-spacing:-.01em}
.tz-empty-copy{margin:0;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.tz-empty-tip{display:inline-flex;align-items:center;gap:6px;margin-top:4px;padding:6px 10px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 78%,transparent);font-size:10.5px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.tz-stage-inner{width:100%;height:100%;min-height:0;display:flex;align-items:center;justify-content:center;padding:12px}
.tz-stage-image{display:block;width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;border-radius:11px}
.tz-stage-broken{max-width:340px;text-align:center;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.tz-busy{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 84%,transparent);backdrop-filter:blur(5px)}
.tz-spinner{width:34px;height:34px;border-radius:50%;border:3px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent);border-top-color:var(--dsw-alias-brand-primary);animation:tz-spin 1s linear infinite}
.tz-busy-title{margin:0;font-size:13.5px;font-weight:650;line-height:1.45}
.tz-busy-copy{margin:0;max-width:100%;font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.tz-progress{position:relative;width:180px;height:4px;border-radius:999px;overflow:hidden;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,var(--dsw-alias-bg-layer-2))}
.tz-progress-bar{position:absolute;inset:0 auto 0 0;width:42%;border-radius:inherit;background:var(--dsw-alias-brand-primary);animation:tz-progress 1.55s ease-in-out infinite}
.tz-elapsed{font-size:10.5px;color:var(--dsw-alias-label-secondary)}
.tz-result-info{display:flex;flex-direction:column;gap:5px;min-width:0;flex:1}
.tz-result-section{display:flex;flex-direction:column;gap:5px;min-width:0}
.tz-result-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;font-size:11px;line-height:1.45;color:var(--dsw-alias-label-secondary)}
.tz-result-dot{width:3px;height:3px;border-radius:50%;background:var(--dsw-alias-border-l2)}
.tz-result-path{display:block;font-family:ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",monospace;font-size:10.5px;line-height:1.5;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.tz-result-actions{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
.tz-action-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:30px;padding:5px 9px;border-radius:9px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:11px;line-height:1.2;text-decoration:none;cursor:pointer}
.tz-action-btn:hover{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1)}
.tz-action-btn:disabled{opacity:.45;cursor:not-allowed}
.tz-action-btn svg{flex:none}
.tz-history{display:flex;align-items:center;gap:8px;min-height:56px}
.tz-history-label{flex:none;font-size:11px;color:var(--dsw-alias-label-secondary);writing-mode:vertical-rl;letter-spacing:.08em}
.tz-history-list{display:flex;gap:7px;overflow-x:auto;padding:2px 1px;scrollbar-width:thin}
.tz-history-thumb{flex:none;width:52px;height:52px;padding:0;overflow:hidden;border-radius:10px;border:2px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);cursor:pointer}
.tz-history-thumb:hover{border-color:var(--dsw-alias-border-l2)}
.tz-history-thumb[aria-pressed="true"]{border-color:var(--dsw-alias-brand-primary)}
.tz-history-thumb img{display:block;width:100%;height:100%;object-fit:cover}
.tz-trigger{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px;border-radius:9px;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1;cursor:pointer;white-space:nowrap}
.tz-trigger:hover{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary)}
.tz-trigger:focus-visible,.tz-icon-btn:focus-visible,.tz-model-card:focus-visible,.tz-model-pin:focus-visible,.tz-chip:focus-visible,.tz-segment:focus-visible,.tz-action-btn:focus-visible,.tz-generate:focus-visible,.tz-cancel:focus-visible,.tz-add-btn:focus-visible,.tz-history-thumb:focus-visible,.tz-ref-remove:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.tz-model-card:focus-visible{outline-offset:1px}
.tz-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.tz-mobile-workspace{display:none}
@keyframes tz-spin{to{transform:rotate(360deg)}}
@keyframes tz-progress{0%{transform:translateX(-110%)}100%{transform:translateX(260%)}}
@media (max-width:860px){
  .tz-overlay{padding:10px}
  .tz-dialog{height:100%;border-radius:18px}
  .tz-header{padding:12px 14px}
  .tz-subtitle{display:block;font-size:11px}
  .tz-mobile-workspace{display:inline}
  .tz-header .tz-status{display:none}
  .tz-body{flex-direction:column;overflow-y:auto}
  .tz-left{width:100%;flex:none;border-right:0;border-bottom:1px solid var(--dsw-alias-border-l1)}
  .tz-left-scroll{overflow:visible;padding:16px 16px 18px}
  .tz-left-footer{padding:12px 16px 15px}
  .tz-right{flex:none;min-height:480px;padding:16px}
  .tz-stage{min-height:340px}
  .tz-project-bar{padding:9px 14px;flex-wrap:wrap}
  .tz-project-bar-actions{width:100%;justify-content:flex-end}
  .tz-project-empty{padding:24px 18px}
}
@media (max-width:430px){
  .tz-model-grid{gap:6px}
  .tz-model-card{padding:8px 7px;gap:7px}
  .tz-model-icon{width:27px;height:27px}
  .tz-badge{display:none}
  .tz-result-actions{justify-content:flex-start}
}
@media (prefers-reduced-motion:reduce){
  .tz-model-card{transition:none}
  .tz-spinner{animation-duration:2.4s}
  .tz-progress-bar{animation:none;width:100%;opacity:.45}
}
`

    function cls(...items) {
      return items.filter(Boolean).join(' ')
    }

    function fileUrl(workspaceQuery, filePath) {
      return `/tuzi-image/file?${workspaceQuery}&path=${encodeURIComponent(filePath)}`
    }

    const CHINESE_REF_NUMBERS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四']
    const PINNED_MODELS_STORAGE_KEY = 'tuziImageStudio:pinnedModels:v1'
    const PROJECT_STORAGE_KEY = 'tuziImageStudio:projectBinding:v1'

    function loadProjectBinding() {
      try {
        const raw = window.localStorage.getItem(PROJECT_STORAGE_KEY)
        if (!raw) return null
        const value = JSON.parse(raw)
        if (!value || typeof value.path !== 'string' || value.path.trim() === '') return null
        return {
          path: value.path,
          name: typeof value.name === 'string' && value.name.trim() ? value.name : fileNameFromPath(value.path),
        }
      } catch {
        return null
      }
    }

    function saveProjectBinding(project) {
      try {
        if (project) window.localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(project))
        else window.localStorage.removeItem(PROJECT_STORAGE_KEY)
      } catch {
        // The project binding remains usable for this page even when browser storage is unavailable.
      }
    }

    function fileNameFromPath(value) {
      return String(value || '').split(/[\\/]/u).pop() || 'reference'
    }

    function readMentionToken(value, caret) {
      const before = String(value || '').slice(0, caret)
      const at = before.lastIndexOf('@')
      if (at === -1) return null
      if (at > 0 && !/\s/u.test(before[at - 1])) return null
      const query = before.slice(at + 1)
      if (query.length > 80 || /[\s@]/u.test(query)) return null
      return { start: at, end: caret, query }
    }

    function formatFileSize(bytes) {
      const value = Number(bytes)
      if (!Number.isFinite(value) || value <= 0) return ''
      if (value >= 1024 * 1024) return `${(value / 1024 / 1024).toFixed(1)} MB`
      if (value >= 1024) return `${Math.max(1, Math.round(value / 1024))} KB`
      return `${value} B`
    }

    function loadPinnedModelIds() {
      try {
        const parsed = JSON.parse(window.localStorage.getItem(PINNED_MODELS_STORAGE_KEY) || '[]')
        if (!Array.isArray(parsed)) return []
        return [...new Set(parsed.filter((value) => typeof value === 'string' && value !== ''))].slice(0, 100)
      } catch {
        return []
      }
    }

    function ratioText(value) {
      return String(value)
    }

    function resolutionText(value, t) {
      if (value === 'auto') return t('auto')
      if (value === '1K') return t('resolution1k')
      if (value === '2K') return t('resolution2k')
      if (value === '4K') return t('resolution4k')
      return t('resolution8k')
    }

    function qualityText(value, t) {
      if (value === 'normal') return t('qualityNormal')
      if (value === '2k') return t('quality2k')
      if (value === 'auto') return t('auto')
      if (value === 'low') return t('qualityLow')
      if (value === 'medium') return t('qualityMedium')
      if (value === 'high') return t('qualityHigh')
      if (value === 'xhigh') return t('qualityXhigh')
      return t('qualityMax')
    }

    function backgroundText(value, t) {
      if (value === 'auto') return t('auto')
      if (value === 'opaque') return t('backgroundOpaque')
      return t('backgroundTransparent')
    }

    function complexityText(value, t) {
      if (value === 'auto') return t('auto')
      if (value === 'low') return t('complexityLow')
      if (value === 'medium') return t('complexityMedium')
      return t('complexityHigh')
    }

    function ratioDimensions(value) {
      const parts = String(value).split(':').map(Number)
      const ratio = parts[1] > 0 ? parts[0] / parts[1] : 1
      return ratio >= 1
        ? { width: '18px', height: `${Math.max(7, Math.round(18 / ratio))}px` }
        : { width: `${Math.max(6, Math.round(18 * ratio))}px`, height: '18px' }
    }

    function TriggerIcon({ size = 18 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 4 }),
      h('circle', { cx: 8.3, cy: 9.2, r: 1.5, fill: 'currentColor', stroke: 'none' }),
      h('path', { d: 'M4.8 17.2 9.6 12l3.1 3.2 2.2-2.1 4.4 4.2' }))
    }

    function FolderIcon({ size = 16 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      }, h('path', { d: 'M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10Z' }))
    }

    function ModelGlyph({ kind }) {
      const props = {
        width: 19,
        height: 19,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      }
      if (kind === 'flash') return h('svg', props, h('path', { d: 'M13.2 2.5 5.7 13h4.8l-.7 8.5L18.5 10h-5.2l-.1-7.5Z' }))
      if (kind === 'vip') return h('svg', props, h('path', { d: 'm3.8 9 4.1-5h8.2l4.1 5-8.2 11L3.8 9Z' }), h('path', { d: 'M3.8 9h16.4M8 4l4 16 4-16' }))
      if (kind === 'gpt') return h('svg', props, h('rect', { x: 3.5, y: 4.5, width: 17, height: 15, rx: 3.5 }), h('circle', { cx: 8.5, cy: 9.5, r: 1.5, fill: 'currentColor', stroke: 'none' }), h('path', { d: 'm5.4 16.6 4.3-4.4 2.8 2.7 2.1-2 3.7 3.7' }))
      if (kind === 'brush') return h('svg', props, h('path', { d: 'm14.5 4.5 5 5-8.8 8.8c-1.5 1.5-3.3 1.8-5.7 1.2 1.2-1.2 1.4-2.5 2-4.1l7.5-10.9Z' }), h('path', { d: 'm12.7 6.8 4.6 4.6M4.5 19.5c2 0 3.2-.5 4.3-1.3' }))
      if (kind === 'async') return h('svg', props, h('circle', { cx: 12, cy: 12, r: 8.5 }), h('path', { d: 'M12 7.3v5l3.2 2' }), h('path', { d: 'M3.7 12h1.8M18.5 12h1.8' }))
      if (kind === 'spark') return h('svg', props, h('path', { d: 'm12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z' }), h('path', { d: 'm19.2 15 .9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4Z' }))
      return h('svg', props, h('path', { d: 'm12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z' }), h('path', { d: 'm18.5 16 1 2.6 2.5 1-2.5 1-1 2.6-1-2.6-2.5-1 2.5-1 1-2.6Z' }))
    }

    function EmptyArt() {
      return h('svg', {
        className: 'tz-empty-art',
        viewBox: '0 0 260 176',
        fill: 'none',
        'aria-hidden': true,
      },
      h('rect', { x: 42, y: 26, width: 176, height: 126, rx: 26, stroke: 'currentColor', strokeOpacity: .2, strokeWidth: 2 }),
      h('rect', { x: 64, y: 46, width: 106, height: 74, rx: 16, fill: 'currentColor', fillOpacity: .07, stroke: 'currentColor', strokeOpacity: .2 }),
      h('circle', { cx: 90, cy: 72, r: 10, fill: 'currentColor', fillOpacity: .34 }),
      h('path', { d: 'm72 112 26-30 17 19 12-11 26 23', stroke: 'currentColor', strokeOpacity: .46, strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('path', { d: 'm194 52 4.5 12.5L211 69l-12.5 4.5L194 86l-4.5-12.5L177 69l12.5-4.5L194 52Z', fill: 'var(--dsw-alias-brand-primary)', fillOpacity: .78 }),
      h('path', { d: 'm216 112 2.4 6.6 6.6 2.4-6.6 2.4-2.4 6.6-2.4-6.6-6.6-2.4 6.6-2.4 2.4-6.6Z', fill: 'var(--dsw-alias-brand-primary)', fillOpacity: .42 }),
      h('circle', { cx: 43, cy: 142, r: 5, fill: 'var(--dsw-alias-brand-primary)', fillOpacity: .35 }),
      h('circle', { cx: 224, cy: 44, r: 4, stroke: 'currentColor', strokeOpacity: .25, strokeWidth: 2 }))
    }

    function errorText(error, t) {
      const code = error && error.code
      if (code === 'TUZI_API_KEY_MISSING') return t('errorKey')
      if (code === 'TUZI_SANDBOX_READ_ONLY') return t('errorReadonly')
      if (code === 'TUZI_OUTPUT_EXISTS') return t('errorExists')
      if (code === 'TUZI_REMOTE_UNSUPPORTED') return t('errorRemote')
      return (error && error.message) || t('networkError')
    }

    function ModelCard({ model, selected, pinned, onSelect, onTogglePin, t, disabled }) {
      return h('div', { className: 'tz-model-shell' },
        h('button', {
          type: 'button',
          className: 'tz-model-card',
          'aria-pressed': selected,
          disabled,
          title: `${model.id} · ${t(model.detail)}`,
          onClick: onSelect,
        },
        h('span', { className: 'tz-model-icon' }, h(ModelGlyph, { kind: model.glyph })),
        h('span', { className: 'tz-model-copy' },
          h('span', { className: 'tz-model-name-row' },
            h('span', { className: 'tz-model-name' }, model.name)),
          h('span', { className: 'tz-model-alias-row' },
            h('span', { className: 'tz-model-alias' }, model.aliasKey ? t(model.aliasKey) : model.alias),
            h('span', { className: 'tz-badge' }, t(model.badge))),
          h('span', { className: 'tz-model-summary' }, t(model.summary)))),
        h('button', {
          type: 'button',
          className: 'tz-model-pin',
          'aria-pressed': pinned,
          'aria-label': `${t(pinned ? 'unpinModel' : 'pinModel')} ${model.name}`,
          title: t(pinned ? 'unpinModel' : 'pinModel'),
          disabled,
          onClick: onTogglePin,
        }, h('svg', {
          width: 14,
          height: 14,
          viewBox: '0 0 24 24',
          fill: pinned ? 'currentColor' : 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        }, h('path', { d: 'm12 3.2 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3.2Z' }))))
    }

    function Studio({
      sessionId,
      project,
      panelMode = false,
      projectBusy = false,
      onPickProject,
      onUnbindProject,
      t,
      getLocale,
      useDocumentPortal,
    }) {
      const Portal = useDocumentPortal()
      const [openState, setOpen] = useState(false)
      const open = panelMode || openState
      const [status, setStatus] = useState({ phase: 'idle' })
      const [models, setModels] = useState([])
      const [modelsPhase, setModelsPhase] = useState('idle')
      const [modelsError, setModelsError] = useState('')
      const [modelQuery, setModelQuery] = useState('')
      const [showAllModels, setShowAllModels] = useState(false)
      const [pinnedIds, setPinnedIds] = useState(loadPinnedModelIds)
      const [modelId, setModelId] = useState(MODELS[0].id)
      const [prompt, setPrompt] = useState('')
      const [aspect, setAspect] = useState('auto')
      const [resolution, setResolution] = useState('auto')
      const [quality, setQuality] = useState('2k')
      const [size, setSize] = useState('auto')
      const [background, setBackground] = useState('auto')
      const [complexity, setComplexity] = useState('auto')
      const [referenceInput, setReferenceInput] = useState('')
      const [references, setReferences] = useState([])
      const [refNotice, setRefNotice] = useState('')
      const [uploadingRefs, setUploadingRefs] = useState(false)
      const [dragActive, setDragActive] = useState(false)
      const [mention, setMention] = useState(null)
      const [mentionFiles, setMentionFiles] = useState([])
      const [mentionLoading, setMentionLoading] = useState(false)
      const [mentionError, setMentionError] = useState('')
      const [mentionIndex, setMentionIndex] = useState(0)
      const [busy, setBusy] = useState(false)
      const [elapsed, setElapsed] = useState(0)
      const [stage, setStage] = useState(0)
      const [error, setError] = useState('')
      const [results, setResults] = useState([])
      const [resultId, setResultId] = useState(null)
      const [copied, setCopied] = useState(false)
      const [previewBroken, setPreviewBroken] = useState(false)
      const [announcement, setAnnouncement] = useState('')
      const [revealing, setRevealing] = useState(false)
      const triggerRef = useRef(null)
      const dialogRef = useRef(null)
      const promptRef = useRef(null)
      const mentionListRef = useRef(null)
      const fileInputRef = useRef(null)
      const abortRef = useRef(null)
      const initializedRef = useRef(false)
      const copyTimerRef = useRef(null)

      const defaultModelId = status.phase === 'ready' && status.defaultModel ? status.defaultModel : null
      const workspaceQuery = panelMode
        ? `project=${encodeURIComponent(project.path)}`
        : `sessionId=${encodeURIComponent(sessionId)}`
      const workspacePayload = panelMode ? { project: project.path } : { sessionId }
      const availableModels = useMemo(() => {
        const next = models.map(deriveModel)
        const fallbackId = defaultModelId || MODELS[0].id
        const existingIndex = next.findIndex((model) => model.id === fallbackId)
        if (existingIndex > 0) {
          const [preferred] = next.splice(existingIndex, 1)
          next.unshift(preferred)
        } else if (existingIndex === -1) {
          next.unshift(deriveModel({ id: fallbackId, ownedBy: null, imageLikely: true }))
        }
        return next
      }, [models, defaultModelId])
      const selected = availableModels.find((model) => model.id === modelId) || availableModels[0]
      const visibleModels = useMemo(() => {
        const query = modelQuery.trim().toLowerCase()
        return availableModels.filter((model) => {
          if (!showAllModels && !model.imageLikely) return false
          if (!query) return true
          return model.name.toLowerCase().includes(query)
            || model.id.toLowerCase().includes(query)
            || String(model.alias || '').toLowerCase().includes(query)
            || String(model.ownedBy || '').toLowerCase().includes(query)
        }).sort((left, right) => {
          const leftIndex = pinnedIds.indexOf(left.id)
          const rightIndex = pinnedIds.indexOf(right.id)
          if (leftIndex === -1 && rightIndex === -1) return 0
          if (leftIndex === -1) return 1
          if (rightIndex === -1) return -1
          return leftIndex - rightIndex
        })
      }, [availableModels, modelQuery, showAllModels, pinnedIds])
      const currentResult = results.find((item) => item.id === resultId) || results[0] || null

      const initModelSelection = useCallback((preferredId, values = {}) => {
        const target = availableModels.find((model) => model.id === preferredId)
          || availableModels.find((model) => model.id === MODELS[0].id)
          || availableModels.find((model) => model.imageLikely)
          || availableModels[0]
        if (!target) return null
        setModelId(target.id)
        if (target.ratios) {
          setAspect(target.ratios.includes(values.defaultAspectRatio) ? values.defaultAspectRatio : 'auto')
        }
        if (target.resolutions) {
          setResolution(target.resolutions.includes(values.defaultImageSize) ? values.defaultImageSize : 'auto')
        }
        if (target.qualities) {
          const preferred = values.defaultQuality ? String(values.defaultQuality).toLowerCase() : ''
          const nextQuality = preferred && target.qualities.includes(preferred)
            ? preferred
            : (target.qualities.includes('auto') ? 'auto' : target.qualities[0])
          setQuality(nextQuality)
        }
        if (target.sizes) setSize('auto')
        if (target.backgrounds) setBackground('auto')
        if (target.complexities) setComplexity('auto')
        return target.id
      }, [availableModels])

      const refreshStatus = useCallback(async () => {
        setStatus({ phase: 'loading' })
        try {
          const response = await fetch(`/tuzi-image/status?${workspaceQuery}`, { credentials: 'same-origin' })
          const payload = await response.json().catch(() => null)
          if (!response.ok || !payload?.ok) throw new Error(payload?.error?.message || `HTTP ${response.status}`)
          const values = payload.status
          setStatus({ phase: 'ready', ...values })
        } catch (reason) {
          setStatus({ phase: 'error', message: reason instanceof Error ? reason.message : String(reason) })
        }
      }, [workspaceQuery])

      const refreshModels = useCallback(async (force = false) => {
        setModelsPhase('loading')
        setModelsError('')
        try {
          const response = await fetch(
            `/tuzi-image/models?${workspaceQuery}&refresh=${force ? '1' : '0'}`,
            { credentials: 'same-origin' },
          )
          const payload = await response.json().catch(() => null)
          if (!response.ok || !payload?.ok) throw new Error(payload?.error?.message || `HTTP ${response.status}`)
          setModels(Array.isArray(payload.models) ? payload.models : [])
          setModelsPhase('ready')
        } catch (reason) {
          setModelsError(reason instanceof Error ? reason.message : String(reason))
          setModelsPhase('error')
        }
      }, [workspaceQuery])

      const close = useCallback(() => {
        abortRef.current?.abort()
        setMention(null)
        setMentionFiles([])
        setMentionError('')
        if (!panelMode) {
          setOpen(false)
          window.setTimeout(() => triggerRef.current?.focus(), 0)
        }
      }, [panelMode])

      useEffect(() => {
        if (!open) return undefined
        refreshStatus()
        refreshModels(false)
        const focusTimer = window.setTimeout(() => promptRef.current?.focus(), 30)
        return () => window.clearTimeout(focusTimer)
      }, [open, refreshStatus, refreshModels])

      useEffect(() => {
        if (!open || initializedRef.current) return
        if (modelsPhase === 'idle' || modelsPhase === 'loading') return
        if (status.phase === 'idle' || status.phase === 'loading') return
        initModelSelection(
          status.phase === 'ready' ? status.defaultModel : null,
          status.phase === 'ready' ? status : {},
        )
        initializedRef.current = true
      }, [
        open,
        modelsPhase,
        status.phase,
        status.defaultModel,
        status.defaultAspectRatio,
        status.defaultImageSize,
        status.defaultQuality,
        initModelSelection,
      ])

      useEffect(() => {
        if (!open || !initializedRef.current || modelsPhase !== 'ready') return
        if (availableModels.some((model) => model.id === modelId)) return
        initModelSelection(
          status.phase === 'ready' ? status.defaultModel : null,
          status.phase === 'ready' ? status : {},
        )
      }, [open, modelsPhase, availableModels, modelId, status.phase, status.defaultModel, initModelSelection])

      useEffect(() => {
        if (!open || panelMode) return undefined
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            close()
            return
          }
          if (event.key !== 'Tab') return
          const focusable = dialogRef.current
            ? Array.from(dialogRef.current.querySelectorAll('button:not([disabled]),textarea:not([disabled]),input:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])'))
            : []
          if (focusable.length === 0) return
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.body.style.overflow = previousOverflow
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [open, panelMode, close])

      useEffect(() => {
        if (!open) return undefined
        return () => {
          abortRef.current?.abort()
          if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
        }
      }, [open])

      useEffect(() => {
        if (!busy) return undefined
        setElapsed(0)
        setStage(0)
        const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000)
        const stageTimers = [
          window.setTimeout(() => setStage(1), 1800),
          window.setTimeout(() => setStage(2), 7000),
          window.setTimeout(() => setStage(3), 18000),
        ]
        return () => {
          window.clearInterval(timer)
          stageTimers.forEach((id) => window.clearTimeout(id))
        }
      }, [busy])

      useEffect(() => {
        setPreviewBroken(false)
      }, [resultId])

      useEffect(() => {
        try {
          window.localStorage.setItem(PINNED_MODELS_STORAGE_KEY, JSON.stringify(pinnedIds))
        } catch {
          // Pinning remains usable for this page even when browser storage is unavailable.
        }
      }, [pinnedIds])

      useEffect(() => {
        if (!open || !mention || busy || uploadingRefs) {
          setMentionFiles([])
          setMentionLoading(false)
          setMentionError('')
          return undefined
        }
        let cancelled = false
        const controller = new AbortController()
        const timer = window.setTimeout(async () => {
          setMentionLoading(true)
          setMentionError('')
          try {
            const response = await fetch(
              `/tuzi-image/files?${workspaceQuery}&q=${encodeURIComponent(mention.query)}`,
              { credentials: 'same-origin', signal: controller.signal },
            )
            const payload = await response.json().catch(() => null)
            if (!response.ok || !payload?.ok) throw new Error(payload?.error?.message || `HTTP ${response.status}`)
            if (cancelled) return
            setMentionFiles(Array.isArray(payload.files) ? payload.files : [])
            setMentionIndex(0)
          } catch (reason) {
            if (cancelled || reason?.name === 'AbortError') return
            setMentionFiles([])
            setMentionError(reason instanceof Error ? reason.message : String(reason))
          } finally {
            if (!cancelled) setMentionLoading(false)
          }
        }, 160)
        return () => {
          cancelled = true
          window.clearTimeout(timer)
          controller.abort()
        }
      }, [open, mention, busy, uploadingRefs, workspaceQuery])

      useEffect(() => {
        if (!mention) return undefined
        const frame = window.requestAnimationFrame(() => {
          mentionListRef.current?.scrollIntoView({ block: 'nearest' })
        })
        return () => window.cancelAnimationFrame(frame)
      }, [mention, mentionLoading, mentionFiles.length])

      const selectModel = (next) => {
        if (busy) return
        setModelId(next.id)
        if (next.ratios && !next.ratios.includes(aspect)) setAspect(next.ratios.includes('1:1') ? '1:1' : next.ratios[0])
        if (next.resolutions && !next.resolutions.includes(resolution)) setResolution(next.resolutions.includes('2K') ? '2K' : next.resolutions[0])
        if (next.qualities && !next.qualities.includes(quality)) setQuality(next.qualities.includes('auto') ? 'auto' : (next.qualities.includes('2k') ? '2k' : next.qualities[0]))
        if (next.sizes && !next.sizes.includes(size)) setSize(next.sizes.includes('auto') ? 'auto' : (next.sizes.includes('2K') ? '2K' : next.sizes[0]))
        if (next.backgrounds && !next.backgrounds.includes(background)) setBackground('auto')
        if (next.complexities && !next.complexities.includes(complexity)) setComplexity('auto')
      }

      const togglePin = (modelId) => {
        if (busy) return
        setPinnedIds((previous) => previous.includes(modelId)
          ? previous.filter((value) => value !== modelId)
          : [modelId, ...previous].slice(0, 100))
      }

      const refLabel = (index) => {
        const chinese = getLocale() === 'zh'
        const number = chinese && CHINESE_REF_NUMBERS[index] ? CHINESE_REF_NUMBERS[index] : String(index + 1)
        return t('refLabel', { n: number })
      }

      const insertReferenceMention = (index) => {
        if (busy || uploadingRefs) return
        const token = refLabel(index)
        const element = promptRef.current
        const start = typeof element?.selectionStart === 'number' ? element.selectionStart : prompt.length
        const end = typeof element?.selectionEnd === 'number' ? element.selectionEnd : prompt.length
        const next = `${prompt.slice(0, start)}${token}${prompt.slice(end)}`
        if (next.length > 4000) {
          setError(t('promptTooLong'))
          return
        }
        setPrompt(next)
        window.setTimeout(() => {
          if (!promptRef.current) return
          promptRef.current.focus()
          promptRef.current.setSelectionRange(start + token.length, start + token.length)
        }, 0)
      }

      const syncMentionFromTextarea = (element) => {
        if (!element || busy || uploadingRefs) {
          setMention(null)
          return
        }
        const next = readMentionToken(element.value, element.selectionStart ?? element.value.length)
        setMention((previous) => {
          if (previous === null && next === null) return previous
          if (previous && next && previous.start === next.start && previous.end === next.end && previous.query === next.query) {
            return previous
          }
          return next
        })
      }

      const selectMentionFile = (file) => {
        if (!file || !mention || busy || uploadingRefs) return
        setError('')
        setRefNotice('')
        let index = references.findIndex((item) => item.path === file.path)
        if (index === -1) {
          const limit = Math.min(selected.refs ?? 14, 14)
          if (references.length >= limit) {
            setError(t('referenceTooMany'))
            setMention(null)
            return
          }
          index = references.length
          setReferences((previous) => [...previous, {
            path: file.path,
            previewUrl: fileUrl(workspaceQuery, file.path),
            name: file.name || fileNameFromPath(file.path),
          }])
        }
        const token = refLabel(index)
        const nextPrompt = `${prompt.slice(0, mention.start)}${token}${prompt.slice(mention.end)}`
        setMention(null)
        setMentionFiles([])
        setMentionError('')
        if (nextPrompt.length > 4000) {
          setError(t('promptTooLong'))
          return
        }
        setPrompt(nextPrompt)
        window.setTimeout(() => {
          const element = promptRef.current
          if (!element) return
          element.focus()
          const cursor = mention.start + token.length
          element.setSelectionRange(cursor, cursor)
        }, 0)
      }

      const uploadReferenceFile = async (file) => {
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result || ''))
          reader.onerror = () => reject(reader.error || new Error('Unable to read file'))
          reader.readAsDataURL(file)
        })
        const response = await fetch('/tuzi-image/upload', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            ...workspacePayload,
            name: file.name || 'clipboard-image',
            dataBase64: dataUrl,
          }),
        })
        const payload = await response.json().catch(() => null)
        if (!response.ok || !payload?.ok) throw payload?.error || { message: `HTTP ${response.status}` }
        return payload.reference
      }

      const addImageFiles = async (inputFiles) => {
        if (busy || uploadingRefs) return
        const files = Array.from(inputFiles || []).filter(Boolean)
        if (files.length === 0) return
        setMention(null)
        setError('')
        setRefNotice('')
        const limit = Math.min(selected.refs ?? 14, 14)
        let next = [...references]
        setUploadingRefs(true)
        try {
          for (const file of files) {
            if (next.length >= limit) {
              setRefNotice(t('referenceTooMany'))
              break
            }
            if (file.type && !file.type.startsWith('image/')) {
              setError(t('referenceUploadFailed') + t('referenceUnsupported'))
              continue
            }
            if (typeof file.size === 'number' && file.size > 20 * 1024 * 1024) {
              setError(t('referenceUploadFailed') + t('referenceTooLargeFile'))
              continue
            }
            try {
              const uploaded = await uploadReferenceFile(file)
              if (!next.some((item) => item.path === uploaded.path)) {
                next = [...next, {
                  path: uploaded.path,
                  previewUrl: uploaded.previewUrl,
                  name: uploaded.name || file.name || 'reference',
                }]
                setReferences(next)
              }
            } catch (reason) {
              setError(t('referenceUploadFailed') + errorText(reason, t))
              break
            }
          }
        } finally {
          setUploadingRefs(false)
        }
      }

      const onPromptPaste = (event) => {
        const items = event.clipboardData?.items ? Array.from(event.clipboardData.items) : []
        const files = items
          .filter((item) => item.kind === 'file' && String(item.type).startsWith('image/'))
          .map((item) => item.getAsFile())
          .filter(Boolean)
        if (files.length === 0) return
        event.preventDefault()
        addImageFiles(files)
      }

      const onPromptDrop = (event) => {
        event.preventDefault()
        event.stopPropagation()
        setDragActive(false)
        const files = Array.from(event.dataTransfer?.files || [])
        if (files.length > 0) addImageFiles(files)
      }

      const addReference = () => {
        if (busy) return
        const value = referenceInput.trim()
        if (!value) return
        setRefNotice('')
        if (references.some((item) => item.path === value)) {
          setRefNotice(t('referenceExists'))
          return
        }
        const limit = Math.min(selected.refs || 14, 14)
        if (references.length >= limit) {
          setRefNotice(t('referenceTooMany'))
          return
        }
        setReferences([...references, {
          path: value,
          previewUrl: fileUrl(workspaceQuery, value),
          name: fileNameFromPath(value),
        }])
        setReferenceInput('')
      }

      const copyPath = async () => {
        if (!currentResult) return
        try {
          await navigator.clipboard.writeText(currentResult.path)
          setCopied(true)
          if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
          copyTimerRef.current = window.setTimeout(() => setCopied(false), 1600)
        } catch {
          setError(t('copyFailed'))
        }
      }

      const openContainingFolder = async () => {
        if (!currentResult || revealing) return
        setError('')
        setRevealing(true)
        try {
          const response = await fetch('/tuzi-image/reveal', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ ...workspacePayload, path: currentResult.path }),
          })
          const payload = await response.json().catch(() => null)
          if (!response.ok || !payload?.ok) throw payload?.error || { message: `HTTP ${response.status}` }
          setAnnouncement(t('revealed'))
        } catch (reason) {
          const message = t('revealFailed') + errorText(reason, t)
          setError(message)
          setAnnouncement(message)
        } finally {
          setRevealing(false)
        }
      }

      const generate = async () => {
        if (busy || uploadingRefs) return
        const text = prompt.trim()
        if (!text) {
          promptRef.current?.focus()
          return
        }
        setError('')
        setAnnouncement('')
        setBusy(true)
        const requestLabel = selected.name
        const controller = new AbortController()
        abortRef.current = controller
        const args = { prompt: text, model: selected.id }
        if (selected.ratios) {
          if (aspect === 'auto') args.size = 'auto'
          else args.aspect_ratio = aspect
        }
        if (selected.resolutions) {
          if (resolution === 'auto') args.quality = 'auto'
          else args.image_size = resolution
        }
        if (selected.qualities) args.quality = quality
        if (selected.sizes) args.size = size
        if (selected.backgrounds && background !== 'auto') args.background = background
        if (selected.complexities && complexity !== 'auto') args.complexity = complexity
        if (references.length > 0) args.reference_images = references.map((item) => item.path)

        try {
          const response = await fetch('/tuzi-image/generate', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ ...workspacePayload, args }),
            signal: controller.signal,
          })
          const payload = await response.json().catch(() => null)
          if (!response.ok || !payload?.ok) throw payload?.error || { message: `HTTP ${response.status}` }
          const nextResult = {
            ...payload.result,
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            previewUrl: payload.previewUrl,
            prompt: text,
            modelName: selected.name,
          }
          setResults((previous) => [nextResult, ...previous].slice(0, 6))
          setResultId(nextResult.id)
          setPreviewBroken(false)
          setAnnouncement(`${t('resultStatus')} · ${requestLabel}`)
        } catch (reason) {
          if (reason?.name !== 'AbortError') {
            const message = t('requestFailed') + errorText(reason, t)
            setError(message)
            setAnnouncement(message)
          }
        } finally {
          if (abortRef.current === controller) abortRef.current = null
          setBusy(false)
        }
      }

      const statusPill = (() => {
        if (status.phase === 'loading') return { tone: 'loading', text: t('statusLoading') }
        if (status.phase === 'error') return { tone: 'warn', text: t('statusConfigError') + status.message }
        if (status.phase === 'ready' && !status.keyConfigured) return { tone: 'warn', text: t('statusNoKey') }
        if (status.phase === 'ready') return { tone: 'ready', text: t('statusReady') }
        return { tone: 'loading', text: t('statusLoading') }
      })()

      const openDialog = () => {
        setError('')
        setAnnouncement('')
        setMention(null)
        setMentionFiles([])
        setMentionError('')
        setOpen(true)
      }

      const scopeLabel = panelMode ? t('projectLabel') : t('workspacePrefix')
      const dialogNode = h('section', {
        ref: dialogRef,
        className: cls('tz-dialog', panelMode && 'tz-panel-dialog'),
        role: panelMode ? 'region' : 'dialog',
        ...(panelMode ? {} : { 'aria-modal': 'true' }),
        'aria-label': t('title'),
        tabIndex: -1,
      },
        h('header', { className: 'tz-header' },
          h('span', { className: 'tz-brand' }, h(TriggerIcon, { size: 23 })),
          h('div', { className: 'tz-title-wrap' },
            h('h2', { className: 'tz-title', id: 'tz-studio-title' }, t('title')),
            h('p', { className: 'tz-subtitle' },
              t('subtitle'),
              status.phase === 'ready' && status.workspaceName
                ? h('span', { className: 'tz-mobile-workspace' }, ` · ${scopeLabel} ${status.workspaceName}`)
                : null)),
          status.phase === 'ready' && status.workspaceName
            ? h('span', { className: 'tz-status', 'data-tone': statusPill.tone },
              h('span', { className: 'tz-status-dot' }),
              h('span', null, `${scopeLabel} · ${status.workspaceName}`))
            : null,
          h('span', { className: 'tz-status', 'data-tone': statusPill.tone, title: statusPill.text },
            h('span', { className: 'tz-status-dot' }),
            h('span', null, statusPill.text)),
          panelMode
            ? null
            : h('button', { type: 'button', className: 'tz-icon-btn', 'aria-label': t('close'), title: t('close'), onClick: close },
              h('svg', { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', 'aria-hidden': true },
                h('path', { d: 'm6 6 12 12M18 6 6 18' })))),
        panelMode
          ? h('div', { className: 'tz-project-bar' },
            h('div', { className: 'tz-project-bar-info' },
              h('span', { className: 'tz-project-bar-icon' }, h(FolderIcon, { size: 15 })),
              h('div', { className: 'tz-project-bar-copy' },
                h('span', { className: 'tz-project-bar-label' }, t('projectBoundLabel')),
                h('code', { className: 'tz-project-bar-path', title: project.path }, project.path))),
            h('div', { className: 'tz-project-bar-actions' },
              h('button', {
                type: 'button',
                className: 'tz-add-btn',
                disabled: busy || projectBusy,
                onClick: onPickProject,
              }, projectBusy ? t('projectOpening') : t('projectChange')),
              h('button', {
                type: 'button',
                className: 'tz-add-btn',
                disabled: busy || projectBusy,
                onClick: onUnbindProject,
              }, t('projectUnbind'))))
          : null,
          h('div', { className: 'tz-body' },
            h('div', { className: 'tz-left' },
              h('div', { className: 'tz-left-scroll' },
                status.phase === 'ready' && status.keyConfigured === false
                  ? h('div', { className: 'tz-banner', role: 'status' }, h('span', null, '⚠'), h('span', null, t('statusNoKey')))
                  : null,
                status.phase === 'error'
                  ? h('div', { className: 'tz-banner tz-banner--error', role: 'alert' }, h('span', null, '!'), h('span', null, t('statusConfigError') + status.message))
                  : null,
                h('section', { className: 'tz-section' },
                  h('div', { className: 'tz-section-head' },
                    h('h3', { className: 'tz-eyebrow' }, t('modelHeading')),
                    h('p', { className: 'tz-muted' },
                      modelsPhase === 'ready'
                        ? t('modelsCount', {
                          count: (showAllModels ? availableModels : availableModels.filter((model) => model.imageLikely)).length,
                        })
                        : t('modelHint'))),
                  h('div', { className: 'tz-model-tools' },
                    h('input', {
                      className: 'tz-model-search',
                      value: modelQuery,
                      disabled: busy,
                      placeholder: t('modelsSearchPlaceholder'),
                      'aria-label': t('modelsSearchPlaceholder'),
                      onChange: (event) => setModelQuery(event.target.value),
                    }),
                    h('button', {
                      type: 'button',
                      className: 'tz-model-toggle',
                      'aria-pressed': showAllModels,
                      title: t('modelsShowAll'),
                      disabled: busy,
                      onClick: () => setShowAllModels((value) => !value),
                    }, t('modelsShowAll')),
                    h('button', {
                      type: 'button',
                      className: 'tz-model-refresh',
                      title: t('modelsRefresh'),
                      disabled: busy || modelsPhase === 'loading',
                      onClick: () => refreshModels(true),
                    }, modelsPhase === 'loading' ? '…' : t('modelsRefresh'))),
                  showAllModels
                    ? h('p', { className: 'tz-muted', style: { marginBottom: '8px' } }, t('modelsAllHint'))
                    : null,
                  modelsError
                    ? h('div', { className: 'tz-model-state tz-model-state--error', role: 'alert', style: { marginBottom: '8px' } },
                      h('span', null, t('modelsError') + modelsError),
                      h('button', { type: 'button', className: 'tz-add-btn', onClick: () => refreshModels(true) }, t('modelsRetry')))
                    : null,
                  modelsPhase === 'loading' && models.length === 0
                    ? h('div', { className: 'tz-model-state', role: 'status' },
                      h('span', { className: 'tz-spinner', style: { width: '16px', height: '16px', borderWidth: '2px' } }),
                      h('span', null, t('modelsLoading')))
                    : visibleModels.length > 0
                      ? h('div', { className: 'tz-model-scroll', role: 'group', 'aria-label': t('modelHeading') },
                        h('div', { className: 'tz-model-grid' },
                          visibleModels.map((model) => h(ModelCard, {
                            key: model.id,
                            model,
                            selected: model.id === selected.id,
                            pinned: pinnedIds.includes(model.id),
                            onSelect: () => selectModel(model),
                            onTogglePin: () => togglePin(model.id),
                            t,
                            disabled: busy,
                          }))))
                      : h('div', { className: 'tz-model-state' }, t('modelsEmpty')),
                  h('div', { className: 'tz-current-model', title: selected.id },
                    h('span', { className: 'tz-current-model-label' }, t('currentModelLabel')),
                    h('span', { className: 'tz-current-model-name' },
                      selected.name,
                      selected.name !== selected.id
                        ? h('code', { className: 'tz-current-model-id' }, selected.id)
                        : null)),
                  h('div', { className: 'tz-model-detail' }, t(selected.detail))),
                h('section', { className: 'tz-section' },
                  h('div', { className: 'tz-section-head' },
                    h('h3', { className: 'tz-eyebrow' }, t('promptHeading')),
                    h('p', { className: 'tz-muted' }, t('promptHint'))),
                  h('textarea', {
                    ref: promptRef,
                    className: cls('tz-textarea', dragActive && 'tz-drop-active'),
                    value: prompt,
                    readOnly: busy,
                    maxLength: 4000,
                    placeholder: t('promptPlaceholder'),
                    'aria-label': t('promptHeading'),
                    'aria-busy': uploadingRefs,
                    'aria-autocomplete': 'list',
                    onChange: (event) => {
                      setPrompt(event.target.value)
                      syncMentionFromTextarea(event.target)
                    },
                    onClick: (event) => syncMentionFromTextarea(event.currentTarget),
                    onKeyUp: (event) => {
                      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
                        syncMentionFromTextarea(event.currentTarget)
                      }
                    },
                    onBlur: () => {
                      window.setTimeout(() => setMention(null), 160)
                    },
                    onPaste: onPromptPaste,
                    onDragEnter: (event) => {
                      event.preventDefault()
                      setDragActive(true)
                    },
                    onDragOver: (event) => {
                      event.preventDefault()
                      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
                      setDragActive(true)
                    },
                    onDragLeave: () => setDragActive(false),
                    onDrop: onPromptDrop,
                    onKeyDown: (event) => {
                      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                        event.preventDefault()
                        generate()
                        return
                      }
                      if (mention && !busy && !uploadingRefs) {
                        const count = mentionFiles.length
                        if (event.key === 'ArrowDown') {
                          event.preventDefault()
                          if (count > 0) setMentionIndex((value) => (Math.min(value, count - 1) + 1) % count)
                          return
                        }
                        if (event.key === 'ArrowUp') {
                          event.preventDefault()
                          if (count > 0) setMentionIndex((value) => (Math.min(value, count - 1) - 1 + count) % count)
                          return
                        }
                        if (event.key === 'Escape') {
                          event.preventDefault()
                          event.stopPropagation()
                          setMention(null)
                          setMentionFiles([])
                          setMentionError('')
                          return
                        }
                        if ((event.key === 'Enter' || event.key === 'Tab') && count > 0) {
                          event.preventDefault()
                          selectMentionFile(mentionFiles[Math.min(mentionIndex, count - 1)])
                          return
                        }
                      }
                    },
                  }),
                  mention && !busy && !uploadingRefs
                    ? h('div', {
                      className: 'tz-mention-popover',
                      ref: mentionListRef,
                      role: 'listbox',
                      'aria-label': t('mentionLabel'),
                    },
                    h('div', { className: 'tz-mention-head' },
                      h(TriggerIcon, { size: 13 }),
                      h('span', null, t('mentionHint'))),
                    mentionLoading && mentionFiles.length === 0
                      ? h('div', { className: 'tz-mention-state', role: 'status' },
                        h('span', { className: 'tz-spinner', style: { width: '14px', height: '14px', borderWidth: '2px' } }),
                        h('span', null, t('mentionLoading')))
                      : mentionError
                        ? h('div', { className: 'tz-mention-state', role: 'alert' }, t('mentionError') + mentionError)
                        : mentionFiles.length === 0
                          ? h('div', { className: 'tz-mention-state' }, t('mentionEmpty'))
                          : mentionFiles.map((file, index) => h('button', {
                            key: file.path,
                            type: 'button',
                            className: 'tz-mention-item',
                            role: 'option',
                            'aria-selected': index === Math.min(mentionIndex, mentionFiles.length - 1),
                            title: file.path,
                            onMouseDown: (event) => event.preventDefault(),
                            onMouseEnter: () => setMentionIndex(index),
                            onClick: () => selectMentionFile(file),
                          },
                          h('img', {
                            className: 'tz-mention-thumb',
                            src: fileUrl(workspaceQuery, file.path),
                            alt: '',
                            onError: (event) => { event.currentTarget.style.visibility = 'hidden' },
                          }),
                          h('span', { className: 'tz-mention-copy' },
                            h('span', { className: 'tz-mention-name' }, file.name),
                            h('span', { className: 'tz-mention-path' }, file.path)),
                          h('span', { className: 'tz-mention-size' }, formatFileSize(file.size)))))
                    : null,
                  h('div', { className: 'tz-prompt-foot' },
                    h('p', { className: 'tz-muted' }, t('promptPasteHint')),
                    h('p', { className: 'tz-muted' }, `${prompt.length} / 4000`)),
                  references.length > 0
                    ? h('div', { className: 'tz-ref-mentions' },
                      h('span', { className: 'tz-ref-mention-label' }, t('refMentionLabel')),
                      references.map((item, index) => h('button', {
                        key: `${item.path}-${index}`,
                        type: 'button',
                        className: 'tz-ref-mention',
                        disabled: busy || uploadingRefs,
                        title: item.name,
                        onClick: () => insertReferenceMention(index),
                      }, refLabel(index))))
                    : null),
                h('section', { className: 'tz-controls', 'aria-label': t('settingsHeading') },
                  selected.ratios
                    ? h('div', { className: 'tz-control-group' },
                      h('div', { className: 'tz-control-label' }, t('aspectLabel')),
                      h('div', { className: 'tz-ratio-grid', role: 'group', 'aria-label': t('aspectLabel') },
                        selected.ratios.map((item) => h('button', {
                          key: item,
                          type: 'button',
                          className: 'tz-chip',
                          'aria-pressed': aspect === item,
                          disabled: busy,
                          onClick: () => setAspect(item),
                        },
                        item === 'auto'
                          ? h('span', { className: 'tz-ratio-auto', 'aria-hidden': true }, '✦')
                          : h('span', { className: 'tz-ratio-glyph', style: ratioDimensions(item), 'aria-hidden': true }),
                        h('span', null, item === 'auto' ? t('auto') : ratioText(item))))))
                    : null,
                  selected.resolutions
                    ? h('div', { className: 'tz-control-group' },
                      h('div', { className: 'tz-control-label' }, t('resolutionLabel')),
                      h('div', { className: 'tz-segments', role: 'group', 'aria-label': t('resolutionLabel') },
                        selected.resolutions.map((item) => h('button', {
                          key: item,
                          type: 'button',
                          className: 'tz-segment',
                          'aria-pressed': resolution === item,
                          disabled: busy,
                          onClick: () => setResolution(item),
                        }, resolutionText(item, t)))))
                    : null,
                  selected.qualities
                    ? h('div', { className: 'tz-control-group' },
                      h('div', { className: 'tz-control-label' }, t('qualityLabel')),
                      h('div', { className: 'tz-segments', role: 'group', 'aria-label': t('qualityLabel') },
                        selected.qualities.map((item) => h('button', {
                          key: item,
                          type: 'button',
                          className: 'tz-segment',
                          'aria-pressed': quality === item,
                          disabled: busy,
                          onClick: () => setQuality(item),
                        }, qualityText(item, t)))))
                    : null,
                  selected.sizes
                    ? h('div', { className: 'tz-control-group' },
                      h('div', { className: 'tz-control-label' }, t('sizeLabel')),
                      h('div', { className: 'tz-ratio-grid', role: 'group', 'aria-label': t('sizeLabel') },
                        selected.sizes.map((item) => h('button', {
                          key: item,
                          type: 'button',
                          className: 'tz-chip',
                          'aria-pressed': size === item,
                          disabled: busy,
                          onClick: () => setSize(item),
                        }, item === 'auto' ? t('auto') : item))))
                    : null,
                  selected.complexities
                    ? h('div', { className: 'tz-control-group' },
                      h('div', { className: 'tz-control-label' }, t('complexityLabel')),
                      h('div', { className: 'tz-segments', role: 'group', 'aria-label': t('complexityLabel') },
                        selected.complexities.map((item) => h('button', {
                          key: item,
                          type: 'button',
                          className: 'tz-segment',
                          'aria-pressed': complexity === item,
                          disabled: busy,
                          onClick: () => setComplexity(item),
                        }, complexityText(item, t)))))
                    : null,
                  selected.backgrounds
                    ? h('div', { className: 'tz-control-group' },
                      h('div', { className: 'tz-control-label' }, t('backgroundLabel')),
                      h('div', { className: 'tz-segments', role: 'group', 'aria-label': t('backgroundLabel') },
                        selected.backgrounds.map((item) => h('button', {
                          key: item,
                          type: 'button',
                          className: 'tz-segment',
                          'aria-pressed': background === item,
                          disabled: busy,
                          onClick: () => setBackground(item),
                        }, backgroundText(item, t)))))
                    : null,
                  selected.builtIn
                    ? h('div', { className: 'tz-builtin' },
                      h('span', { className: 'tz-builtin-mark' }, selected.builtIn),
                      h('div', null,
                        h('div', { className: 'tz-control-label' }, t('builtin')),
                        h('p', { className: 'tz-muted' }, t('builtinNote'))))
                    : null),
                h('section', { className: 'tz-section' },
                  h('div', { className: 'tz-section-head' },
                    h('h3', { className: 'tz-eyebrow' }, t('referencesHeading')),
                    h('p', { className: 'tz-muted' }, `${references.length} / ${Math.min(selected.refs || 14, 14)}`)),
                  h('p', { className: 'tz-ref-tip' },
                    h(TriggerIcon, { size: 14 }),
                    h('span', null, t('referenceHint'))),
                  h('div', { className: 'tz-ref-row' },
                    h('input', {
                      className: 'tz-ref-input',
                      value: referenceInput,
                      disabled: busy || uploadingRefs,
                      placeholder: t('referencePlaceholder'),
                      'aria-label': t('referencesHeading'),
                      onChange: (event) => setReferenceInput(event.target.value),
                      onKeyDown: (event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          addReference()
                        }
                      },
                    }),
                    h('button', { type: 'button', className: 'tz-add-btn', disabled: busy || uploadingRefs, onClick: addReference }, t('referenceAdd')),
                    h('button', {
                      type: 'button',
                      className: 'tz-add-btn',
                      disabled: busy || uploadingRefs,
                      onClick: () => fileInputRef.current?.click(),
                    }, t('referenceChoose')),
                    h('input', {
                      ref: fileInputRef,
                      type: 'file',
                      accept: 'image/png,image/jpeg,image/webp,image/gif',
                      multiple: true,
                      style: { display: 'none' },
                      'aria-hidden': true,
                      tabIndex: -1,
                      onChange: (event) => {
                        const files = event.target.files
                        addImageFiles(files)
                        event.target.value = ''
                      },
                    })),
                  uploadingRefs
                    ? h('div', { className: 'tz-ref-progress', role: 'status' },
                      h('span', { className: 'tz-spinner', style: { width: '14px', height: '14px', borderWidth: '2px' } }),
                      h('span', null, t('referenceUploading')))
                    : null,
                  refNotice
                    ? h('p', { className: 'tz-muted', role: 'status', style: { marginTop: '6px', color: 'var(--dsw-alias-state-warn-primary)' } }, refNotice)
                    : null,
                  references.length === 0
                    ? h('p', { className: 'tz-ref-empty', style: { marginTop: '8px' } }, t('referenceEmpty'))
                    : h('div', { className: 'tz-ref-list', style: { marginTop: '8px' } },
                      references.map((item, index) => h('div', { className: 'tz-ref-chip', key: `${item.path}-${index}` },
                        h('span', { className: 'tz-ref-order' }, refLabel(index)),
                        h('img', {
                          className: 'tz-ref-thumb',
                          src: item.previewUrl,
                          alt: '',
                          onError: (event) => { event.currentTarget.style.visibility = 'hidden' },
                        }),
                        h('span', { className: 'tz-ref-name', title: item.path }, item.name || fileNameFromPath(item.path)),
                        h('button', {
                          type: 'button',
                          className: 'tz-ref-remove',
                          disabled: busy || uploadingRefs,
                          'aria-label': `${t('referencesHeading')} ${refLabel(index)}`,
                          title: t('referencesHeading'),
                          onClick: () => setReferences(references.filter((_, i) => i !== index)),
                        }, '×')))))),
              h('div', { className: 'tz-left-footer' },
                error
                  ? h('div', { className: 'tz-banner tz-banner--error', role: 'alert', style: { marginBottom: '10px' } },
                    h('span', null, '!'), h('span', null, error))
                  : null,
                h('div', { className: 'tz-footer-actions' },
                  h('button', {
                    type: 'button',
                    className: 'tz-generate',
                    disabled: busy || uploadingRefs || prompt.trim() === '' || (status.phase === 'ready' && status.keyConfigured === false),
                    onClick: generate,
                  }, busy ? h('span', { className: 'tz-spinner', style: { width: '17px', height: '17px', borderWidth: '2px' } }) : h(TriggerIcon, { size: 18 }),
                  h('span', null, busy ? t('generating') : t('generate'))),
                  busy
                    ? h('button', { type: 'button', className: 'tz-cancel', onClick: close }, t('cancel'))
                    : null),
                h('p', { className: 'tz-shortcut' }, t('shortcut')))),
            h('div', { className: 'tz-right' },
              h('div', { className: 'tz-preview-head' },
                h('h3', { className: 'tz-eyebrow' }, t('stageHeading')),
                currentResult
                  ? h('span', { className: 'tz-preview-badge' }, `${currentResult.modelName || currentResult.model} · ${currentResult.mediaType.replace('image/', '').toUpperCase()}`)
                  : null),
              h('div', { className: 'tz-stage' },
                currentResult
                  ? h('div', { className: 'tz-stage-inner' },
                    previewBroken
                      ? h('p', { className: 'tz-stage-broken' }, t('previewBroken'))
                      : h('img', {
                        className: 'tz-stage-image',
                        src: currentResult.previewUrl,
                        alt: currentResult.prompt || t('previewAlt'),
                        onError: () => setPreviewBroken(true),
                      }))
                  : h('div', { className: 'tz-empty' },
                    h(EmptyArt),
                    h('h4', { className: 'tz-empty-title' }, t('emptyTitle')),
                    h('p', { className: 'tz-empty-copy' }, t('emptyBody')),
                    h('span', { className: 'tz-empty-tip' }, h(TriggerIcon, { size: 13 }), t('stageTip'))),
                busy
                  ? h('div', { className: 'tz-busy', role: 'status', 'aria-live': 'polite' },
                    h('span', { className: 'tz-spinner' }),
                    h('p', { className: 'tz-busy-title' }, t(`stage${stage}`)),
                    h('p', { className: 'tz-busy-copy' }, `${t('waiting')} · ${selected.async ? t('badgeAsync') : selected.name}`),
                    h('div', { className: 'tz-progress', 'aria-hidden': true }, h('span', { className: 'tz-progress-bar' })),
                    h('span', { className: 'tz-elapsed' }, `${t('elapsed')} ${elapsed}s`))
                  : null),
              currentResult
                ? h('div', { className: 'tz-result-section' },
                  h('div', { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' } },
                    h('div', { className: 'tz-result-info' },
                      h('div', { className: 'tz-result-meta' },
                        h('span', null, t('resultStatus')),
                        h('span', { className: 'tz-result-dot' }),
                        h('span', null, `${currentResult.image?.width || '?'} × ${currentResult.image?.height || '?'}`),
                        h('span', { className: 'tz-result-dot' }),
                        h('span', null, `${(currentResult.bytes / 1024 / 1024).toFixed(2)} MB`)),
                      h('code', { className: 'tz-result-path', title: currentResult.path }, currentResult.path)),
                    h('div', { className: 'tz-result-actions' },
                      h('button', { type: 'button', className: 'tz-action-btn', disabled: busy || uploadingRefs || prompt.trim() === '' || (status.phase === 'ready' && status.keyConfigured === false), onClick: generate }, t('regenerate')),
                      h('button', {
                        type: 'button',
                        className: 'tz-action-btn',
                        disabled: revealing || busy,
                        title: t('openFolder'),
                        'aria-label': t('openFolder'),
                        onClick: openContainingFolder,
                      },
                      h('svg', {
                        width: 13,
                        height: 13,
                        viewBox: '0 0 24 24',
                        fill: 'none',
                        stroke: 'currentColor',
                        strokeWidth: 1.8,
                        strokeLinecap: 'round',
                        strokeLinejoin: 'round',
                        'aria-hidden': true,
                      }, h('path', { d: 'M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10Z' })),
                      h('span', null, revealing ? t('revealing') : t('openFolder'))),
                      h('button', { type: 'button', className: 'tz-action-btn', onClick: copyPath }, copied ? t('copied') : t('copyPath')),
                      h('a', { className: 'tz-action-btn', href: currentResult.previewUrl, target: '_blank', rel: 'noreferrer' }, t('openOriginal')),
                      h('a', { className: 'tz-action-btn', href: currentResult.previewUrl, download: currentResult.image?.name || pathLeaf(currentResult.path) }, t('download')))))
                : null,
              results.length > 0
                ? h('div', { className: 'tz-history' },
                  h('span', { className: 'tz-history-label' }, t('historyHeading')),
                  h('div', { className: 'tz-history-list' },
                    results.map((item) => h('button', {
                      key: item.id,
                      type: 'button',
                      className: 'tz-history-thumb',
                      'aria-pressed': currentResult?.id === item.id,
                      title: item.prompt,
                      onClick: () => setResultId(item.id),
                    }, h('img', { src: item.previewUrl, alt: '' })))))
                : null,
              h('span', {
                className: 'tz-sr-only',
                role: 'status',
                'aria-live': 'polite',
                'aria-atomic': true,
              }, announcement))))

      if (panelMode) {
        return h(React.Fragment, null,
          h('style', null, CSS),
          h('div', { className: 'tz-panel' },
            h('div', { className: 'tz-panel-frame' }, dialogNode)))
      }

      return h(React.Fragment, null,
        h('button', {
          ref: triggerRef,
          type: 'button',
          className: 'tz-trigger',
          'aria-haspopup': 'dialog',
          'aria-expanded': open,
          'aria-label': t('triggerAria'),
          onClick: openDialog,
        }, h(TriggerIcon, { size: 17 }), h('span', null, t('trigger'))),
        open && h(Portal, null,
          h('style', null, CSS),
          h('div', {
            className: 'tz-overlay',
            onMouseDown: (event) => {
              if (event.target === event.currentTarget) close()
            },
          }, dialogNode)))
    }

    function pathLeaf(value) {
      return String(value || '').split(/[\\/]/u).pop() || 'tuzi-image'
    }

    function ProjectEmpty({ t, projectBusy, projectError, onPickProject }) {
      return h('div', { className: 'tz-panel' },
        h('style', null, CSS),
        h('div', { className: 'tz-panel-frame' },
          h('section', { className: 'tz-project-empty', 'aria-label': t('projectBindTitle') },
            h('div', { className: 'tz-project-empty-icon' }, h(TriggerIcon, { size: 30 })),
            h('h2', { className: 'tz-project-empty-title' }, t('projectBindTitle')),
            h('p', { className: 'tz-project-empty-copy' }, t('projectBindCopy')),
            projectError
              ? h('div', { className: 'tz-banner tz-banner--error', role: 'alert' },
                h('span', null, '!'), h('span', null, projectError))
              : null,
            h('button', {
              type: 'button',
              className: 'tz-generate tz-project-bind-btn',
              disabled: projectBusy,
              onClick: onPickProject,
            }, h(FolderIcon, { size: 17 }), h('span', null, projectBusy ? t('projectOpening') : t('projectChoose'))),
            h('p', { className: 'tz-project-empty-hint' }, t('projectBindHint')))))
    }

    function StudioPanel({ pickDirectory, t, getLocale, useDocumentPortal }) {
      const [project, setProject] = useState(loadProjectBinding)
      const [projectBusy, setProjectBusy] = useState(false)
      const [projectError, setProjectError] = useState('')

      const chooseProject = async () => {
        if (projectBusy) return
        setProjectError('')
        setProjectBusy(true)
        try {
          const picked = await pickDirectory()
          if (!picked) return
          const response = await fetch(`/tuzi-image/status?project=${encodeURIComponent(picked)}`, { credentials: 'same-origin' })
          const payload = await response.json().catch(() => null)
          if (!response.ok || !payload?.ok) throw new Error(payload?.error?.message || `HTTP ${response.status}`)
          const next = {
            path: picked,
            name: payload.status?.workspaceName || fileNameFromPath(picked),
          }
          saveProjectBinding(next)
          setProject(next)
        } catch (reason) {
          setProjectError(t('projectBindFailed') + (reason instanceof Error ? reason.message : String(reason)))
        } finally {
          setProjectBusy(false)
        }
      }

      const unbindProject = () => {
        if (projectBusy) return
        saveProjectBinding(null)
        setProjectError('')
        setProject(null)
      }

      if (!project) {
        return h(ProjectEmpty, { t, projectBusy, projectError, onPickProject: chooseProject })
      }

      return h(Studio, {
        key: project.path,
        sessionId: '',
        project,
        panelMode: true,
        projectBusy,
        onPickProject: chooseProject,
        onUnbindProject: unbindProject,
        t,
        getLocale,
        useDocumentPortal,
      })
    }

    return {
      inject: ['slots', 'locale', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICTIONARY), 'tuzi-image-studio: locale')
        const t = ctx.locale.bind(NS)
        const getLocale = () => ctx.locale.getLocale().active
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'tuzi-artboard',
          order: 20,
          label: () => t('panelLabel'),
        }, (props) => h(TriggerIcon, { size: props.size || 18 })))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'tuzi-artboard',
        }, (props) => h(StudioPanel, {
          ...props,
          t,
          getLocale,
          pickDirectory: () => ctx.uiWorkspace.pickDirectory(),
        })))
      },
    }
  },
})
