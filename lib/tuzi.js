import { Buffer } from 'node:buffer'

export const DEFAULT_MODEL = 'gemini-3-pro-image-preview'
export const DEFAULT_BASE_URL = 'https://api.tu-zi.com/v1'
export const MAX_DOWNLOAD_BYTES = 64 * 1024 * 1024
export const GPT_IMAGE_26_QUALITIES = ['low', 'medium', 'high', 'xhigh', 'max']
export const GPT_IMAGE_26_BACKGROUNDS = ['opaque', 'transparent']
export const NANO_BANANA_3 = 'gemini-nano-banana-3'

export const ASYNC_MODEL_IDS = [
  'gemini-3-pro-image-preview-async',
  'gemini-3-pro-image-preview-2k-async',
  'gemini-3-pro-image-preview-4k-async',
  'mj-imagine',
]

const QUALITY_MODELS = [
  'gemini-3.1-flash-image-preview',
  'gemini-3-pro-image-preview',
]

export class TuziError extends Error {
  constructor(message, code = 'TUZI_ERROR', details = {}) {
    super(message)
    this.name = 'TuziError'
    this.code = code
    Object.assign(this, details)
  }
}

function normalizedModel(model) {
  return String(model).trim().toLowerCase()
}

export function normalizeBaseUrl(value) {
  const input = String(value ?? '').trim().replace(/\/+$/u, '')
  if (!input) throw new TuziError('Tuzi base URL is empty.', 'TUZI_CONFIG_INVALID')
  let url
  try {
    url = new URL(input)
  } catch {
    throw new TuziError(`Tuzi base URL is invalid: ${value}`, 'TUZI_CONFIG_INVALID')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new TuziError('Tuzi base URL must use http or https.', 'TUZI_CONFIG_INVALID')
  }
  if (url.search || url.hash) {
    throw new TuziError('Tuzi base URL must not contain a query string or fragment.', 'TUZI_CONFIG_INVALID')
  }
  return input
}

export function getModelFamily(model) {
  const value = normalizedModel(model)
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

export function isAsyncModel(model) {
  const value = normalizedModel(model)
  return ASYNC_MODEL_IDS.some((id) => value.includes(id))
}

export function supportsQuality(model) {
  return QUALITY_MODELS.includes(normalizedModel(model))
}

function isSeedreamFamily(family) {
  return ['seedream5', 'seedream45', 'seedream40', 'seedream30'].includes(family)
}

function isRemovedSeededitModel(model) {
  return /^doubao-seededit-3-0-i2i-\d+$/u.test(normalizedModel(model))
}

function assertSupportedSeedreamModel(model) {
  if (isRemovedSeededitModel(model)) {
    throw new TuziError(
      `${model} is no longer supported by the Tuzi provider. Supported Seedream families are 5.0, 4.5, 4.0, and 3.0.`,
      'TUZI_MODEL_UNSUPPORTED',
    )
  }
}

function parseAspectRatio(ar) {
  if (typeof ar !== 'string') return null
  const match = ar.match(/^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/u)
  if (!match) return null
  const width = Number.parseFloat(match[1])
  const height = Number.parseFloat(match[2])
  if (width <= 0 || height <= 0) return null
  return { width, height }
}

function arToSize(ar) {
  const parsed = parseAspectRatio(ar)
  if (!parsed) return null
  return `${Math.round(parsed.width)}x${Math.round(parsed.height)}`
}

function parsePixelSize(value) {
  const match = String(value).trim().match(/^(\d+)\s*[xX]\s*(\d+)$/u)
  if (!match) return null
  const width = Number.parseInt(match[1], 10)
  const height = Number.parseInt(match[2], 10)
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null
  return { width, height }
}

function normalizePixelSize(value) {
  const parsed = parsePixelSize(value)
  return parsed ? `${parsed.width}x${parsed.height}` : null
}

function normalizeSizePreset(value) {
  const upper = String(value).trim().toUpperCase()
  if (upper === 'ADAPTIVE') return 'adaptive'
  if (['1K', '2K', '3K', '4K'].includes(upper)) return upper
  return null
}

export function normalizeSizeValue(value) {
  return normalizeSizePreset(value) ?? normalizePixelSize(value)
}

function roundToMultiple(value, multiple) {
  return Math.max(multiple, Math.round(value / multiple) * multiple)
}

function buildGptImage2SizeFromAspectRatio(ar, quality) {
  const parsed = parseAspectRatio(ar)
  const ratio = parsed ? parsed.width / parsed.height : 1
  const targetLongEdge = quality === '2k' ? 2048 : 1024

  if (!parsed || Math.abs(ratio - 1) < 0.1) return `${targetLongEdge}x${targetLongEdge}`

  let width
  let height
  if (ratio > 1) {
    width = targetLongEdge
    height = roundToMultiple(width / ratio, 16)
  } else {
    height = targetLongEdge
    width = roundToMultiple(height * ratio, 16)
  }

  while (width * height < 655_360) {
    if (ratio > 1) {
      width += 16
      height = roundToMultiple(width / ratio, 16)
    } else {
      height += 16
      width = roundToMultiple(height * ratio, 16)
    }
  }
  return `${width}x${height}`
}

const GPT_IMAGE_26_RATIO_SIZES = {
  '1:1': '1024x1024',
  '3:2': '1536x1024',
  '2:3': '1024x1536',
  '4:3': '1024x768',
  '3:4': '768x1024',
  '5:4': '1280x1024',
  '4:5': '1024x1280',
  '16:9': '1536x864',
  '9:16': '864x1536',
  '2:1': '2048x1024',
  '1:2': '1024x2048',
  '21:9': '2016x864',
  '9:21': '864x2016',
  '3:1': '1536x512',
  '1:3': '512x1536',
}

function buildGptImage26SizeFromAspectRatio(ar) {
  const parsed = parseAspectRatio(ar)
  if (!parsed) return null
  return GPT_IMAGE_26_RATIO_SIZES[`${parsed.width}:${parsed.height}`]
    || buildGptImage2SizeFromAspectRatio(ar, 'normal')
}

export function getGptImageSize(model, ar, quality) {
  if (normalizedModel(model).includes('dall-e-2')) return '1024x1024'
  if (getModelFamily(model) === 'gpt-image-26') {
    return buildGptImage26SizeFromAspectRatio(ar) || '1024x1024'
  }
  if (normalizedModel(model).includes('gpt-image-2')) {
    return buildGptImage2SizeFromAspectRatio(ar, quality)
  }

  const sizes = normalizedModel(model).includes('dall-e-3')
    ? { square: '1024x1024', landscape: '1792x1024', portrait: '1024x1792' }
    : { square: '1024x1024', landscape: '1536x1024', portrait: '1024x1536' }
  const parsed = parseAspectRatio(ar)
  if (!parsed) return sizes.square
  const ratio = parsed.width / parsed.height
  if (Math.abs(ratio - 1) < 0.1) return sizes.square
  if (ratio > 1.5) return sizes.landscape
  if (ratio < 0.67) return sizes.portrait
  return sizes.square
}

function validateGptImageArgs(model, plan) {
  if (!normalizedModel(model).includes('gpt-image-2')) return

  if (plan.aspectRatio && !plan.size) {
    const parsed = parseAspectRatio(plan.aspectRatio)
    if (!parsed) {
      throw new TuziError(`Invalid aspect ratio for gpt-image-2: ${plan.aspectRatio}`, 'TUZI_ARGS_INVALID')
    }
    const ratio = parsed.width / parsed.height
    if (Math.max(ratio, 1 / ratio) > 3) {
      throw new TuziError('gpt-image-2 aspect ratio cannot exceed 3:1.', 'TUZI_ARGS_INVALID')
    }
  }

  if (!plan.size) return
  const parsed = parsePixelSize(plan.size)
  if (!parsed) {
    throw new TuziError(
      `Invalid gpt-image-2 size "${plan.size}". Expected <width>x<height>.`,
      'TUZI_ARGS_INVALID',
    )
  }

  const { width, height } = parsed
  const ratio = Math.max(width, height) / Math.min(width, height)
  if (Math.max(width, height) > 3840) {
    throw new TuziError('gpt-image-2 size cannot have a side longer than 3840px.', 'TUZI_ARGS_INVALID')
  }
  if (width % 16 !== 0 || height % 16 !== 0) {
    throw new TuziError('gpt-image-2 width and height must both be multiples of 16.', 'TUZI_ARGS_INVALID')
  }
  if (ratio > 3) {
    throw new TuziError('gpt-image-2 size cannot exceed a 3:1 aspect ratio.', 'TUZI_ARGS_INVALID')
  }
  if (width * height < 655_360 || width * height > 8_294_400) {
    throw new TuziError(
      'gpt-image-2 total pixels must be between 655,360 and 8,294,400.',
      'TUZI_ARGS_INVALID',
    )
  }
}

function validatePlanControls(model, plan) {
  const family = getModelFamily(model)
  if (plan.background !== null && plan.background !== undefined) {
    if (!['gpt-image-26', 'nano-banana-3'].includes(family)) {
      throw new TuziError(
        `background is only adapted for gpt-image-2.6 and gemini-nano-banana-3: ${model}`,
        'TUZI_ARGS_INVALID',
      )
    }
    if (!GPT_IMAGE_26_BACKGROUNDS.includes(plan.background)) {
      throw new TuziError('background must be "auto", "opaque", or "transparent".', 'TUZI_ARGS_INVALID')
    }
  }
  if (plan.complexity !== null && plan.complexity !== undefined) {
    if (family !== 'gpt-image-26') {
      throw new TuziError(`complexity is only supported by gpt-image-2.6: ${model}`, 'TUZI_ARGS_INVALID')
    }
    if (!['low', 'medium', 'high'].includes(plan.complexity)) {
      throw new TuziError('complexity must be "low", "medium", or "high".', 'TUZI_ARGS_INVALID')
    }
  }
}

function validateGptImage26Plan(plan) {
  if (plan.imageSize) {
    throw new TuziError(
      'gpt-image-2.6 uses a pixel size; use size or the studio output-size presets instead of image_size.',
      'TUZI_ARGS_INVALID',
    )
  }
  if (plan.quality !== null && plan.quality !== undefined && !GPT_IMAGE_26_QUALITIES.includes(plan.quality)) {
    throw new TuziError(
      `gpt-image-2.6 quality must be one of ${GPT_IMAGE_26_QUALITIES.join(', ')} or auto.`,
      'TUZI_ARGS_INVALID',
    )
  }
}

function validateNanoBanana3Plan(model, plan) {
  if (plan.imageSize && !['1K', '2K', '4K', '8K'].includes(plan.imageSize)) {
    throw new TuziError(`${model} resolution must be 1K, 2K, 4K, or 8K.`, 'TUZI_ARGS_INVALID')
  }
  if ((plan.referenceImages?.length ?? 0) > 14) {
    throw new TuziError(`${model} accepts at most 14 reference images.`, 'TUZI_ARGS_INVALID')
  }
}

function getDefaultSeedreamSize(model, plan) {
  const family = getModelFamily(model)
  if (family === 'seedream5') return '2K'
  if (family === 'seedream45') return '2K'
  if (family === 'seedream40') return plan.quality === 'normal' ? '1K' : '2K'
  if (family === 'seedream30') return plan.quality === '2k' ? '2048x2048' : '1024x1024'
  return '2K'
}

export function resolveSeedreamSize(model, plan) {
  assertSupportedSeedreamModel(model)
  const family = getModelFamily(model)
  if (plan.autoSize) return null
  const requested = plan.size || plan.imageSize || null
  const normalized = requested ? normalizeSizeValue(requested) : null

  if (plan.aspectRatio && !plan.size && !plan.imageSize) {
    throw new TuziError(
      'Tuzi Seedream models do not accept aspect_ratio directly. Use an explicit size such as 2048x1152, or image_size 2K/3K/4K.',
      'TUZI_ARGS_INVALID',
    )
  }
  if (!normalized) return getDefaultSeedreamSize(model, plan)

  if (family === 'seedream30') {
    const pixelSize = normalizePixelSize(normalized)
    if (!pixelSize) {
      throw new TuziError('Tuzi Seedream 3.0 requires an explicit pixel size such as 1024x1024.', 'TUZI_ARGS_INVALID')
    }
    return pixelSize
  }
  if (family === 'seedream5') {
    if (['4K', '1K', 'adaptive'].includes(normalized)) {
      throw new TuziError('Tuzi Seedream 5.0 accepts only 2K, 3K, or an explicit pixel size.', 'TUZI_ARGS_INVALID')
    }
    return normalized
  }
  if (family === 'seedream45') {
    if (['1K', '3K', 'adaptive'].includes(normalized)) {
      throw new TuziError('Tuzi Seedream 4.5 accepts only 2K, 4K, or an explicit pixel size.', 'TUZI_ARGS_INVALID')
    }
    return normalized
  }
  if (family === 'seedream40') {
    if (['3K', 'adaptive'].includes(normalized)) {
      throw new TuziError('Tuzi Seedream 4.0 accepts only 1K, 2K, 4K, or an explicit pixel size.', 'TUZI_ARGS_INVALID')
    }
    return normalized
  }
  return normalized
}

export function validateTuziArgs(model, plan) {
  const family = getModelFamily(model)
  validatePlanControls(model, plan)
  if (family === 'gpt-image-26') {
    validateGptImageArgs(model, plan)
    validateGptImage26Plan(plan)
    return
  }
  if (family === 'nano-banana-3') {
    validateNanoBanana3Plan(model, plan)
    return
  }
  if (family === 'gpt-image') {
    validateGptImageArgs(model, plan)
    return
  }
  if (plan.imageSize === '8K') {
    throw new TuziError('image_size 8K is only adjusted for gemini-nano-banana-3.', 'TUZI_ARGS_INVALID')
  }
  if (!isSeedreamFamily(family) && !isRemovedSeededitModel(model)) return

  assertSupportedSeedreamModel(model)
  const refCount = plan.referenceImages?.length ?? 0
  if (refCount === 0) {
    resolveSeedreamSize(model, plan)
    return
  }
  if (family === 'seedream30') {
    throw new TuziError(`${model} does not support reference images.`, 'TUZI_ARGS_INVALID')
  }
  if (refCount > 14) {
    throw new TuziError(`${model} accepts at most 14 reference images.`, 'TUZI_ARGS_INVALID')
  }
  resolveSeedreamSize(model, plan)
}

export function resolveSyncSize(model, plan) {
  if (plan.autoSize) return null
  const family = getModelFamily(model)
  if (family === 'gpt-image-26') {
    if (plan.size) return plan.size
    if (plan.aspectRatio) return buildGptImage26SizeFromAspectRatio(plan.aspectRatio)
    return null
  }
  if (family === 'nano-banana-3') {
    return plan.size || plan.aspectRatio || null
  }
  if (family === 'gpt-image') {
    return plan.size || getGptImageSize(model, plan.aspectRatio, plan.quality)
  }
  if (isSeedreamFamily(family) || isRemovedSeededitModel(model)) {
    return resolveSeedreamSize(model, plan)
  }
  return plan.size || arToSize(plan.aspectRatio)
}

export function mapQuality(plan) {
  if (plan.imageSize) return plan.imageSize.toLowerCase()
  if (plan.quality === '2k') return '2k'
  if (plan.quality === 'normal') return '1k'
  return null
}

export function sniffImageMediaType(bytes) {
  if (!(bytes instanceof Uint8Array)) return undefined
  if (bytes.length >= 8
    && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) {
    return 'image/png'
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg'
  }
  if (bytes.length >= 6
    && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38
    && (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61) {
    return 'image/gif'
  }
  if (bytes.length >= 12
    && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
    && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return 'image/webp'
  }
  return undefined
}

function decodeBase64Bytes(value) {
  const normalized = String(value).replace(/\s+/gu, '')
  if (!normalized || !/^[A-Za-z0-9+/=]+$/u.test(normalized)) return null
  const remainder = normalized.length % 4
  if (remainder === 1) return null
  const padded = remainder === 0 ? normalized : normalized + '='.repeat(4 - remainder)
  try {
    const bytes = Uint8Array.from(Buffer.from(padded, 'base64'))
    return bytes.length > 0 ? bytes : null
  } catch {
    return null
  }
}

function decodeDataUrlImage(value) {
  const match = String(value).match(/^data:image\/[^;]+;base64,([A-Za-z0-9+/=\s]+)$/iu)
  return match ? decodeBase64Bytes(match[1]) : null
}

function isHttpUrl(value) {
  return /^https?:\/\//iu.test(value)
}

export function extractSyncImage(result) {
  const image = result?.data?.[0]
  if (!image || typeof image !== 'object') {
    throw new TuziError('Tuzi API response contains no image data.', 'TUZI_INVALID_RESPONSE')
  }
  if (typeof image.revised_prompt === 'string' && image.revised_prompt.includes('PROHIBITED_CONTENT')) {
    throw new TuziError('Tuzi rejected the prompt for prohibited content.', 'TUZI_PROHIBITED_CONTENT')
  }
  if (typeof image.revised_prompt === 'string' && image.revised_prompt.includes('NO_IMAGE')) {
    throw new TuziError(
      'The model did not produce an image. Try a more explicit prompt or a different model.',
      'TUZI_NO_IMAGE',
    )
  }
  if (typeof image.b64_json === 'string' && image.b64_json.length > 0) {
    const bytes = decodeBase64Bytes(image.b64_json)
    if (!bytes) throw new TuziError('Tuzi returned invalid base64 image data.', 'TUZI_INVALID_RESPONSE')
    return { kind: 'bytes', bytes }
  }
  if (typeof image.url === 'string' && image.url.length > 0) {
    const dataUrlBytes = decodeDataUrlImage(image.url)
    if (dataUrlBytes) return { kind: 'bytes', bytes: dataUrlBytes }
    const rawBase64 = decodeBase64Bytes(image.url)
    if (rawBase64 && sniffImageMediaType(rawBase64)) return { kind: 'bytes', bytes: rawBase64 }
    if (isHttpUrl(image.url)) return { kind: 'url', url: image.url }
  }
  throw new TuziError(
    'Tuzi returned an image field that is neither a supported base64 image nor an http(s) URL.',
    'TUZI_INVALID_RESPONSE',
  )
}

function describeRemoteError(error) {
  if (!error) return 'unknown error'
  if (typeof error === 'string') return error
  if (typeof error === 'object') {
    const message = typeof error.message === 'string' ? error.message : ''
    const code = typeof error.code === 'string' ? error.code : ''
    if (message && code && !message.includes(code)) return `${code}: ${message}`
    if (message) return message
    return String(error)
  }
  return String(error)
}

async function readResponseBody(response, limit = 2000) {
  const text = await response.text()
  return text.replace(/\s+/gu, ' ').trim().slice(0, limit)
}

async function requestJson(fetchImpl, url, init, label) {
  const response = await fetchImpl(url, init)
  const text = await response.text()
  if (!response.ok) {
    throw new TuziError(
      `${label} failed (HTTP ${response.status}): ${text.replace(/\s+/gu, ' ').trim().slice(0, 2000) || 'empty response'}`,
      'TUZI_API_ERROR',
      { status: response.status },
    )
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new TuziError(`${label} returned invalid JSON.`, 'TUZI_INVALID_RESPONSE', { status: response.status })
  }
}

async function downloadImage(fetchImpl, url, signal) {
  if (!isHttpUrl(url)) {
    throw new TuziError('Tuzi returned an unsupported image URL.', 'TUZI_INVALID_RESPONSE')
  }
  const response = await fetchImpl(url, { signal })
  if (!response.ok) {
    throw new TuziError(`Tuzi image download failed (HTTP ${response.status}).`, 'TUZI_DOWNLOAD_FAILED')
  }
  const declared = Number(response.headers?.get?.('content-length') ?? 0)
  if (Number.isFinite(declared) && declared > MAX_DOWNLOAD_BYTES) {
    throw new TuziError('Tuzi returned an image larger than the 64 MiB download limit.', 'TUZI_IMAGE_TOO_LARGE')
  }
  const composed = new Uint8Array(await response.arrayBuffer())
  if (composed.byteLength > MAX_DOWNLOAD_BYTES) {
    throw new TuziError('Tuzi returned an image larger than the 64 MiB download limit.', 'TUZI_IMAGE_TOO_LARGE')
  }
  return composed
}

function dataUrl(reference) {
  return `data:${reference.mime};base64,${Buffer.from(reference.bytes).toString('base64')}`
}

function buildSyncBody(model, prompt, plan, references) {
  const body = { model, prompt }
  const family = getModelFamily(model)
  if (family !== 'gpt-image' && family !== 'gpt-image-26') body.response_format = 'url'
  const size = resolveSyncSize(model, plan)
  if (size) body.size = size
  if (family === 'gpt-image-26') {
    if (plan.quality) body.quality = plan.quality
    if (plan.background) body.background = plan.background
    if (plan.complexity) body.complexity = plan.complexity
  } else if (supportsQuality(model)) {
    const quality = mapQuality(plan)
    if (quality) body.quality = quality
  }
  if (family === 'nano-banana-3') {
    if (plan.imageSize) body.resolution = plan.imageSize
    if (plan.background) body.background = plan.background
  }
  if (references.length > 0) body.image = references.map(dataUrl)
  return body
}

async function generateSync(request) {
  const { prompt, model, plan, references, baseUrl, apiKey, fetchImpl, signal } = request
  const body = buildSyncBody(model, prompt, plan, references)
  const result = await requestJson(
    fetchImpl,
    `${baseUrl}/images/generations`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal,
    },
    'Tuzi image generation',
  )
  const image = extractSyncImage(result)
  return image.kind === 'bytes'
    ? image.bytes
    : downloadImage(fetchImpl, image.url, signal)
}

async function generateGptImageEdits(request) {
  const { prompt, model, plan, references, baseUrl, apiKey, fetchImpl, signal } = request
  const family = getModelFamily(model)
  const form = new FormData()
  form.append('model', model)
  form.append('prompt', prompt)
  if (!plan.autoSize) {
    const size = family === 'gpt-image-26'
      ? resolveSyncSize(model, plan)
      : plan.size || getGptImageSize(model, plan.aspectRatio, plan.quality)
    if (size) form.append('size', size)
  }
  if (family === 'gpt-image-26') {
    if (plan.quality) form.append('quality', plan.quality)
    if (plan.background) form.append('background', plan.background)
    if (plan.complexity) form.append('complexity', plan.complexity)
  } else {
    const quality = plan.imageSize
      ? plan.imageSize.toLowerCase()
      : plan.quality === '2k' ? '2k' : null
    if (quality) form.append('quality', quality)
  }
  for (const reference of references) {
    const blob = new Blob([reference.bytes], { type: reference.mime })
    form.append('image', blob, reference.filename)
  }

  const result = await requestJson(
    fetchImpl,
    `${baseUrl}/images/edits`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal,
    },
    'Tuzi image edit',
  )
  const image = extractSyncImage(result)
  return image.kind === 'bytes'
    ? image.bytes
    : downloadImage(fetchImpl, image.url, signal)
}

async function waitForPoll(sleep, intervalMs, signal) {
  signal?.throwIfAborted?.()
  await sleep(intervalMs, signal)
  signal?.throwIfAborted?.()
}

async function generateAsync(request) {
  const {
    prompt, model, plan, references, baseUrl, apiKey, fetchImpl, signal,
    pollIntervalMs, maxPollAttempts, sleep,
  } = request
  const normalizedBase = baseUrl.replace(/\/v1\/?$/iu, '')
  const form = new FormData()
  form.append('model', model)
  form.append('prompt', prompt)
  if (!plan.autoSize) {
    form.append('size', plan.size || arToSize(plan.aspectRatio) || '1:1')
  }
  for (const reference of references) {
    const blob = new Blob([reference.bytes], { type: reference.mime })
    form.append('input_reference', blob, reference.filename)
  }

  const submit = await requestJson(
    fetchImpl,
    `${normalizedBase}/v1/videos`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal,
    },
    'Tuzi async image submission',
  )
  if (submit?.status === 'failed') {
    throw new TuziError(
      `Tuzi async image task failed: ${describeRemoteError(submit.error)}`,
      'TUZI_GENERATION_FAILED',
    )
  }
  const taskId = submit?.id
  if (!taskId) {
    throw new TuziError('Tuzi async image submission returned no task ID.', 'TUZI_INVALID_RESPONSE')
  }

  for (let attempt = 0; attempt < maxPollAttempts; attempt += 1) {
    await waitForPoll(sleep, pollIntervalMs, signal)
    const status = await requestJson(
      fetchImpl,
      `${normalizedBase}/v1/videos/${encodeURIComponent(taskId)}`,
      { headers: { Authorization: `Bearer ${apiKey}` }, signal },
      'Tuzi async image polling',
    )
    if (status?.status === 'completed') {
      const url = status.video_url || status.url
      if (!url) throw new TuziError('Tuzi async task completed without an image URL.', 'TUZI_INVALID_RESPONSE')
      return { bytes: await downloadImage(fetchImpl, url, signal), taskId }
    }
    if (status?.status === 'failed') {
      throw new TuziError(
        `Tuzi async image task failed: ${describeRemoteError(status.error)}`,
        'TUZI_GENERATION_FAILED',
        { taskId },
      )
    }
  }

  throw new TuziError(
    `Tuzi async image task ${taskId} timed out after ${maxPollAttempts} polls.`,
    'TUZI_TIMEOUT',
    { taskId },
  )
}

function abortableSleep(ms, signal) {
  if (!signal) return new Promise((resolve) => setTimeout(resolve, ms))
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
      return
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
    }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

export async function generateTuziImage(options, dependencies = {}) {
  const prompt = typeof options.prompt === 'string' ? options.prompt.trim() : ''
  if (!prompt) throw new TuziError('prompt must be a non-empty string.', 'TUZI_ARGS_INVALID')
  if (!options.apiKey) {
    throw new TuziError('Tuzi API key is not configured.', 'TUZI_API_KEY_MISSING')
  }

  const model = String(options.model || DEFAULT_MODEL).trim()
  const family = getModelFamily(model)
  const baseUrl = normalizeBaseUrl(options.baseUrl || DEFAULT_BASE_URL)
  const requestedSize = options.size?.trim() || null
  const autoSize = typeof requestedSize === 'string' && requestedSize.toLowerCase() === 'auto'
  const requestedAspect = options.aspectRatio?.trim() || null
  const aspectRatio = requestedAspect?.toLowerCase() === 'auto' ? null : requestedAspect
  const fallbackQuality = family === 'gpt-image-26' || family === 'nano-banana-3' ? 'auto' : '2k'
  const requestedQuality = options.quality === undefined ? fallbackQuality : options.quality
  const quality = requestedQuality && String(requestedQuality).toLowerCase() !== 'auto'
    ? String(requestedQuality).toLowerCase()
    : null
  const requestedBackground = typeof options.background === 'string'
    ? options.background.trim().toLowerCase()
    : ''
  const background = requestedBackground === '' || requestedBackground === 'auto' ? null : requestedBackground
  const requestedComplexity = typeof options.complexity === 'string'
    ? options.complexity.trim().toLowerCase()
    : ''
  const complexity = requestedComplexity === '' || requestedComplexity === 'auto' ? null : requestedComplexity
  const plan = {
    aspectRatio,
    autoSize,
    size: autoSize ? null : requestedSize,
    quality,
    imageSize: options.imageSize ? String(options.imageSize).toUpperCase() : null,
    background,
    complexity,
    referenceImages: options.referenceImages ?? [],
  }
  validateTuziArgs(model, plan)

  const fetchImpl = dependencies.fetchImpl ?? globalThis.fetch
  if (typeof fetchImpl !== 'function') {
    throw new TuziError('No fetch implementation is available.', 'TUZI_RUNTIME_UNSUPPORTED')
  }
  const request = {
    prompt,
    model,
    plan,
    references: plan.referenceImages,
    baseUrl,
    apiKey: options.apiKey,
    fetchImpl,
    signal: options.signal,
    sleep: dependencies.sleep ?? abortableSleep,
    pollIntervalMs: options.pollIntervalMs ?? 5000,
    maxPollAttempts: options.maxPollAttempts ?? 360,
  }

  let bytes
  let taskId
  if ((family === 'gpt-image' || family === 'gpt-image-26') && request.references.length > 0) {
    bytes = await generateGptImageEdits(request)
  } else if (isAsyncModel(model)) {
    const result = await generateAsync(request)
    bytes = result.bytes
    taskId = result.taskId
  } else {
    bytes = await generateSync(request)
  }

  const mediaType = sniffImageMediaType(bytes)
  if (!mediaType) {
    throw new TuziError(
      'Tuzi returned bytes that are not a supported PNG, JPEG, WebP, or GIF image.',
      'TUZI_UNSUPPORTED_IMAGE',
    )
  }
  return {
    bytes,
    mediaType,
    model,
    provider: 'tuzi',
    ...(taskId ? { taskId } : {}),
  }
}
