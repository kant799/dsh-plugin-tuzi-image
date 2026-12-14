import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'

import {
  apply,
  fetchTuziModels,
  isLikelyImageModel,
  normalizePluginConfig,
} from '../index.js'
import {
  TuziError,
  generateTuziImage,
  getModelFamily,
  resolveSeedreamSize,
  resolveSyncSize,
  sniffImageMediaType,
  validateTuziArgs,
} from '../lib/tuzi.js'

const PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMB/axRZQAAAABJRU5ErkJggg==',
  'base64',
)
const PNG_MEDIA_TYPE = 'image/png'

function plan(overrides = {}) {
  return {
    aspectRatio: null,
    size: null,
    quality: '2k',
    imageSize: null,
    referenceImages: [],
    ...overrides,
  }
}

async function readRequestBody(request) {
  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  return Buffer.concat(chunks)
}

async function startServer(handler) {
  const forbiddenFetchPorts = new Set([6000, 6566, 6665, 6666, 6667, 6668, 6669, 6679, 6697, 10080])
  const server = createServer(async (request, response) => {
    try {
      await handler(request, response)
    } catch (error) {
      if (!response.headersSent) response.writeHead(500, { 'content-type': 'text/plain' })
      response.end(error instanceof Error ? error.stack : String(error))
    }
  })
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    if (!forbiddenFetchPorts.has(server.address().port)) break
    await new Promise((resolve) => server.close(resolve))
  }
  const address = server.address()
  return {
    origin: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  }
}

function fakeRequest({ method = 'GET', url = '/', body, headers = {} } = {}) {
  const request = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body), 'utf8')])
  request.method = method
  request.url = url
  request.headers = { ...headers }
  return request
}

function fakeResponse() {
  const response = new EventEmitter()
  response.statusCode = 200
  response.headers = {}
  response.chunks = []
  response.writableEnded = false
  response.destroyed = false
  response.setHeader = (name, value) => {
    response.headers[name.toLowerCase()] = value
  }
  response.end = (chunk) => {
    if (chunk !== undefined) response.chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)))
    response.writableEnded = true
  }
  response.text = () => Buffer.concat(response.chunks).toString('utf8')
  response.json = () => JSON.parse(response.text())
  return response
}

async function createHarness(config = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'tuzi-dsh-plugin-'))
  const cwd = path.join(root, 'workspace')
  const home = path.join(root, 'home')
  await mkdir(cwd, { recursive: true })
  await mkdir(home, { recursive: true })

  const previous = {
    apiKey: process.env.TUZI_API_KEY,
    baseUrl: process.env.TUZI_BASE_URL,
    model: process.env.TUZI_IMAGE_MODEL,
    userProfile: process.env.USERPROFILE,
    homeEnv: process.env.HOME,
  }
  delete process.env.TUZI_API_KEY
  delete process.env.TUZI_BASE_URL
  delete process.env.TUZI_IMAGE_MODEL
  process.env.USERPROFILE = home
  process.env.HOME = home

  const services = new Map()
  const registered = []
  const routes = []
  const agent = { session: { id: 'test-session' } }
  services.set('workingDirectory', {
    get: () => cwd,
    host: () => undefined,
  })
  services.set('agents', {
    get: (id) => (id === 'test-session' ? agent : undefined),
  })

  const webServer = {
    register(route) {
      routes.push(route)
      return () => {}
    },
  }

  const ctx = {
    tools: {
      register(tool) {
        registered.push(tool)
        return () => {}
      },
    },
    get(name) {
      return services.get(name)
    },
    inject(dependencies, callback) {
      if (dependencies.includes('webServer') && services.has('webServer')) {
        callback({
          webServer,
          effect(effect) {
            effect()
            return () => {}
          },
        })
      }
    },
  }
  services.set('webServer', webServer)
  apply(ctx, config)
  assert.equal(registered.length, 1)
  const tool = registered[0]
  const exec = {
    agent,
    signal: new AbortController().signal,
  }

  return {
    root,
    cwd,
    home,
    services,
    routes,
    tool,
    exec,
    async cleanup() {
      await rm(root, { recursive: true, force: true })
      if (previous.apiKey === undefined) delete process.env.TUZI_API_KEY
      else process.env.TUZI_API_KEY = previous.apiKey
      if (previous.baseUrl === undefined) delete process.env.TUZI_BASE_URL
      else process.env.TUZI_BASE_URL = previous.baseUrl
      if (previous.model === undefined) delete process.env.TUZI_IMAGE_MODEL
      else process.env.TUZI_IMAGE_MODEL = previous.model
      if (previous.userProfile === undefined) delete process.env.USERPROFILE
      else process.env.USERPROFILE = previous.userProfile
      if (previous.homeEnv === undefined) delete process.env.HOME
      else process.env.HOME = previous.homeEnv
    },
  }
}

test('model families, size rules, and argument validation follow the Tuzi provider', () => {
  assert.equal(getModelFamily('gemini-3-pro-image-preview'), 'gemini')
  assert.equal(getModelFamily('gpt-image-2'), 'gpt-image')
  assert.equal(getModelFamily('doubao-seedream-5-0-260128'), 'seedream5')
  assert.equal(getModelFamily('doubao-seedream-4-5-251128'), 'seedream45')
  assert.equal(getModelFamily('doubao-seedream-4-0-250828'), 'seedream40')
  assert.equal(getModelFamily('doubao-seedream-3-0-t2i-250415'), 'seedream30')
  assert.equal(getModelFamily('bfl-flux-2-pro'), 'unknown')

  assert.equal(resolveSyncSize('gemini-3-pro-image-preview', plan({ aspectRatio: '16:9' })), '16x9')
  assert.equal(resolveSyncSize('gpt-image-2', plan({ aspectRatio: '16:9', quality: '2k' })), '2048x1152')
  assert.equal(resolveSyncSize('gpt-image-2', plan({ aspectRatio: '9:16', quality: 'normal' })), '608x1088')
  assert.equal(resolveSeedreamSize('doubao-seedream-5-0-260128', plan({ imageSize: '3K' })), '3K')
  assert.equal(resolveSeedreamSize('doubao-seedream-4-0-250828', plan({ quality: 'normal' })), '1K')
  assert.equal(
    resolveSeedreamSize('doubao-seedream-3-0-t2i-250415', plan({ size: '1024x1024' })),
    '1024x1024',
  )

  assert.throws(
    () => validateTuziArgs('gpt-image-2', plan({ size: '1234x777' })),
    (error) => error instanceof TuziError && error.code === 'TUZI_ARGS_INVALID',
  )
  assert.throws(
    () => validateTuziArgs('doubao-seedream-4-5-251128', plan({ aspectRatio: '16:9' })),
    /do not accept aspect_ratio/u,
  )
  assert.throws(
    () => validateTuziArgs('doubao-seedream-4-5-251128', plan({ referenceImages: new Array(15).fill({}) })),
    /at most 14 reference images/u,
  )
  assert.throws(
    () => validateTuziArgs('doubao-seedream-3-0-t2i-250415', plan({ referenceImages: [{}] })),
    /does not support reference images/u,
  )
})

test('config validation rejects typos and invalid values', () => {
  assert.deepEqual(normalizePluginConfig({}).apiKeyEnv, 'TUZI_API_KEY')
  assert.equal(normalizePluginConfig({ imageSize: '2k' }).imageSize, '2K')
  assert.throws(() => normalizePluginConfig({ qualty: '2k' }), /unknown config field/u)
  assert.throws(() => normalizePluginConfig({ quality: 'hd' }), /quality/u)
  assert.throws(() => normalizePluginConfig({ timeoutMs: 0 }), /positive integer/u)
  assert.throws(() => normalizePluginConfig({ baseUrl: 'ftp://example.com' }), /http or https/u)
})

test('auto size and auto quality are omitted from sync, GPT edit, Seedream, and async Tuzi requests', async () => {
  const calls = []
  const reference = { bytes: PNG_BYTES, mime: 'image/png', filename: 'ref.png' }
  const fetchImpl = async (input, init = {}) => {
    const url = String(input)
    calls.push({ url, init })
    if (url.endsWith('/v1/videos')) {
      return new Response(JSON.stringify({ id: 'auto-task', status: 'queued' }), { status: 200 })
    }
    if (url.includes('/v1/videos/auto-task')) {
      return new Response(JSON.stringify({
        id: 'auto-task',
        status: 'completed',
        video_url: 'https://example.test/auto.png',
      }), { status: 200 })
    }
    if (url === 'https://example.test/auto.png') return new Response(PNG_BYTES, { status: 200 })
    return new Response(JSON.stringify({ data: [{ b64_json: PNG_BYTES.toString('base64') }] }), { status: 200 })
  }
  const base = {
    prompt: 'Use the reference to decide the framing',
    apiKey: 'key',
    baseUrl: 'https://example.test/v1',
    size: 'auto',
    quality: 'auto',
    aspectRatio: 'auto',
  }

  await generateTuziImage({
    ...base,
    model: 'gemini-3-pro-image-preview',
    referenceImages: [reference],
  }, { fetchImpl })
  let body = JSON.parse(calls.at(-1).init.body)
  assert.equal('size' in body, false)
  assert.equal('quality' in body, false)
  assert.equal('aspect_ratio' in body, false)
  assert.deepEqual(body.image, [`data:image/png;base64,${PNG_BYTES.toString('base64')}`])

  calls.length = 0
  await generateTuziImage({
    ...base,
    model: 'gpt-image-2',
    referenceImages: [reference],
  }, { fetchImpl })
  const editForm = calls.at(-1).init.body
  assert.ok(editForm instanceof FormData)
  assert.equal(editForm.get('size'), null)
  assert.equal(editForm.get('quality'), null)
  assert.equal(editForm.getAll('image').length, 1)

  calls.length = 0
  await generateTuziImage({
    ...base,
    model: 'doubao-seedream-5-0-260128',
    referenceImages: [reference],
  }, { fetchImpl })
  body = JSON.parse(calls.at(-1).init.body)
  assert.equal('size' in body, false)
  assert.equal('quality' in body, false)

  calls.length = 0
  const asyncResult = await generateTuziImage({
    ...base,
    model: 'gemini-3-pro-image-preview-2k-async',
  }, { fetchImpl, sleep: async () => {} })
  const submitForm = calls[0].init.body
  assert.ok(submitForm instanceof FormData)
  assert.equal(submitForm.get('size'), null)
  assert.equal(submitForm.get('model'), 'gemini-3-pro-image-preview-2k-async')
  assert.equal(asyncResult.taskId, 'auto-task')
})

test('upstream model discovery calls /v1/models, deduplicates IDs, and marks likely image models', async () => {
  const calls = []
  const fetchImpl = async (input, init) => {
    calls.push({ url: String(input), init })
    return new Response(JSON.stringify({
      object: 'list',
      data: [
        { id: 'deepseek-v3.2', object: 'model', owned_by: 'deepseek' },
        { id: 'gemini-3-pro-image-preview', object: 'model', owned_by: 'google' },
        { id: 'doubao-seedream-5-0-260128', object: 'model', owned_by: 'bytedance' },
        { id: 'gemini-3-pro-image-preview', object: 'model', owned_by: 'google' },
        { id: 'flux-kontext-pro', object: 'model', owned_by: 'bfl' },
        'veo3.1',
      ],
    }), { status: 200 })
  }
  const models = await fetchTuziModels({
    baseUrl: 'https://example.test/v1',
    apiKey: 'model-key',
    fetchImpl,
  })
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://example.test/v1/models')
  assert.equal(calls[0].init.headers.Authorization, 'Bearer model-key')
  assert.equal(models.length, 5)
  assert.equal(models[0].imageLikely, true)
  assert.equal(models.find((model) => model.id === 'deepseek-v3.2').imageLikely, false)
  assert.equal(models.find((model) => model.id === 'veo3.1').imageLikely, false)
  assert.equal(isLikelyImageModel('gemini-3-pro-image-preview'), true)
  assert.equal(isLikelyImageModel('doubao-seedream-5-0-260128'), true)
  assert.equal(isLikelyImageModel('bfl-flux-2-pro'), true)
  assert.equal(isLikelyImageModel('deepseek-chat'), false)
})

test('client module registers the image studio slot and keeps both locale dictionaries aligned', async () => {
  const previousWindow = globalThis.window
  let definition
  globalThis.window = { __ModuleLoader__: { load(value) { definition = value } } }
  try {
    await import('../client.js?locale-audit')
  } finally {
    if (previousWindow === undefined) delete globalThis.window
    else globalThis.window = previousWindow
  }
  assert.equal(definition.id, '@local/tuzi-image-gen')

  const React = new Proxy({}, {
    get(_target, key) {
      return key === 'createElement' ? () => null : () => {}
    },
  })
  let dictionaries
  let slot
  const plugin = definition.factory((name) => (name === 'react' ? React : {}))
  assert.deepEqual(plugin.inject, ['slots', 'locale'])
  plugin.apply({
    effect(effect) {
      return effect()
    },
    locale: {
      register(_namespace, value) {
        dictionaries = value
        return () => {}
      },
      bind() {
        return (key) => key
      },
    },
    slots: {
      inject(_namespace, callback) {
        return callback()
      },
      register(options) {
        slot = options
        return () => {}
      },
    },
  })
  assert.deepEqual({ ...slot, label: undefined }, {
    name: 'conversation.input.left',
    id: 'tuzi-image-studio',
    order: 100,
    label: undefined,
  })
  assert.deepEqual(Object.keys(dictionaries.zh).sort(), Object.keys(dictionaries.en).sort())

  const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
  const usedKeys = [...source.matchAll(/\bt\('([A-Za-z0-9_]+)'\)/gu)].map((match) => match[1])
  for (const key of usedKeys) {
    assert.ok(Object.hasOwn(dictionaries.zh, key), `missing zh key: ${key}`)
    assert.ok(Object.hasOwn(dictionaries.en, key), `missing en key: ${key}`)
  }
  for (const match of source.matchAll(/(?:badge|summary|detail)(?::| =) '([A-Za-z0-9_]+)'/gu)) {
    assert.ok(Object.hasOwn(dictionaries.zh, match[1]), `missing zh model key: ${match[1]}`)
    assert.ok(Object.hasOwn(dictionaries.en, match[1]), `missing en model key: ${match[1]}`)
  }
})

test('sync generation reads a workspace .tuzi-skills/.env, posts the Tuzi payload, saves the file, and renders a preview', async (t) => {
  let requestBody
  let requestAuth
  let requestUrl
  let requestCount = 0
  const server = await startServer(async (request, response) => {
    requestCount += 1
    requestUrl = request.url
    requestAuth = request.headers.authorization
    requestBody = JSON.parse((await readRequestBody(request)).toString('utf8'))
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end(JSON.stringify({ data: [{ b64_json: PNG_BYTES.toString('base64'), revised_prompt: 'ok' }] }))
  })
  const harness = await createHarness({ baseUrl: `${server.origin}/v1`, quality: '2k' })
  t.after(async () => {
    await harness.cleanup()
    await server.close()
  })

  await mkdir(path.join(harness.cwd, '.tuzi-skills'), { recursive: true })
  await writeFile(
    path.join(harness.cwd, '.tuzi-skills', '.env'),
    'TUZI_API_KEY=file-key\n',
    'utf8',
  )
  const saved = []
  harness.services.set('attachments', {
    async saveImage(input) {
      saved.push(input)
      return {
        attachmentId: `sha256:${'a'.repeat(64)}`,
        mediaType: input.mediaType,
        bytes: input.data.byteLength,
        width: 1,
        height: 1,
        name: input.name,
      }
    },
  })

  const value = await harness.tool.execute({
    prompt: 'A red fox in a snowy forest',
    output_path: 'art/fox.png',
    aspect_ratio: '16:9',
  }, harness.exec)

  assert.equal(requestCount, 1)
  assert.equal(requestUrl, '/v1/images/generations')
  assert.equal(requestAuth, 'Bearer file-key')
  assert.deepEqual(requestBody, {
    model: 'gemini-3-pro-image-preview',
    prompt: 'A red fox in a snowy forest',
    response_format: 'url',
    size: '16x9',
    quality: '2k',
  })
  assert.equal(value.provider, 'tuzi')
  assert.equal(value.mediaType, PNG_MEDIA_TYPE)
  assert.equal(value.path, path.join(harness.cwd, 'art', 'fox.png'))
  assert.deepEqual(Buffer.from(await readFile(value.path)), PNG_BYTES)
  assert.equal(value.image.attachmentId, `sha256:${'a'.repeat(64)}`)
  assert.equal(saved.length, 1)
  assert.equal(saved[0].name, 'fox.png')
  assert.deepEqual(Buffer.from(saved[0].data), PNG_BYTES)

  const blocks = harness.tool.output.render({}, value)
  assert.equal(blocks.length, 2)
  assert.equal(blocks[0].type, 'text')
  assert.match(blocks[0].text, /Saved to:/u)
  assert.equal(blocks[1].type, 'image')
  assert.equal(blocks[1].attachment.attachmentId, value.image.attachmentId)
  assert.match(harness.tool.presentCall({ prompt: 'A red fox in a snowy forest' }).title, /A red fox/u)

  await assert.rejects(
    harness.tool.execute({ prompt: 'Again', output_path: 'art/fox.png' }, harness.exec),
    (error) => error instanceof TuziError && error.code === 'TUZI_OUTPUT_EXISTS',
  )
  assert.equal(requestCount, 1)
})

test('gpt-image reference calls use multipart /images/edits and preserve GPT size/quality fields', async (t) => {
  let requestUrl
  let requestBody
  let requestContentType
  let requestAuth
  const server = await startServer(async (request, response) => {
    requestUrl = request.url
    requestContentType = request.headers['content-type']
    requestAuth = request.headers.authorization
    const bytes = await readRequestBody(request)
    requestBody = await new Response(bytes, {
      headers: { 'content-type': requestContentType },
    }).formData()
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end(JSON.stringify({ data: [{ b64_json: PNG_BYTES.toString('base64') }] }))
  })
  const harness = await createHarness({ baseUrl: `${server.origin}/v1` })
  process.env.TUZI_API_KEY = 'test-key'
  t.after(async () => {
    await harness.cleanup()
    await server.close()
  })

  await mkdir(path.join(harness.cwd, 'refs'), { recursive: true })
  await writeFile(path.join(harness.cwd, 'refs', 'source.png'), PNG_BYTES)
  const value = await harness.tool.execute({
    prompt: 'Turn the image into a watercolor',
    output_path: 'edit/result',
    model: 'gpt-image-2',
    aspect_ratio: '16:9',
    quality: '2k',
    reference_images: ['refs/source.png'],
  }, harness.exec)

  assert.match(requestContentType, /^multipart\/form-data; boundary=/u)
  assert.equal(requestAuth, 'Bearer test-key')
  assert.equal(requestUrl, '/v1/images/edits')
  assert.equal(requestBody.get('model'), 'gpt-image-2')
  assert.equal(requestBody.get('prompt'), 'Turn the image into a watercolor')
  assert.equal(requestBody.get('size'), '2048x1152')
  assert.equal(requestBody.get('quality'), '2k')
  const images = requestBody.getAll('image')
  assert.equal(images.length, 1)
  assert.equal(images[0].name, 'source.png')
  assert.equal(value.path, path.join(harness.cwd, 'edit', 'result.png'))
  assert.deepEqual(Buffer.from(await readFile(value.path)), PNG_BYTES)
})

test('async models submit to /v1/videos, poll, download the returned image, and report the task ID', async (t) => {
  let origin
  let submitForm
  let submitAuth
  let polls = 0
  const server = await startServer(async (request, response) => {
    if (request.method === 'POST' && request.url === '/v1/videos') {
      submitAuth = request.headers.authorization
      const bytes = await readRequestBody(request)
      submitForm = await new Response(bytes, {
        headers: { 'content-type': request.headers['content-type'] },
      }).formData()
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ id: 'task-123', status: 'queued' }))
      return
    }
    if (request.method === 'GET' && request.url === '/v1/videos/task-123') {
      polls += 1
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify(polls < 2
        ? { id: 'task-123', status: 'processing', progress: 50 }
        : { id: 'task-123', status: 'completed', video_url: `${origin}/result.png` }))
      return
    }
    if (request.method === 'GET' && request.url === '/result.png') {
      response.writeHead(200, { 'content-type': 'image/png' })
      response.end(PNG_BYTES)
      return
    }
    response.writeHead(404)
    response.end('not found')
  })
  origin = server.origin
  const harness = await createHarness({
    baseUrl: `${origin}/v1`,
    pollIntervalMs: 5,
    maxPollAttempts: 10,
  })
  process.env.TUZI_API_KEY = 'async-key'
  t.after(async () => {
    await harness.cleanup()
    await server.close()
  })

  const value = await harness.tool.execute({
    prompt: 'A paper-cut garden',
    model: 'gemini-3-pro-image-preview-2k-async',
    aspect_ratio: '1:1',
    output_path: 'garden',
  }, harness.exec)

  assert.equal(submitAuth, 'Bearer async-key')
  assert.equal(submitForm.get('model'), 'gemini-3-pro-image-preview-2k-async')
  assert.equal(submitForm.get('prompt'), 'A paper-cut garden')
  assert.equal(submitForm.get('size'), '1x1')
  assert.equal(polls, 2)
  assert.equal(value.taskId, 'task-123')
  assert.equal(value.path, path.join(harness.cwd, 'garden.png'))
  assert.deepEqual(Buffer.from(await readFile(value.path)), PNG_BYTES)
})

test('image studio routes enforce owner access, report status, generate, and serve only workspace images', async (t) => {
  let generationAuth
  let modelListCalls = 0
  const server = await startServer(async (request, response) => {
    if (request.method === 'GET' && request.url === '/v1/models') {
      modelListCalls += 1
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({
        object: 'list',
        data: [
          { id: 'deepseek-v3.2', owned_by: 'deepseek' },
          { id: 'gemini-3-pro-image-preview', owned_by: 'google' },
          { id: 'gpt-image-2', owned_by: 'openai' },
          { id: 'doubao-seedream-5-0-260128', owned_by: 'bytedance' },
        ],
      }))
      return
    }
    if (request.method === 'POST' && request.url === '/v1/images/generations') {
      generationAuth = request.headers.authorization
      await readRequestBody(request)
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ data: [{ b64_json: PNG_BYTES.toString('base64') }] }))
      return
    }
    response.writeHead(404)
    response.end('not found')
  })
  const harness = await createHarness({ baseUrl: `${server.origin}/v1`, model: 'gpt-image-2' })
  process.env.TUZI_API_KEY = 'studio-key'
  t.after(async () => {
    await harness.cleanup()
    await server.close()
  })

  const owner = { principal: { kind: 'owner' } }
  const statusRoute = harness.routes.find((route) => route.path === '/tuzi-image/status')
  const generateRoute = harness.routes.find((route) => route.path === '/tuzi-image/generate')
  const fileRoute = harness.routes.find((route) => route.path === '/tuzi-image/file')
  const modelsRoute = harness.routes.find((route) => route.path === '/tuzi-image/models')
  const uploadRoute = harness.routes.find((route) => route.path === '/tuzi-image/upload')
  const filesRoute = harness.routes.find((route) => route.path === '/tuzi-image/files')
  assert.ok(statusRoute && generateRoute && fileRoute && modelsRoute && uploadRoute && filesRoute)
  assert.equal(harness.routes.length, 6)
  assert.equal(statusRoute.auth, 'required')
  assert.equal(generateRoute.kind, 'exact')

  const denied = fakeResponse()
  await statusRoute.handler(
    fakeRequest({ url: '/tuzi-image/status?sessionId=test-session' }),
    denied,
    { principal: { kind: 'remote' } },
  )
  assert.equal(denied.statusCode, 403)

  const statusResponse = fakeResponse()
  await statusRoute.handler(
    fakeRequest({ url: '/tuzi-image/status?sessionId=test-session' }),
    statusResponse,
    owner,
  )
  assert.equal(statusResponse.statusCode, 200)
  assert.deepEqual(statusResponse.json().status, {
    defaultModel: 'gpt-image-2',
    defaultQuality: '2k',
    defaultImageSize: null,
    defaultAspectRatio: null,
    keyConfigured: true,
    workspaceName: 'workspace',
  })

  const modelsResponse = fakeResponse()
  await modelsRoute.handler(
    fakeRequest({ url: '/tuzi-image/models?sessionId=test-session' }),
    modelsResponse,
    owner,
  )
  assert.equal(modelsResponse.statusCode, 200, modelsResponse.text())
  const discovered = modelsResponse.json()
  assert.equal(discovered.ok, true)
  assert.equal(discovered.cached, false)
  assert.equal(discovered.models.length, 4)
  assert.equal(discovered.models.find((model) => model.id === 'deepseek-v3.2').imageLikely, false)
  assert.equal(discovered.models.find((model) => model.id === 'gpt-image-2').imageLikely, true)
  assert.equal(discovered.models.at(-1).imageLikely, false)
  assert.equal(modelListCalls, 1)

  const cachedModelsResponse = fakeResponse()
  await modelsRoute.handler(
    fakeRequest({ url: '/tuzi-image/models?sessionId=test-session' }),
    cachedModelsResponse,
    owner,
  )
  assert.equal(cachedModelsResponse.json().cached, true)
  assert.equal(modelListCalls, 1)

  const refreshedModelsResponse = fakeResponse()
  await modelsRoute.handler(
    fakeRequest({ url: '/tuzi-image/models?sessionId=test-session&refresh=1' }),
    refreshedModelsResponse,
    owner,
  )
  assert.equal(refreshedModelsResponse.json().cached, false)
  assert.equal(modelListCalls, 2)

  const generateResponse = fakeResponse()
  await generateRoute.handler(
    fakeRequest({
      method: 'POST',
      url: '/tuzi-image/generate',
      headers: { 'content-type': 'application/json' },
      body: {
        sessionId: 'test-session',
        args: {
          prompt: 'A lighthouse on a cliff',
          model: 'gpt-image-2',
          aspect_ratio: '16:9',
          quality: 'normal',
          output_path: 'studio/lighthouse',
        },
      },
    }),
    generateResponse,
    owner,
  )
  assert.equal(generateResponse.statusCode, 200, generateResponse.text())
  assert.equal(generationAuth, 'Bearer studio-key')
  const generated = generateResponse.json()
  assert.equal(generated.ok, true)
  assert.equal(generated.result.path, path.join(harness.cwd, 'studio', 'lighthouse.png'))
  assert.equal(generated.result.model, 'gpt-image-2')
  assert.match(generated.previewUrl, /^\/tuzi-image\/file\?/u)
  assert.deepEqual(Buffer.from(await readFile(generated.result.path)), PNG_BYTES)

  const fileResponse = fakeResponse()
  await fileRoute.handler(fakeRequest({ url: generated.previewUrl }), fileResponse, owner)
  assert.equal(fileResponse.statusCode, 200)
  assert.equal(fileResponse.headers['content-type'], 'image/png')
  assert.equal(fileResponse.headers['cache-control'], 'private, max-age=600')
  assert.deepEqual(Buffer.concat(fileResponse.chunks), PNG_BYTES)

  const relativeFileResponse = fakeResponse()
  await fileRoute.handler(
    fakeRequest({
      url: `/tuzi-image/file?sessionId=test-session&path=${encodeURIComponent('studio/lighthouse.png')}`,
    }),
    relativeFileResponse,
    owner,
  )
  assert.equal(relativeFileResponse.statusCode, 200)
  assert.deepEqual(Buffer.concat(relativeFileResponse.chunks), PNG_BYTES)

  const uploadResponse = fakeResponse()
  await uploadRoute.handler(
    fakeRequest({
      method: 'POST',
      url: '/tuzi-image/upload',
      headers: { 'content-type': 'application/json' },
      body: {
        sessionId: 'test-session',
        name: 'dropped reference.png',
        dataBase64: `data:image/png;base64,${PNG_BYTES.toString('base64')}`,
      },
    }),
    uploadResponse,
    owner,
  )
  assert.equal(uploadResponse.statusCode, 200, uploadResponse.text())
  const uploaded = uploadResponse.json()
  assert.equal(uploaded.ok, true)
  assert.match(uploaded.reference.path, /^tuzi-images\/references\/ref-.*\.png$/u)
  assert.equal(uploaded.reference.name, 'dropped reference.png')
  assert.equal(uploaded.reference.mediaType, 'image/png')
  assert.match(uploaded.reference.previewUrl, /^\/tuzi-image\/file\?/u)
  assert.deepEqual(
    Buffer.from(await readFile(path.join(harness.cwd, uploaded.reference.path))),
    PNG_BYTES,
  )

  const uploadedPreviewResponse = fakeResponse()
  await fileRoute.handler(
    fakeRequest({ url: uploaded.reference.previewUrl }),
    uploadedPreviewResponse,
    owner,
  )
  assert.equal(uploadedPreviewResponse.statusCode, 200)
  assert.deepEqual(Buffer.concat(uploadedPreviewResponse.chunks), PNG_BYTES)

  const invalidUploadResponse = fakeResponse()
  await uploadRoute.handler(
    fakeRequest({
      method: 'POST',
      url: '/tuzi-image/upload',
      headers: { 'content-type': 'application/json' },
      body: {
        sessionId: 'test-session',
        name: 'notes.txt',
        dataBase64: Buffer.from('not an image', 'utf8').toString('base64'),
      },
    }),
    invalidUploadResponse,
    owner,
  )
  assert.equal(invalidUploadResponse.statusCode, 400)
  assert.equal(invalidUploadResponse.json().error.code, 'TUZI_REFERENCE_UNSUPPORTED')

  await mkdir(path.join(harness.cwd, 'assets'), { recursive: true })
  await writeFile(path.join(harness.cwd, 'assets', 'another.png'), PNG_BYTES)
  await writeFile(path.join(harness.cwd, 'assets', 'notes.txt'), 'not an image', 'utf8')
  const filesResponse = fakeResponse()
  await filesRoute.handler(
    fakeRequest({ url: '/tuzi-image/files?sessionId=test-session' }),
    filesResponse,
    owner,
  )
  assert.equal(filesResponse.statusCode, 200, filesResponse.text())
  const listedPaths = filesResponse.json().files.map((file) => file.path)
  assert.ok(listedPaths.includes('assets/another.png'))
  assert.ok(listedPaths.includes('studio/lighthouse.png'))
  assert.equal(listedPaths.includes('assets/notes.txt'), false)
  assert.equal(listedPaths.some((filePath) => filePath.startsWith('tuzi-images/references/')), false)

  const filteredFilesResponse = fakeResponse()
  await filesRoute.handler(
    fakeRequest({ url: '/tuzi-image/files?sessionId=test-session&q=lighthouse' }),
    filteredFilesResponse,
    owner,
  )
  assert.equal(filteredFilesResponse.statusCode, 200)
  assert.deepEqual(
    filteredFilesResponse.json().files.map((file) => file.path),
    ['studio/lighthouse.png'],
  )

  const outsidePath = path.join(harness.root, 'outside.png')
  await writeFile(outsidePath, PNG_BYTES)
  const outsideResponse = fakeResponse()
  await fileRoute.handler(
    fakeRequest({
      url: `/tuzi-image/file?sessionId=test-session&path=${encodeURIComponent(outsidePath)}`,
    }),
    outsideResponse,
    owner,
  )
  assert.equal(outsideResponse.statusCode, 403)
  assert.equal(outsideResponse.json().error.code, 'path-outside-workspace')
})

test('Tuzi content rejection and no-image markers become structured tool errors', async () => {
  const makeFetch = (revisedPrompt) => async () => ({
    ok: true,
    status: 200,
    async text() {
      return JSON.stringify({ data: [{ revised_prompt: revisedPrompt }] })
    },
  })
  const options = {
    prompt: 'test',
    apiKey: 'key',
    baseUrl: 'https://example.invalid/v1',
    model: 'gemini-3-pro-image-preview',
  }

  await assert.rejects(
    generateTuziImage(options, { fetchImpl: makeFetch('PROHIBITED_CONTENT') }),
    (error) => error instanceof TuziError && error.code === 'TUZI_PROHIBITED_CONTENT',
  )
  await assert.rejects(
    generateTuziImage(options, { fetchImpl: makeFetch('NO_IMAGE') }),
    (error) => error instanceof TuziError && error.code === 'TUZI_NO_IMAGE',
  )
})

test('image signature sniffing recognizes all supported attachment media types', () => {
  assert.equal(sniffImageMediaType(PNG_BYTES), 'image/png')
  assert.equal(sniffImageMediaType(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg')
  assert.equal(sniffImageMediaType(Buffer.from('GIF89a', 'ascii')), 'image/gif')
  assert.equal(sniffImageMediaType(Buffer.from('RIFF\x00\x00\x00\x00WEBP', 'binary')), 'image/webp')
  assert.equal(sniffImageMediaType(Buffer.from('not an image', 'utf8')), undefined)
})
