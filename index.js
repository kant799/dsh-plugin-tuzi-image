import { createHash, randomBytes } from 'node:crypto'
import { homedir } from 'node:os'
import path from 'node:path'
import { lstat, mkdir, readdir, readFile, realpath, stat, writeFile } from 'node:fs/promises'
import {
  DEFAULT_BASE_URL,
  DEFAULT_MODEL,
  TuziError,
  generateTuziImage,
  normalizeBaseUrl,
  sniffImageMediaType,
} from './lib/tuzi.js'

export const name = 'tuzi-image-gen'
export const inject = ['tools']

const TOOL_NAME = 'tuzi_generate_image'
const MAX_REFERENCE_IMAGE_BYTES = 20 * 1024 * 1024
const MAX_STUDIO_REQUEST_BYTES = 1024 * 1024
const MAX_STUDIO_UPLOAD_BYTES = 30 * 1024 * 1024
const MAX_STUDIO_PREVIEW_BYTES = 32 * 1024 * 1024
const MODEL_CACHE_TTL_MS = 120_000
const MODEL_FETCH_TIMEOUT_MS = 30_000
const OUTPUT_DIRECTORY = 'tuzi-images'
const STUDIO_MODELS_PATH = '/tuzi-image/models'
const STUDIO_UPLOAD_PATH = '/tuzi-image/upload'
const STUDIO_FILES_PATH = '/tuzi-image/files'
const STUDIO_STATUS_PATH = '/tuzi-image/status'
const STUDIO_GENERATE_PATH = '/tuzi-image/generate'
const STUDIO_FILE_PATH = '/tuzi-image/file'
const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.gif']
const MEDIA_EXTENSIONS = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
}
const CONFIG_KEYS = new Set([
  'apiKeyEnv',
  'baseUrl',
  'model',
  'quality',
  'imageSize',
  'timeoutMs',
  'pollIntervalMs',
  'maxPollAttempts',
  'attachImage',
])

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

function optionalString(config, key) {
  const value = config[key]
  if (value === undefined || value === null) return null
  if (typeof value !== 'string') throw new Error(`tuzi-image-gen: config.${key} must be a string`)
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

function positiveInteger(config, key, fallback) {
  const value = config[key]
  if (value === undefined || value === null) return fallback
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`tuzi-image-gen: config.${key} must be a positive integer`)
  }
  return value
}

export function normalizePluginConfig(input) {
  const config = input ?? {}
  if (typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('tuzi-image-gen: config must be an object')
  }
  for (const key of Object.keys(config)) {
    if (!CONFIG_KEYS.has(key)) throw new Error(`tuzi-image-gen: unknown config field "${key}"`)
  }

  const apiKeyEnv = optionalString(config, 'apiKeyEnv') ?? 'TUZI_API_KEY'
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/u.test(apiKeyEnv)) {
    throw new Error('tuzi-image-gen: config.apiKeyEnv must be an environment variable name')
  }
  const baseUrlValue = optionalString(config, 'baseUrl')
  const quality = optionalString(config, 'quality')
  if (quality !== null && quality !== 'normal' && quality !== '2k') {
    throw new Error('tuzi-image-gen: config.quality must be "normal" or "2k"')
  }
  const imageSizeValue = optionalString(config, 'imageSize')
  const imageSize = imageSizeValue === null ? null : imageSizeValue.toUpperCase()
  if (imageSize !== null && !['1K', '2K', '4K'].includes(imageSize)) {
    throw new Error('tuzi-image-gen: config.imageSize must be 1K, 2K, or 4K')
  }
  const attachImage = config.attachImage ?? true
  if (typeof attachImage !== 'boolean') {
    throw new Error('tuzi-image-gen: config.attachImage must be a boolean')
  }

  return {
    apiKeyEnv,
    baseUrl: baseUrlValue === null ? null : normalizeBaseUrl(baseUrlValue),
    model: optionalString(config, 'model'),
    quality,
    imageSize,
    timeoutMs: positiveInteger(config, 'timeoutMs', 1_860_000),
    pollIntervalMs: positiveInteger(config, 'pollIntervalMs', 5000),
    maxPollAttempts: positiveInteger(config, 'maxPollAttempts', 360),
    attachImage,
  }
}

function parseEnvContent(content) {
  const values = {}
  for (const line of content.split(/\r?\n/u)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const index = trimmed.indexOf('=')
    if (index === -1) continue
    const key = trimmed.slice(0, index).trim()
    let value = trimmed.slice(index + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    values[key] = value
  }
  return values
}

async function readEnvFile(filePath) {
  try {
    return parseEnvContent(await readFile(filePath, 'utf8'))
  } catch {
    return {}
  }
}

async function loadEnvFiles(cwd) {
  const home = homedir()
  const [homeValues, projectValues] = await Promise.all([
    readEnvFile(path.join(home, '.tuzi-skills', '.env')),
    readEnvFile(path.join(cwd, '.tuzi-skills', '.env')),
  ])
  return { ...homeValues, ...projectValues }
}

function envValue(name, fileValues) {
  const fromProcess = process.env[name]
  if (typeof fromProcess === 'string' && fromProcess.trim() !== '') return fromProcess.trim()
  const fromFile = fileValues[name]
  return typeof fromFile === 'string' && fromFile.trim() !== '' ? fromFile.trim() : null
}

function extractFrontMatter(content) {
  const match = content.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*(?:\r?\n|$)/u)
  return match ? match[1] : null
}

function parseExtendYaml(yaml) {
  const config = { default_model: { tuzi: null } }
  let inDefaultModel = false
  for (const line of yaml.split(/\r?\n/u)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    if (trimmed.startsWith('-')) continue
    const colon = trimmed.indexOf(':')
    if (colon === -1) continue
    const key = trimmed.slice(0, colon).trim()
    let value = trimmed.slice(colon + 1).trim().replace(/^['"]|['"]$/gu, '')
    if (value === '' || value === 'null') value = null

    if (key === 'default_model') {
      inDefaultModel = true
      config.default_model ??= { tuzi: null }
      continue
    }
    if (inDefaultModel && key === 'tuzi') {
      config.default_model.tuzi = value
      continue
    }
    inDefaultModel = false
    if (key === 'default_quality') config.default_quality = value
    else if (key === 'default_aspect_ratio') config.default_aspect_ratio = value
    else if (key === 'default_image_size') {
      config.default_image_size = value === null ? null : value.toUpperCase()
    }
  }
  return config
}

async function loadExtendConfig(cwd) {
  const candidates = [
    path.join(cwd, '.tuzi-skills', 'tuzi-image-gen', 'EXTEND.md'),
    path.join(homedir(), '.tuzi-skills', 'tuzi-image-gen', 'EXTEND.md'),
  ]
  for (const candidate of candidates) {
    try {
      const yaml = extractFrontMatter(await readFile(candidate, 'utf8'))
      if (yaml) return parseExtendYaml(yaml)
    } catch {
      // Missing or unreadable Tuzi extension files are optional.
    }
  }
  return {}
}

async function resolveApiKey(ctx, apiKeyEnv, fileValues) {
  const credentials = ctx.get?.('credentials')
  if (credentials && typeof credentials.resolve === 'function') {
    try {
      const resolved = await credentials.resolve(apiKeyEnv)
      if (resolved?.value) return resolved.value
    } catch {
      // Fall back to the Tuzi environment and dotenv lookup below.
    }
  }
  return envValue(apiKeyEnv, fileValues)
}

function isInside(root, candidate) {
  const relative = path.relative(root, candidate)
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative))
}

function assertInside(root, candidate, description = 'Path') {
  if (!isInside(root, candidate)) {
    throw new TuziError(
      `${description} must stay inside the session workspace: ${root}`,
      'TUZI_PATH_OUTSIDE_WORKSPACE',
    )
  }
}

async function existingPathType(candidate) {
  try {
    const info = await lstat(candidate)
    if (info.isSymbolicLink()) return 'symlink'
    if (info.isDirectory()) return 'directory'
    if (info.isFile()) return 'file'
    return 'other'
  } catch (error) {
    if (error?.code === 'ENOENT') return undefined
    throw error
  }
}

async function assertParentInsideWorkspace(root, directory) {
  let current = directory
  while (true) {
    const type = await existingPathType(current)
    if (type !== undefined) {
      const real = await realpath(current)
      assertInside(root, real, 'Output directory')
      if ((await stat(real)).isDirectory() === false) {
        throw new TuziError(`Output parent is not a directory: ${current}`, 'TUZI_OUTPUT_INVALID')
      }
      return
    }
    const parent = path.dirname(current)
    if (parent === current) {
      throw new TuziError('No existing parent directory was found for the output path.', 'TUZI_OUTPUT_INVALID')
    }
    current = parent
  }
}

function extensionMatches(extension, mediaType) {
  if (mediaType === 'image/jpeg') return extension === '.jpg' || extension === '.jpeg'
  return extension === MEDIA_EXTENSIONS[mediaType]
}

function withMediaExtension(targetBase, mediaType) {
  const extension = path.extname(targetBase)
  if (!extension) return `${targetBase}${MEDIA_EXTENSIONS[mediaType]}`
  if (extensionMatches(extension.toLowerCase(), mediaType)) return targetBase
  return `${targetBase.slice(0, -extension.length)}${MEDIA_EXTENSIONS[mediaType]}`
}

function possibleFinalPaths(targetBase) {
  return [...new Set(Object.keys(MEDIA_EXTENSIONS).map((mediaType) => withMediaExtension(targetBase, mediaType)))]
}

async function assertOutputDoesNotExist(candidates) {
  for (const candidate of candidates) {
    if (await existingPathType(candidate) !== undefined) {
      throw new TuziError(
        `Output path already exists: ${candidate}. Choose a different output_path; existing files are never overwritten.`,
        'TUZI_OUTPUT_EXISTS',
      )
    }
  }
}

function makeSlug(prompt) {
  const slug = prompt
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 32)
  return slug || 'image'
}

async function prepareOutput(cwd, requestedPath, prompt) {
  const targetBase = requestedPath === null
    ? path.join(
      cwd,
      OUTPUT_DIRECTORY,
      `${new Date().toISOString().replace(/[-:]/gu, '').replace(/\.\d+Z$/u, 'Z')}-${makeSlug(prompt)}-${randomBytes(3).toString('hex')}`,
    )
    : path.resolve(cwd, requestedPath)

  assertInside(cwd, targetBase, 'output_path')
  if (targetBase === cwd) throw new TuziError('output_path must name a file, not the workspace itself.', 'TUZI_OUTPUT_INVALID')
  const extension = path.extname(targetBase).toLowerCase()
  if (extension && !IMAGE_EXTENSIONS.includes(extension)) {
    throw new TuziError(
      `output_path must end in .png, .jpg, .jpeg, .webp, .gif, or have no extension. Received: ${extension}`,
      'TUZI_ARGS_INVALID',
    )
  }
  await assertParentInsideWorkspace(cwd, path.dirname(targetBase))
  await assertOutputDoesNotExist(possibleFinalPaths(targetBase))
  return targetBase
}

async function readReferences(cwd, referencePaths, signal) {
  const references = []
  for (const input of referencePaths) {
    const candidate = path.resolve(cwd, input)
    assertInside(cwd, candidate, 'Reference image path')
    let real
    try {
      real = await realpath(candidate)
    } catch (error) {
      if (error?.code === 'ENOENT') {
        throw new TuziError(`Reference image not found: ${input}`, 'TUZI_REFERENCE_NOT_FOUND')
      }
      throw error
    }
    assertInside(cwd, real, 'Reference image path')
    const info = await stat(real)
    if (!info.isFile()) throw new TuziError(`Reference image is not a file: ${input}`, 'TUZI_ARGS_INVALID')
    if (info.size > MAX_REFERENCE_IMAGE_BYTES) {
      throw new TuziError(`Reference image exceeds the 20 MiB limit: ${input}`, 'TUZI_REFERENCE_TOO_LARGE')
    }
    const bytes = await readFile(real, { signal })
    const mime = sniffImageMediaType(bytes)
    if (!mime) {
      throw new TuziError(
        `Reference image must be PNG, JPEG, WebP, or GIF: ${input}`,
        'TUZI_REFERENCE_UNSUPPORTED',
      )
    }
    references.push({ bytes, mime, filename: path.basename(real) })
  }
  return references
}

async function resolveWorkspace(ctx, exec) {
  const workingDirectory = ctx.get?.('workingDirectory')
  const session = exec.agent?.session
  if (workingDirectory && session) {
    const host = workingDirectory.host?.(session)
    if (host) {
      throw new TuziError(
        'tuzi_generate_image writes to the local workspace only and does not support a remote execution host.',
        'TUZI_REMOTE_UNSUPPORTED',
      )
    }
    return realpath(workingDirectory.get(session))
  }
  return realpath(process.cwd())
}

function parseToolArgs(rawArgs) {
  if (!rawArgs || typeof rawArgs !== 'object' || Array.isArray(rawArgs)) {
    throw new TuziError('Arguments must be an object.', 'TUZI_ARGS_INVALID')
  }
  const args = rawArgs
  if (typeof args.prompt !== 'string' || args.prompt.trim() === '') {
    throw new TuziError('prompt must be a non-empty string.', 'TUZI_ARGS_INVALID')
  }
  for (const key of ['output_path', 'model', 'aspect_ratio', 'size', 'quality', 'image_size']) {
    if (args[key] !== undefined && typeof args[key] !== 'string') {
      throw new TuziError(`${key} must be a string.`, 'TUZI_ARGS_INVALID')
    }
  }
  const prompt = args.prompt.trim()
  const outputPath = args.output_path?.trim() || null
  const model = args.model?.trim() || null
  const aspectRatio = args.aspect_ratio?.trim() || null
  const size = args.size?.trim() || null
  const quality = args.quality?.trim() || null
  if (quality !== null && !['normal', '2k', 'auto'].includes(quality)) {
    throw new TuziError('quality must be "normal", "2k", or "auto".', 'TUZI_ARGS_INVALID')
  }
  const imageSize = args.image_size?.trim().toUpperCase() || null
  if (imageSize !== null && !['1K', '2K', '4K'].includes(imageSize)) {
    throw new TuziError('image_size must be 1K, 2K, or 4K.', 'TUZI_ARGS_INVALID')
  }
  const references = args.reference_images ?? []
  if (!Array.isArray(references) || references.some((item) => typeof item !== 'string' || item.trim() === '')) {
    throw new TuziError('reference_images must be an array of non-empty paths.', 'TUZI_ARGS_INVALID')
  }
  return {
    prompt,
    outputPath,
    model,
    aspectRatio,
    size,
    quality,
    imageSize,
    referencePaths: references.map((item) => item.trim()),
  }
}

function outputText(value) {
  const lines = [
    `Generated one image with ${value.provider}/${value.model}.`,
    `Saved to: ${value.path}`,
    `Format: ${value.mediaType}; ${value.bytes} bytes.`,
  ]
  if (value.taskId) lines.push(`Async task ID: ${value.taskId}`)
  if (value.image) lines.push('An inline preview is attached.')
  if (value.warning) lines.push(value.warning)
  return lines.join('\n')
}

function imagePreviewBlock(image) {
  if (!image) return null
  return {
    type: 'image',
    attachment: {
      attachmentId: image.attachmentId,
      mediaType: image.mediaType,
      bytes: image.bytes,
      width: image.width,
      height: image.height,
      ...(image.name ? { name: image.name } : {}),
    },
  }
}

function previewFromAttachment(reference) {
  return {
    attachmentId: reference.attachmentId,
    mediaType: reference.mediaType,
    bytes: reference.bytes,
    width: reference.width,
    height: reference.height,
    ...(reference.name ? { name: reference.name } : {}),
  }
}

export function createTuziTool(ctx, config) {
  return {
    name: TOOL_NAME,
    description: 'Generate one image with Tuzi API (api.tu-zi.com). Supports text-to-image, local reference images, multiple Tuzi model families, and sync or async models. Saves the image inside the session workspace and returns its path.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        prompt: {
          type: 'string',
          description: 'What to draw or how to transform the reference image. Be specific about subject, composition, style, and any text that must appear.',
        },
        output_path: {
          type: 'string',
          description: 'Optional workspace-relative path, e.g. "assets/cover.png". Must stay inside the session workspace and must not already exist. If the extension is omitted or differs from the returned format, the matching image extension is used. Default: a unique file under tuzi-images/.',
        },
        model: {
          type: 'string',
          description: 'Optional Tuzi model ID, e.g. "gemini-3-pro-image-preview" (default), "gemini-3.1-flash-image-preview", "gpt-image-2", or a Seedream model ID. The configured default is used when omitted.',
        },
        aspect_ratio: {
          type: 'string',
          description: 'Optional aspect ratio such as "16:9", "1:1", or "9:16". Use "auto" or omit it and set size to "auto" to let the model choose, especially with reference images. Gemini models receive explicit ratios as WxH metadata; Seedream models need an explicit size instead.',
        },
        size: {
          type: 'string',
          description: 'Optional explicit size. Pixel sizes like "2048x1152" work across families; size presets such as "2K" depend on the model family. "auto" omits the size from the Tuzi request so the model can choose from the prompt and reference images.',
        },
        quality: {
          type: 'string',
          enum: ['normal', '2k', 'auto'],
          description: 'Optional Tuzi quality preset: normal maps to 1k, 2k maps to 2k, and auto omits the resolution override so the model can choose. Only supported by certain Gemini models; image_size overrides it. Default: 2k unless configured.',
        },
        image_size: {
          type: 'string',
          enum: ['1K', '2K', '4K'],
          description: 'Optional explicit resolution label. Overrides quality where the selected model supports it.',
        },
        reference_images: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional workspace-relative paths to reference images (PNG, JPEG, WebP, GIF). Gemini-style models use them as base64 inputs; GPT Image uses multipart edits; Seedream support varies by model.',
        },
      },
      required: ['prompt'],
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          path: { type: 'string', description: 'Absolute path of the saved image inside the session workspace.' },
          provider: { type: 'string' },
          model: { type: 'string' },
          mediaType: { type: 'string', enum: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] },
          bytes: { type: 'integer' },
          taskId: { type: 'string' },
          warning: { type: 'string' },
          image: {
            type: 'object',
            additionalProperties: false,
            properties: {
              attachmentId: { type: 'string' },
              mediaType: { type: 'string', enum: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] },
              bytes: { type: 'integer' },
              width: { type: 'integer' },
              height: { type: 'integer' },
              name: { type: 'string' },
            },
            required: ['attachmentId', 'mediaType', 'bytes', 'width', 'height'],
          },
        },
        required: ['path', 'provider', 'model', 'mediaType', 'bytes'],
      },
      render: (_args, value) => {
        const blocks = [{ type: 'text', text: outputText(value) }]
        const image = imagePreviewBlock(value.image)
        if (image) blocks.push(image)
        return blocks
      },
      presentationMeta: (_args, value) => ({
        path: value.path,
        provider: value.provider,
        model: value.model,
        mediaType: value.mediaType,
      }),
    },
    timeoutMs: config.timeoutMs,
    host: 'independent',
    isConcurrencySafe: () => true,
    presentCall: (args) => {
      const prompt = typeof args?.prompt === 'string' ? args.prompt.replace(/\s+/gu, ' ').trim() : ''
      return {
        card: 'generic',
        title: prompt.length > 72 ? `Generate image: ${prompt.slice(0, 71)}…` : `Generate image: ${prompt}`,
        kind: 'other',
      }
    },
    async execute(rawArgs, exec) {
      const args = parseToolArgs(rawArgs)
      const cwd = await resolveWorkspace(ctx, exec)

      const sandboxPolicy = ctx.get?.('sandboxPolicy')
      if (sandboxPolicy && typeof sandboxPolicy.resolve === 'function') {
        const policy = sandboxPolicy.resolve(exec.agent?.session ? { session: exec.agent.session } : {})
        if (policy?.mode === 'read-only') {
          throw new TuziError(
            'The current sandbox is read-only, so tuzi_generate_image cannot save a file. Switch to workspace-write or another writable mode and try again.',
            'TUZI_SANDBOX_READ_ONLY',
          )
        }
      }

      const fileValues = await loadEnvFiles(cwd)
      const extend = await loadExtendConfig(cwd)
      const apiKey = await resolveApiKey(ctx, config.apiKeyEnv, fileValues)
      if (!apiKey) {
        throw new TuziError(
          `Tuzi API key is not configured. Set ${config.apiKeyEnv} in the DSH process environment or add it to <workspace>/.tuzi-skills/.env or ~/.tuzi-skills/.env. Create a key at https://api.tu-zi.com/token.`,
          'TUZI_API_KEY_MISSING',
        )
      }

      const model = args.model
        || config.model
        || extend.default_model?.tuzi
        || envValue('TUZI_IMAGE_MODEL', fileValues)
        || DEFAULT_MODEL
      const requestedQuality = args.quality
        || config.quality
        || extend.default_quality
        || '2k'
      const quality = requestedQuality === 'auto' ? null : requestedQuality
      if (quality !== null && quality !== 'normal' && quality !== '2k') {
        throw new TuziError('The configured default_quality must be "normal" or "2k".', 'TUZI_CONFIG_INVALID')
      }
      const imageSize = args.imageSize || config.imageSize || extend.default_image_size || null
      if (imageSize !== null && !['1K', '2K', '4K'].includes(imageSize)) {
        throw new TuziError('The configured default image size must be 1K, 2K, or 4K.', 'TUZI_CONFIG_INVALID')
      }
      const baseUrl = config.baseUrl || envValue('TUZI_BASE_URL', fileValues) || DEFAULT_BASE_URL
      const aspectRatio = args.aspectRatio || extend.default_aspect_ratio || null

      const references = await readReferences(cwd, args.referencePaths, exec.signal)
      const targetBase = await prepareOutput(cwd, args.outputPath, args.prompt)
      const generated = await generateTuziImage({
        prompt: args.prompt,
        apiKey,
        baseUrl,
        model,
        aspectRatio,
        size: args.size,
        quality,
        imageSize,
        referenceImages: references,
        signal: exec.signal,
        pollIntervalMs: config.pollIntervalMs,
        maxPollAttempts: config.maxPollAttempts,
      })

      const finalPath = withMediaExtension(targetBase, generated.mediaType)
      assertInside(cwd, finalPath, 'output_path')
      await assertParentInsideWorkspace(cwd, path.dirname(finalPath))
      await assertOutputDoesNotExist([finalPath])
      await mkdir(path.dirname(finalPath), { recursive: true })
      try {
        await writeFile(finalPath, generated.bytes, { flag: 'wx', signal: exec.signal })
      } catch (error) {
        if (error?.code === 'EEXIST') {
          throw new TuziError(
            `Output path already exists: ${finalPath}. Choose a different output_path; existing files are never overwritten.`,
            'TUZI_OUTPUT_EXISTS',
          )
        }
        throw error
      }

      let image
      let warning
      if (config.attachImage) {
        const attachments = ctx.get?.('attachments')
        if (attachments && typeof attachments.saveImage === 'function') {
          try {
            image = previewFromAttachment(await attachments.saveImage({
              data: generated.bytes,
              mediaType: generated.mediaType,
              name: path.basename(finalPath),
            }))
          } catch (error) {
            warning = `Saved the file, but could not create an inline preview: ${errorMessage(error)}`
          }
        }
      }

      return {
        path: finalPath,
        provider: generated.provider,
        model: generated.model,
        mediaType: generated.mediaType,
        bytes: generated.bytes.byteLength,
        ...(generated.taskId ? { taskId: generated.taskId } : {}),
        ...(image ? { image } : {}),
        ...(warning ? { warning } : {}),
      }
    },
  }
}

function sendJson(res, status, payload) {
  if (res.writableEnded || res.destroyed) return
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(payload))
}

function sendRouteError(res, status, code, message) {
  sendJson(res, status, { ok: false, error: { code, message } })
}

function requestUrl(req) {
  return new URL(String(req.url ?? '/'), 'http://localhost')
}

function isOwnerPeer(peer) {
  return peer?.principal?.kind === 'owner'
}

async function readBoundedJson(req, maxBytes) {
  if (req.method !== 'POST') throw new TuziError('Method not allowed.', 'TUZI_METHOD_NOT_ALLOWED')
  const contentType = String(req.headers['content-type'] ?? '').split(';', 1)[0].trim().toLowerCase()
  if (contentType !== 'application/json') {
    throw new TuziError('Content-Type must be application/json.', 'TUZI_UNSUPPORTED_MEDIA_TYPE')
  }
  const declaredLength = Number(req.headers['content-length'] ?? 0)
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new TuziError('Request body is too large.', 'TUZI_REQUEST_TOO_LARGE')
  }
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > maxBytes) throw new TuziError('Request body is too large.', 'TUZI_REQUEST_TOO_LARGE')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new TuziError('Request body must be valid JSON.', 'TUZI_INVALID_JSON')
  }
}

function studioAgent(ctx, sessionId) {
  if (typeof sessionId !== 'string' || sessionId === '') return undefined
  const agents = ctx.get?.('agents')
  if (!agents || typeof agents.get !== 'function') return undefined
  return agents.get(sessionId)
}

async function studioWorkspace(ctx, agent) {
  const workingDirectory = ctx.get?.('workingDirectory')
  if (!workingDirectory || typeof workingDirectory.get !== 'function') {
    throw new TuziError('The session working directory is unavailable.', 'TUZI_WORKSPACE_UNAVAILABLE')
  }
  return realpath(workingDirectory.get(agent.session))
}

function studioErrorStatus(error) {
  if (!(error instanceof TuziError)) return 500
  if (error.code === 'TUZI_TIMEOUT') return 504
  if ([
    'TUZI_API_ERROR',
    'TUZI_GENERATION_FAILED',
    'TUZI_DOWNLOAD_FAILED',
    'TUZI_UNSUPPORTED_IMAGE',
    'TUZI_INVALID_RESPONSE',
    'TUZI_IMAGE_TOO_LARGE',
  ].includes(error.code)) return 502
  return 400
}

export function isLikelyImageModel(id) {
  const value = String(id).toLowerCase()
  return [
    /(^|[-_/])image([-_/]|$)/u,
    /image[-_]?edit/u,
    /seedream/u,
    /seededit/u,
    /flux/u,
    /dall-e/u,
    /imagen/u,
    /nano-banana/u,
    /midjourney/u,
    /mj-imagine/u,
    /ideogram/u,
    /stable-diffusion/u,
    /sdxl/u,
    /recraft/u,
    /qwen-image/u,
    /wan.*image/u,
  ].some((pattern) => pattern.test(value))
}

function remoteBusinessError(payload) {
  if (!payload || typeof payload !== 'object') return null
  if (!payload.error) return null
  const error = payload.error
  if (typeof error === 'string') return error
  if (typeof error === 'object') return error.message || error.code || JSON.stringify(error)
  return String(error)
}

export async function fetchTuziModels({ baseUrl, apiKey, signal, fetchImpl = globalThis.fetch }) {
  if (!apiKey) {
    throw new TuziError('Tuzi API key is not configured.', 'TUZI_API_KEY_MISSING')
  }
  const endpoint = `${normalizeBaseUrl(baseUrl)}/models`
  const response = await fetchImpl(endpoint, {
    method: 'GET',
    headers: { Authorization: `Bearer ${apiKey}` },
    signal,
  })
  const text = await response.text()
  if (!response.ok) {
    throw new TuziError(
      `Tuzi model list failed (HTTP ${response.status}): ${text.replace(/\s+/gu, ' ').trim().slice(0, 2000) || 'empty response'}`,
      'TUZI_API_ERROR',
      { status: response.status },
    )
  }
  let payload
  try {
    payload = JSON.parse(text)
  } catch {
    throw new TuziError('Tuzi model list returned invalid JSON.', 'TUZI_INVALID_RESPONSE')
  }
  const businessError = remoteBusinessError(payload)
  if (businessError) {
    throw new TuziError(`Tuzi model list failed: ${businessError}`, 'TUZI_API_ERROR')
  }
  const entries = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : []
  const seen = new Set()
  const models = []
  for (const entry of entries) {
    const id = typeof entry === 'string' ? entry : entry?.id
    if (typeof id !== 'string' || id.trim() === '') continue
    const trimmed = id.trim()
    if (seen.has(trimmed)) continue
    seen.add(trimmed)
    const ownedBy = typeof entry === 'object' && entry !== null
      ? (entry.owned_by ?? entry.ownedBy ?? entry.provider ?? null)
      : null
    models.push({
      id: trimmed,
      ownedBy: typeof ownedBy === 'string' && ownedBy.trim() !== '' ? ownedBy.trim() : null,
      imageLikely: isLikelyImageModel(trimmed),
    })
  }
  models.sort((left, right) => Number(right.imageLikely) - Number(left.imageLikely) || left.id.localeCompare(right.id))
  return models
}

function safeReferenceName(value, fallback) {
  if (typeof value !== 'string') return fallback
  const leaf = value.split(/[\\/]/u).pop() ?? ''
  const clean = leaf.replace(/[\u0000-\u001f\u007f]/gu, '').trim().slice(0, 100)
  return clean || fallback
}

function decodeUploadedImage(dataBase64) {
  if (typeof dataBase64 !== 'string') {
    throw new TuziError('Reference image data is required.', 'TUZI_REFERENCE_INVALID')
  }
  const normalized = dataBase64
    .replace(/^data:image\/[a-z0-9.+-]+;base64,/iu, '')
    .replace(/\s+/gu, '')
  if (!normalized || normalized.length % 4 === 1 || !/^[A-Za-z0-9+/]+={0,2}$/u.test(normalized)) {
    throw new TuziError('Reference image data is not valid base64.', 'TUZI_REFERENCE_INVALID')
  }
  const bytes = Buffer.from(normalized, 'base64')
  if (bytes.byteLength === 0) {
    throw new TuziError('Reference image is empty.', 'TUZI_REFERENCE_INVALID')
  }
  if (bytes.byteLength > MAX_REFERENCE_IMAGE_BYTES) {
    throw new TuziError('Reference image exceeds the 20 MiB limit.', 'TUZI_REFERENCE_TOO_LARGE')
  }
  const mediaType = sniffImageMediaType(bytes)
  if (!mediaType) {
    throw new TuziError(
      'Reference image must be PNG, JPEG, WebP, or GIF.',
      'TUZI_REFERENCE_UNSUPPORTED',
    )
  }
  return { bytes, mediaType }
}

export async function listWorkspaceImages(cwd, { query = '', limit = 40 } = {}) {
  const root = await realpath(cwd)
  const images = []
  let visited = 0
  let scanned = 0
  const maxVisited = 5000
  const maxDepth = 8
  const skippedDirectories = new Set(['.git', '.tuzi-skills', 'node_modules'])

  async function walk(directory, depth) {
    if (depth > maxDepth || visited >= maxVisited || images.length >= 600) return
    let entries
    try {
      entries = await readdir(directory, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (visited >= maxVisited || images.length >= 600 || scanned >= 12000) break
      scanned += 1
      if (entry.isSymbolicLink()) continue
      const fullPath = path.join(directory, entry.name)
      if (entry.isDirectory()) {
        const relativeDirectory = path.relative(root, fullPath).split(path.sep).join('/')
        if (skippedDirectories.has(entry.name)
          || entry.name.startsWith('.')
          || relativeDirectory === `${OUTPUT_DIRECTORY}/references`) continue
        await walk(fullPath, depth + 1)
        continue
      }
      if (!entry.isFile() || !IMAGE_EXTENSIONS.includes(path.extname(entry.name).toLowerCase())) continue
      visited += 1
      let info
      try {
        info = await stat(fullPath)
      } catch {
        continue
      }
      images.push({
        path: path.relative(root, fullPath).split(path.sep).join('/'),
        name: entry.name,
        size: info.size,
        mtimeMs: info.mtimeMs,
      })
    }
  }

  await walk(root, 0)
  const normalizedQuery = String(query).trim().toLowerCase()
  const tokens = normalizedQuery.split(/\s+/u).filter(Boolean)
  const matches = tokens.length === 0
    ? images
    : images.filter((image) => {
      const haystack = image.path.toLowerCase()
      return tokens.every((token) => haystack.includes(token))
    })
  matches.sort((left, right) => {
    if (normalizedQuery) {
      const score = (image) => {
        const name = image.name.toLowerCase()
        const filePath = image.path.toLowerCase()
        if (name.startsWith(normalizedQuery)) return 0
        if (name.includes(normalizedQuery)) return 1
        if (filePath.startsWith(normalizedQuery)) return 2
        return 3
      }
      const difference = score(left) - score(right)
      if (difference !== 0) return difference
    }
    return right.mtimeMs - left.mtimeMs || left.path.localeCompare(right.path)
  })
  return matches.slice(0, limit).map(({ mtimeMs: _mtimeMs, ...image }) => image)
}

function registerStudioRoutes(ctx, config, tool) {
  if (typeof ctx.inject !== 'function') return
  const modelCache = new Map()
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      auth: 'required',
      path: STUDIO_STATUS_PATH,
      handler: async (req, res, peer) => {
        if (!isOwnerPeer(peer)) {
          sendRouteError(res, 403, 'forbidden', 'Owner access is required.')
          return
        }
        if (req.method !== 'GET') {
          res.setHeader('allow', 'GET')
          sendRouteError(res, 405, 'method-not-allowed', 'Use GET.')
          return
        }
        try {
          const sessionId = requestUrl(req).searchParams.get('sessionId')
          const agent = studioAgent(ctx, sessionId)
          if (!agent) {
            sendRouteError(res, 404, 'session-not-found', 'The session is not active.')
            return
          }
          const cwd = await studioWorkspace(ctx, agent)
          const fileValues = await loadEnvFiles(cwd)
          const extend = await loadExtendConfig(cwd)
          const apiKey = await resolveApiKey(ctx, config.apiKeyEnv, fileValues)
          const model = config.model
            || extend.default_model?.tuzi
            || envValue('TUZI_IMAGE_MODEL', fileValues)
            || DEFAULT_MODEL
          const quality = config.quality
            || (['normal', '2k'].includes(extend.default_quality) ? extend.default_quality : '2k')
          const imageSize = config.imageSize
            || (['1K', '2K', '4K'].includes(extend.default_image_size) ? extend.default_image_size : null)
          sendJson(res, 200, {
            ok: true,
            status: {
              defaultModel: model,
              defaultQuality: quality,
              defaultImageSize: imageSize,
              defaultAspectRatio: extend.default_aspect_ratio || null,
              keyConfigured: Boolean(apiKey),
              workspaceName: path.basename(cwd) || cwd,
            },
          })
        } catch (error) {
          sendRouteError(res, 500, error?.code || 'studio-status-failed', errorMessage(error))
        }
      },
    }), `tuzi-image: GET ${STUDIO_STATUS_PATH}`)

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      auth: 'required',
      path: STUDIO_GENERATE_PATH,
      handler: async (req, res, peer) => {
        if (!isOwnerPeer(peer)) {
          sendRouteError(res, 403, 'forbidden', 'Owner access is required.')
          return
        }
        if (req.method !== 'POST') {
          res.setHeader('allow', 'POST')
          sendRouteError(res, 405, 'method-not-allowed', 'Use POST.')
          return
        }
        let controller
        let timer
        const onClose = () => {
          if (!res.writableEnded) controller?.abort(new TuziError('The client cancelled the request.', 'TUZI_CANCELLED'))
        }
        try {
          const payload = await readBoundedJson(req, MAX_STUDIO_REQUEST_BYTES)
          const agent = studioAgent(ctx, payload?.sessionId)
          if (!agent) {
            sendRouteError(res, 404, 'session-not-found', 'The session is not active.')
            return
          }
          if (!payload?.args || typeof payload.args !== 'object' || Array.isArray(payload.args)) {
            sendRouteError(res, 400, 'invalid-request', 'args must be an object.')
            return
          }

          controller = new AbortController()
          timer = setTimeout(() => {
            controller.abort(new TuziError('Image generation timed out.', 'TUZI_TIMEOUT'))
          }, config.timeoutMs)
          res.on('close', onClose)

          const result = await tool.execute(payload.args, { agent, signal: controller.signal })
          const previewUrl = `${STUDIO_FILE_PATH}?sessionId=${encodeURIComponent(payload.sessionId)}&path=${encodeURIComponent(result.path)}`
          sendJson(res, 200, { ok: true, result, previewUrl })
        } catch (error) {
          if (!res.writableEnded && !res.destroyed) {
            sendRouteError(res, studioErrorStatus(error), error?.code || 'studio-generate-failed', errorMessage(error))
          }
        } finally {
          if (timer) clearTimeout(timer)
          res.off('close', onClose)
        }
      },
    }), `tuzi-image: POST ${STUDIO_GENERATE_PATH}`)

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      auth: 'required',
      path: STUDIO_FILE_PATH,
      handler: async (req, res, peer) => {
        if (!isOwnerPeer(peer)) {
          sendRouteError(res, 403, 'forbidden', 'Owner access is required.')
          return
        }
        if (req.method !== 'GET') {
          res.setHeader('allow', 'GET')
          sendRouteError(res, 405, 'method-not-allowed', 'Use GET.')
          return
        }
        try {
          const url = requestUrl(req)
          const agent = studioAgent(ctx, url.searchParams.get('sessionId'))
          if (!agent) {
            sendRouteError(res, 404, 'session-not-found', 'The session is not active.')
            return
          }
          const requestedPath = url.searchParams.get('path')
          if (!requestedPath) {
            sendRouteError(res, 400, 'invalid-path', 'path is required.')
            return
          }
          const cwd = await studioWorkspace(ctx, agent)
          const candidate = path.isAbsolute(requestedPath)
            ? requestedPath
            : path.resolve(cwd, requestedPath)
          let real
          try {
            real = await realpath(candidate)
          } catch {
            sendRouteError(res, 404, 'image-not-found', 'The image does not exist.')
            return
          }
          if (!isInside(cwd, real)) {
            sendRouteError(res, 403, 'path-outside-workspace', 'The image is outside the session workspace.')
            return
          }
          const info = await stat(real)
          if (!info.isFile()) {
            sendRouteError(res, 404, 'image-not-found', 'The image does not exist.')
            return
          }
          if (info.size > MAX_STUDIO_PREVIEW_BYTES) {
            sendRouteError(res, 413, 'image-too-large', 'The image is too large to preview.')
            return
          }
          const bytes = await readFile(real)
          const mediaType = sniffImageMediaType(bytes)
          if (!mediaType) {
            sendRouteError(res, 415, 'unsupported-image', 'The file is not a supported image.')
            return
          }
          res.statusCode = 200
          res.setHeader('content-type', mediaType)
          res.setHeader('content-length', String(bytes.byteLength))
          res.setHeader('cache-control', 'private, max-age=600')
          res.setHeader('x-content-type-options', 'nosniff')
          res.end(bytes)
        } catch (error) {
          sendRouteError(res, studioErrorStatus(error), error?.code || 'studio-file-failed', errorMessage(error))
        }
      },
    }), `tuzi-image: GET ${STUDIO_FILE_PATH}`)

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      auth: 'required',
      path: STUDIO_MODELS_PATH,
      handler: async (req, res, peer) => {
        if (!isOwnerPeer(peer)) {
          sendRouteError(res, 403, 'forbidden', 'Owner access is required.')
          return
        }
        if (req.method !== 'GET') {
          res.setHeader('allow', 'GET')
          sendRouteError(res, 405, 'method-not-allowed', 'Use GET.')
          return
        }
        try {
          const url = requestUrl(req)
          const agent = studioAgent(ctx, url.searchParams.get('sessionId'))
          if (!agent) {
            sendRouteError(res, 404, 'session-not-found', 'The session is not active.')
            return
          }
          const cwd = await studioWorkspace(ctx, agent)
          const fileValues = await loadEnvFiles(cwd)
          const apiKey = await resolveApiKey(ctx, config.apiKeyEnv, fileValues)
          if (!apiKey) {
            throw new TuziError(
              `Tuzi API key is not configured. Set ${config.apiKeyEnv} in the DSH process environment or add it to <workspace>/.tuzi-skills/.env.`,
              'TUZI_API_KEY_MISSING',
            )
          }
          const baseUrl = config.baseUrl || envValue('TUZI_BASE_URL', fileValues) || DEFAULT_BASE_URL
          const cacheKey = createHash('sha256').update(`${baseUrl}\0${apiKey}`).digest('hex')
          const refresh = url.searchParams.get('refresh') === '1'
          const cachedEntry = modelCache.get(cacheKey)
          let models
          let cached = false
          if (!refresh && cachedEntry && cachedEntry.expiresAt > Date.now()) {
            models = cachedEntry.models
            cached = true
          } else {
            const controller = new AbortController()
            const timer = setTimeout(() => controller.abort(), MODEL_FETCH_TIMEOUT_MS)
            const onClose = () => {
              if (!res.writableEnded) controller.abort()
            }
            res.on('close', onClose)
            try {
              models = await fetchTuziModels({
                baseUrl,
                apiKey,
                signal: controller.signal,
              })
              modelCache.set(cacheKey, { models, expiresAt: Date.now() + MODEL_CACHE_TTL_MS })
            } catch (error) {
              if (controller.signal.aborted) {
                throw new TuziError('Tuzi model list timed out or was cancelled.', 'TUZI_TIMEOUT')
              }
              throw error
            } finally {
              clearTimeout(timer)
              res.off('close', onClose)
            }
          }
          sendJson(res, 200, { ok: true, models, cached })
        } catch (error) {
          sendRouteError(res, studioErrorStatus(error), error?.code || 'studio-models-failed', errorMessage(error))
        }
      },
    }), `tuzi-image: GET ${STUDIO_MODELS_PATH}`)

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      auth: 'required',
      path: STUDIO_UPLOAD_PATH,
      handler: async (req, res, peer) => {
        if (!isOwnerPeer(peer)) {
          sendRouteError(res, 403, 'forbidden', 'Owner access is required.')
          return
        }
        if (req.method !== 'POST') {
          res.setHeader('allow', 'POST')
          sendRouteError(res, 405, 'method-not-allowed', 'Use POST.')
          return
        }
        try {
          const payload = await readBoundedJson(req, MAX_STUDIO_UPLOAD_BYTES)
          const agent = studioAgent(ctx, payload?.sessionId)
          if (!agent) {
            sendRouteError(res, 404, 'session-not-found', 'The session is not active.')
            return
          }
          const cwd = await studioWorkspace(ctx, agent)
          const { bytes, mediaType } = decodeUploadedImage(payload?.dataBase64)
          const directory = path.join(cwd, OUTPUT_DIRECTORY, 'references')
          assertInside(cwd, directory, 'Reference directory')
          await assertParentInsideWorkspace(cwd, directory)
          await mkdir(directory, { recursive: true })
          const stamp = new Date().toISOString().replace(/[-:]/gu, '').replace(/\.\d+Z$/u, 'Z')
          const filename = `ref-${stamp}-${randomBytes(4).toString('hex')}${MEDIA_EXTENSIONS[mediaType]}`
          const target = path.join(directory, filename)
          assertInside(cwd, target, 'Reference image path')
          await writeFile(target, bytes, { flag: 'wx' })
          const relativePath = path.relative(cwd, target).split(path.sep).join('/')
          const originalName = safeReferenceName(payload?.name, path.basename(target))
          sendJson(res, 200, {
            ok: true,
            reference: {
              path: relativePath,
              previewUrl: `${STUDIO_FILE_PATH}?sessionId=${encodeURIComponent(payload.sessionId)}&path=${encodeURIComponent(relativePath)}`,
              name: originalName,
              mediaType,
              bytes: bytes.byteLength,
            },
          })
        } catch (error) {
          sendRouteError(res, studioErrorStatus(error), error?.code || 'studio-upload-failed', errorMessage(error))
        }
      },
    }), `tuzi-image: POST ${STUDIO_UPLOAD_PATH}`)

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      auth: 'required',
      path: STUDIO_FILES_PATH,
      handler: async (req, res, peer) => {
        if (!isOwnerPeer(peer)) {
          sendRouteError(res, 403, 'forbidden', 'Owner access is required.')
          return
        }
        if (req.method !== 'GET') {
          res.setHeader('allow', 'GET')
          sendRouteError(res, 405, 'method-not-allowed', 'Use GET.')
          return
        }
        try {
          const url = requestUrl(req)
          const agent = studioAgent(ctx, url.searchParams.get('sessionId'))
          if (!agent) {
            sendRouteError(res, 404, 'session-not-found', 'The session is not active.')
            return
          }
          const cwd = await studioWorkspace(ctx, agent)
          const query = (url.searchParams.get('q') ?? '').slice(0, 120)
          const files = await listWorkspaceImages(cwd, { query, limit: 40 })
          sendJson(res, 200, { ok: true, files })
        } catch (error) {
          sendRouteError(res, studioErrorStatus(error), error?.code || 'studio-files-failed', errorMessage(error))
        }
      },
    }), `tuzi-image: GET ${STUDIO_FILES_PATH}`)
  })
}

export function apply(ctx, rawConfig) {
  const config = normalizePluginConfig(rawConfig)
  const tool = createTuziTool(ctx, config)
  ctx.tools.register(tool)
  registerStudioRoutes(ctx, config, tool)
}
