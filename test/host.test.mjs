import http from 'node:http'
import assert from 'node:assert/strict'
import { apply } from '../index.js'

let extraServices = {}

function makeCtx(translator) {
  const routes = new Map()
  const ctx = {
    effect(fn) { const dispose = fn(); return dispose },
    webServer: { register(r) { routes.set(r.path, r); return () => {} } },
    get(name) {
      if (name in extraServices) return extraServices[name]
      if (name === 'translator') return translator
    },
  }
  return { ctx, routes }
}

function request(server, method, body, path = '/quick-translate/translate') {
  return new Promise((resolve, reject) => {
    const req = http.request({ port: server.address().port, method, path, headers: { 'content-type': 'application/json' } }, (res) => {
      let data = ''
      res.setEncoding('utf8')
      res.on('data', (c) => { data += c })
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }))
    })
    req.on('error', reject)
    if (body !== undefined) req.write(typeof body === 'string' ? body : JSON.stringify(body))
    req.end()
  })
}

async function withServer(translator, fn) {
  const { ctx, routes } = makeCtx(translator)
  apply(ctx, {})
  const r = routes.get('/quick-translate/translate')
  assert.equal(r.kind, 'exact')
  assert.equal(r.path, '/quick-translate/translate')
  assert.ok(routes.get('/quick-translate/options'), 'options route registered')
  const server = http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname
    const hit = routes.get(pathname)
    if (hit === undefined) { res.statusCode = 404; res.end(); return }
    hit.handler(req, res)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  try { return await fn(server, routes) } finally { await new Promise((resolve) => server.close(resolve)) }
}

const calls = []
const translator = {
  maxTextChars: 10,
  resolve(req) { return { ...req, provider: req.provider } },
  async translate(spec) {
    calls.push(spec)
    if (spec.provider === 'bing' && spec.text.includes('FAIL')) throw new Error('bing nope')
    return '[' + spec.provider + ':' + spec.text.replace(/\n/g, '\\n') + ']'
  },
}

await withServer(translator, async (server) => {
  let r = await request(server, 'GET')
  assert.equal(r.status, 405)
  r = await request(server, 'POST', { text: '', target: 'auto' })
  assert.equal(r.status, 400)

  r = await request(server, 'POST', { text: 'Hello world. This is a test of split.', target: 'auto' })
  assert.equal(r.status, 200, JSON.stringify(r.body))
  assert.equal(r.body.target, 'zh')
  assert.equal(r.body.ok, true)
  assert.ok(r.body.translation.startsWith('[bing:'))
  assert.ok(r.body.translation.includes('\\n') || r.body.translation.includes(' '))
  console.log('normal:', r.body.translation)

  const before = calls.length
  r = await request(server, 'POST', { text: 'Hello world. This is a test of split.', target: 'auto' })
  assert.equal(r.body.cached, true)
  assert.equal(calls.length, before, 'cached response should not call translator')

  r = await request(server, 'POST', { text: '这是一个中文句子，用来测试自动翻译成英文。', target: 'auto' })
  assert.equal(r.status, 200)
  assert.equal(r.body.target, 'en')

  r = await request(server, 'POST', { text: 'FAIL', target: 'zh' })
  assert.equal(r.status, 200)
  assert.equal(r.body.provider, 'google')
  assert.deepEqual(calls.slice(-2).map(c => c.provider), ['bing', 'google'])
  console.log('fallback:', r.body.provider)

  r = await request(server, 'POST', { bad: true })
  assert.equal(r.status, 400)

  console.log('translation chunks:', calls.slice(0, 5).map(c => c.text))
})

const failing = {
  maxTextChars: 4000,
  resolve(req) { return req },
  async translate() { throw new Error('down') },
}
await withServer(failing, async (server) => {
  const r = await request(server, 'POST', { text: 'hello', target: 'zh' })
  assert.equal(r.status, 502)
  assert.match(r.body.error, /down/)
  console.log('error body:', r.body)
})

// Direct anonymous-provider path (no translator service mounted).
const realFetch = globalThis.fetch
globalThis.fetch = async (url, init) => {
  const u = String(url)
  if (u.includes('translapi')) throw new Error('unexpected google call')
  if (u.includes('edge.microsoft.com')) {
    const body = JSON.parse(init.body)
    return new Response(JSON.stringify([{ translations: [{ text: '[direct:' + body[0] + ']' }] }]), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  throw new Error('unexpected url ' + u)
}
try {
  await withServer(undefined, async (server) => {
    const r = await request(server, 'POST', { text: 'Hello direct', target: 'zh' })
    assert.equal(r.status, 200, JSON.stringify(r.body))
    assert.equal(r.body.provider, 'bing')
    assert.equal(r.body.translation, '[direct:Hello direct]')
    console.log('direct fallback:', r.body.translation)
  })
} finally { globalThis.fetch = realFetch }

// Smart model-backed path with a fake llm service.
const llmCalls = []
const fakeLlm = {
  async prepareCall(config, signal) {
    llmCalls.push(config)
    return {
      config: { ...config, reasoningEffort: config.reasoningEffort ?? 'off' },
      async *stream(options) { llmCalls.push(options); yield { type: 'text-delta', text: '智能译文' }; yield { type: 'finish', reason: { kind: 'stop' } } },
    }
  },
  async resolveModelInfo(provider, model) {
    return {
      provider, model,
      reasoning: { efforts: [{ id: 'off', name: '关闭' }, { id: 'low', name: '低' }, { id: 'high', name: '高' }, { id: 'max', name: '最高' }], defaultEffort: 'high' },
    }
  },
}
extraServices = {
  llm: fakeLlm,
  agentDefaultModel: { currentSelection: () => ({ provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'max' }) },
}
await withServer(undefined, async (server) => {
  const options = await request(server, 'GET', undefined, '/quick-translate/options')
  assert.equal(options.status, 200)
  assert.deepEqual(options.body.efforts.map((e) => e.id), ['off', 'low', 'high', 'max'])
  assert.equal(options.body.defaultEffort, 'high')

  const r = await request(server, 'POST', { text: 'Hello smart', target: 'zh', smart: true, reasoningEffort: 'high' })
  assert.equal(r.status, 200, JSON.stringify(r.body))
  assert.equal(r.body.ok, true)
  assert.equal(r.body.translation, '智能译文')
  assert.equal(r.body.provider, 'deepseek-flash')
  assert.equal(r.body.smart, true)
  assert.equal(r.body.reasoningEffort, 'high')
  const callConfig = llmCalls[0], streamOptions = llmCalls[1]
  assert.equal(callConfig.reasoningEffort, 'high')
  assert.equal(streamOptions.reasoningEffort, 'high')
  assert.match(streamOptions.system, /简体中文/)
  assert.match(streamOptions.messages[0].content[0].text, /Hello smart/)
  console.log('smart path:', r.body)
})

console.log('HOST TESTS PASSED')

