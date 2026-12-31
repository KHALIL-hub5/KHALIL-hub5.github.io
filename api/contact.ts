import { pagesOrigin, productionOrigin, validateContactFields } from '../src/data/contactForm.ts'

const maxBodyBytes = 32 * 1024
const unavailable = 'The contact form is temporarily unavailable. Please try again or use the listed email address.'

async function readJson(request: Request) {
  const reader = request.body?.getReader()
  if (!reader) return { status: 400 } as const

  try {
    const decoder = new TextDecoder('utf-8', { fatal: true })
    let text = ''
    let size = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxBodyBytes) {
        void reader.cancel().catch(() => {})
        return { status: 413 } as const
      }
      text += decoder.decode(value, { stream: true })
    }
    const data: unknown = JSON.parse(text + decoder.decode())
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { status: 400 } as const
    return { status: 200, data: data as Record<string, unknown> } as const
  } catch {
    return { status: 400 } as const
  } finally {
    reader.releaseLock()
  }
}

export default {
  async fetch(request: Request) {
    const origin = request.headers.get('origin')
    const url = new URL(request.url)
    const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin' })
    const respond = (status: number, message?: string) =>
      Response.json(message ? { ok: false, message } : { ok: true }, { status, headers })

    if (!origin || ![url.origin, productionOrigin, pagesOrigin].includes(origin)) {
      return respond(403, 'Submit this form from the portfolio website.')
    }
    headers.set('Access-Control-Allow-Origin', origin)
    if (request.method === 'OPTIONS') {
      headers.set('Access-Control-Allow-Methods', 'POST')
      headers.set('Access-Control-Allow-Headers', 'Content-Type')
      return new Response(null, { status: 204, headers })
    }
    if (request.method !== 'POST') {
      headers.set('Allow', 'POST, OPTIONS')
      return respond(405, 'Use the contact form to send a message.')
    }
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return respond(415, 'The request must contain JSON.')
    }

    if (Number(request.headers.get('content-length')) > maxBodyBytes) {
      return respond(413, 'The message is too large.')
    }
    const body = await readJson(request)
    if (body.status === 413) return respond(413, 'The message is too large.')
    if (body.status === 400) return respond(400, 'The contact form could not be read.')

    if (body.data._gotcha !== '') {
      return respond(400, 'The submission could not be accepted.')
    }
    const validated = validateContactFields(body.data)
    if ('error' in validated) return respond(422, validated.error)

    const formId = process.env.FORMSPREE_FORM_ID?.trim()
    if (!formId || !/^[a-z0-9]{4,32}$/.test(formId)) return respond(503, unavailable)

    try {
      const delivery = await fetch(`https://formspree.io/f/${formId}`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Referer: `${productionOrigin}/`,
        },
        body: JSON.stringify({ ...validated.value, submitted_at: new Date().toISOString() }),
        signal: AbortSignal.timeout(8000),
        redirect: 'error',
      })
      if (delivery.status === 429) {
        const retryAfter = delivery.headers.get('retry-after')
        if (retryAfter) headers.set('Retry-After', retryAfter)
        return respond(429, 'Too many submissions. Please try again later or use the listed email address.')
      }
      if (delivery.ok) {
        const confirmation = await delivery.json()
        if (confirmation && typeof confirmation === 'object' && !('error' in confirmation) && !('errors' in confirmation) &&
            'next' in confirmation && typeof confirmation.next === 'string' && confirmation.next.length > 0) {
          return respond(200)
        }
      }
      return respond(502, 'Your message could not be sent. Please try again or use the listed email address.')
    } catch {
      return respond(503, 'The contact service did not confirm your submission. Please try again or use the listed email address.')
    }
  },
}
