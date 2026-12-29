/**
 * The plugin's HTTP surface: authenticated same-origin POST endpoints.
 *
 * Routes are registered on `ctx.webServer` with `auth: 'required'`. WebServer
 * runs the Connection host/origin fence and credential check before dispatch,
 * and hands the admitted Peer to the handler; the handler then requires an
 * owner principal and the CSRF header. DSH 0.3.0-rc.4 changed the `webServer`
 * contract to pass that Peer in, replacing the plugin's own `admit` call.
 */

/** Prefix shared by every endpoint this plugin owns. */
export const ROUTE_BASE = '/composer-prefill'

/** Exact route for prediction requests. */
export const PREDICT_PATH = `${ROUTE_BASE}/predict`

/** Exact route for the settings row's read of the effective configuration. */
export const PREFS_PATH = `${ROUTE_BASE}/prefs`

/** Header that proves a same-origin scripted call (blocks simple form CSRF). */
export const CSRF_HEADER = 'x-dsh-composer-prefill'

/** Largest accepted request body. */
const MAX_BODY_BYTES = 16 * 1024

/**
 * @param {import('node:http').ServerResponse} res response to complete.
 * @param {number} status HTTP status.
 * @param {unknown} body JSON-serializable body.
 * @returns {void}
 */
function sendJson(res, status, body) {
  if (res.headersSent || res.writableEnded) return
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(payload)
}

/**
 * @param {import('node:http').IncomingMessage} req request whose body to read.
 * @param {number} limit maximum accepted bytes.
 * @returns {Promise<Buffer>} the complete body.
 */
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('request body is too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
    req.on('aborted', () => reject(new Error('request aborted')))
  })
}

/**
 * @param {Buffer} buffer raw request body.
 * @returns {Record<string, unknown>} decoded object.
 */
function parseJsonObject(buffer) {
  if (buffer.length === 0) return {}
  const parsed = JSON.parse(buffer.toString('utf8'))
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('body must be a JSON object')
  return parsed
}

/**
 * Run the shared pipeline for one exact route.
 *
 * @param {object} ctx plugin context with `webServer`.
 * @param {string} path exact route path.
 * @param {(payload: unknown, signal: AbortSignal | undefined) => Promise<object>} handle endpoint body.
 * @returns {void}
 */
function registerEndpoint(ctx, path, handle) {
  /**
   * @param {import('node:http').IncomingMessage} req incoming request.
   * @param {import('node:http').ServerResponse} res response to complete.
   * @param {{ principal?: { kind?: string } } | undefined} peer the WebServer's admitted Peer.
   * @returns {Promise<void>} completion.
   */
  async function serve(req, res, peer) {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      sendJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use POST.' } })
      return
    }

    // WebServer has already applied the Connection trust fence and admitted a
    // live Peer (auth: 'required' below); DSH hands it to the handler. Only
    // the owner principal may spend the owner's model calls.
    if (peer?.principal?.kind !== 'owner') {
      sendJson(res, 403, { ok: false, error: { code: 'forbidden', message: 'Only the owner may use this plugin.' } })
      return
    }
    if (req.headers[CSRF_HEADER] !== '1') {
      sendJson(res, 403, { ok: false, error: { code: 'forbidden', message: `Missing the ${CSRF_HEADER} header.` } })
      return
    }

    let payload
    try {
      payload = parseJsonObject(await readBody(req, MAX_BODY_BYTES))
    } catch (error) {
      sendJson(res, 400, { ok: false, error: { code: 'bad-request', message: String(error?.message ?? error) } })
      return
    }

    // A closed request (page navigated away, suggestion no longer wanted)
    // aborts the model call instead of spending the tokens.
    const controller = new AbortController()
    req.on('close', () => controller.abort())

    try {
      const result = await handle(payload, controller.signal)
      sendJson(res, result.ok === true ? 200 : 400, result)
    } catch (error) {
      sendJson(res, 500, { ok: false, error: { code: 'internal', message: String(error?.message ?? error) } })
    }
  }

  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path,
        auth: 'required',
        async handler(req, res, peer) {
          try {
            await serve(req, res, peer)
          } catch (error) {
            if (!res.headersSent && !res.writableEnded) {
              sendJson(res, 500, { ok: false, error: { code: 'internal', message: String(error?.message ?? error) } })
            }
          }
        },
      }),
    `composer-prefill: route ${path}`,
  )
}

/**
 * Register both endpoints.
 *
 * @param {object} ctx plugin context with `webServer`.
 * @param {{ predict: (payload: unknown, signal: AbortSignal | undefined) => Promise<object>, prefs: () => Promise<object> }} handlers endpoint bodies.
 * @returns {void}
 */
export function registerApi(ctx, handlers) {
  registerEndpoint(ctx, PREDICT_PATH, handlers.predict)
  registerEndpoint(ctx, PREFS_PATH, handlers.prefs)
}
