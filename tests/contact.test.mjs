import assert from 'node:assert/strict'
import process from 'node:process'
import test from 'node:test'
import contact from '../api/contact.ts'

const origin = 'https://khalil-djaidja.vercel.app'
const valid = {
  name: '  Test Visitor  ',
  email: 'test.visitor+portfolio@example.com',
  inquiry: 'Research Internship / PFE',
  message: '  Hello,\r\nthis is a test with <plain text>.  ',
  _gotcha: '',
}

function submit(payload = valid, headers = {}) {
  return contact.fetch(new Request(`${origin}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, ...headers },
    body: JSON.stringify(payload),
  }))
}

function setup(t, handler, formId = 'testform') {
  const previous = process.env.FORMSPREE_FORM_ID
  if (formId) process.env.FORMSPREE_FORM_ID = formId
  else delete process.env.FORMSPREE_FORM_ID
  t.after(() => {
    if (previous === undefined) delete process.env.FORMSPREE_FORM_ID
    else process.env.FORMSPREE_FORM_ID = previous
  })
  return t.mock.method(globalThis, 'fetch', handler)
}

test('sends normalized fields and a timestamp to the configured Formspree endpoint', async (t) => {
  const delivery = setup(t, async (url, options) => {
    assert.equal(url, 'https://formspree.io/f/testform')
    assert.equal(options.headers.Referer, `${origin}/`)
    assert.equal(options.headers.Accept, 'application/json')
    const { submitted_at, ...fields } = JSON.parse(options.body)
    assert.equal(new Date(submitted_at).toISOString(), submitted_at)
    assert.deepEqual(fields, {
      name: 'Test Visitor',
      email: 'test.visitor+portfolio@example.com',
      inquiry: 'Research Internship / PFE',
      message: 'Hello,\nthis is a test with <plain text>.',
    })
    return Response.json({ next: 'https://formspree.io/thanks' })
  })
  const response = await submit()
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ok: true })
  assert.equal(delivery.mock.callCount(), 1)
})

test('blocks missing fields, invalid emails, unknown inquiries, oversized messages and the honeypot', async (t) => {
  const delivery = setup(t, () => { throw new Error('Unexpected provider request') })
  for (const payload of [
    { name: '' }, { email: 'not-an-email' }, { email: 'visitor@local' },
    { email: 'sender@example.com\r\nBcc: x@example.com' },
    { inquiry: 'Unknown' }, { message: '  ' }, { message: 'x'.repeat(5001) },
  ]) {
    assert.equal((await submit({ ...valid, ...payload })).status, 422)
  }
  assert.equal((await submit({ ...valid, _gotcha: 'bot' })).status, 400)
  assert.equal((await submit({ ...valid, message: 'x'.repeat(33 * 1024) })).status, 413)
  assert.equal((await submit(valid, { 'Content-Type': 'text/plain' })).status, 415)
  assert.equal((await submit(valid, { Origin: 'https://elsewhere.example' })).status, 403)
  assert.equal(delivery.mock.callCount(), 0)
})

test('allows the GitHub Pages mirror to preflight the Vercel endpoint', async () => {
  const pages = 'https://khalil-hub5.github.io'
  const response = await contact.fetch(new Request(`${origin}/api/contact`, {
    method: 'OPTIONS', headers: { Origin: pages },
  }))
  assert.equal(response.status, 204)
  assert.equal(response.headers.get('access-control-allow-origin'), pages)
  assert.equal(response.headers.get('access-control-allow-methods'), 'POST')
})

test('returns a clear error when the Formspree ID has not been configured', async (t) => {
  const delivery = setup(t, () => { throw new Error('Unexpected provider request') }, '')
  const response = await submit()
  assert.equal(response.status, 503)
  assert.equal((await response.json()).ok, false)
  assert.equal(delivery.mock.callCount(), 0)
})

test('returns Formspree rate limiting and the retry delay', async (t) => {
  setup(t, () => Response.json({ error: 'Rate limit' }, { status: 429, headers: { 'Retry-After': '60' } }))
  const response = await submit()
  assert.equal(response.status, 429)
  assert.equal(response.headers.get('retry-after'), '60')
  assert.equal((await response.json()).ok, false)
})

test('rejects provider errors even if they include a next URL or return status 200', async (t) => {
  let status = 400
  setup(t, () => Response.json({ error: 'Rejected', next: 'https://formspree.io/thanks' }, { status }))
  for (status of [400, 200]) {
    const response = await submit()
    assert.equal(response.status, 502)
    assert.equal((await response.json()).ok, false)
  }
})

test('never acknowledges messages when the provider cannot be reached', async (t) => {
  setup(t, () => { throw new Error('Network unavailable') })
  const response = await submit()
  assert.equal(response.status, 503)
  assert.equal((await response.json()).ok, false)
})
