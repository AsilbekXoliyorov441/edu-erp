// The `api` edge function. Routes:
//   POST /api/query | /api/mutation | /api/action   { path, args } -> { status, value | errorMessage }
//   POST /upload?e=&s=                                file body -> { storageId }   (ctx.storage upload URLs)
//   POST /telegram (X-Telegram-Bot-Api-Secret-Token)  Telegram webhook -> pdpBot.handleUpdate
//   POST /telegram-homework (same header)            homework bot's webhook -> homeworkTelegram.handleUpdate
//   POST /cron   (x-cron-secret)                      { fn?, args? } -> runs one internal function and due jobs
import { runFunction, runDueJobs, handleUpload, checkSecret } from './runtime.js'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info, x-cron-secret',
  'Access-Control-Max-Age': '86400',
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

/** Convex prefixed errors with "Uncaught Error:"; the app shows `error.message` directly, so
 * we send just the message thrown by the handler. */
const message = (e) => (e instanceof Error ? e.message : String(e))

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  const url = new URL(req.url)
  // Supabase routes /functions/v1/api/<rest> here with the pathname `/api/<rest>`.
  const route = url.pathname.replace(/^\/(functions\/v1\/)?api/, '') || '/'

  try {
    if (req.method === 'POST' && /^\/api\/(query|mutation|action)$/.test(route)) {
      const { path, args } = await req.json()
      try {
        const { value, tables } = await runFunction(path, args ?? {}, { from: 'client' })
        return json({ status: 'success', value, tables })
      } catch (e) {
        console.error(path, e)
        // ConvexError carries `data` the app shows to the user (`err.data`).
        const isConvexError = e && typeof e === 'object' && 'data' in e
        return json({ status: 'error', errorMessage: message(e), ...(isConvexError ? { errorData: e.data } : {}) })
      }
    }

    if (req.method === 'POST' && route === '/upload') {
      const result = await handleUpload(req, url)
      return result instanceof Response ? new Response(result.body, { status: result.status, headers: CORS }) : json(result)
    }

    const bot = {
      '/telegram': { secret: 'TELEGRAM_WEBHOOK_SECRET', fn: 'pdpBot:handleUpdate' },
      '/telegram-homework': { secret: 'HOMEWORK_WEBHOOK_SECRET', fn: 'homeworkTelegram:handleUpdate' },
    }[route]
    if (req.method === 'POST' && bot) {
      const secret = Deno.env.get(bot.secret)
      if (!secret || req.headers.get('x-telegram-bot-api-secret-token') !== secret) return json({ error: 'forbidden' }, 403)
      const update = await req.json()
      try {
        await runFunction(bot.fn, { update })
      } catch (err) {
        console.error('telegram', err) // 200 anyway, so Telegram doesn't redeliver forever
      }
      return json({ ok: true })
    }

    if (req.method === 'POST' && route === '/cron') {
      if (!checkSecret(req.headers.get('x-cron-secret'))) return json({ error: 'forbidden' }, 403)
      const body = await req.json().catch(() => ({}))
      if (body.fn) await runFunction(body.fn, body.args ?? {})
      const ran = await runDueJobs()
      return json({ ok: true, ran })
    }

    return json({ error: 'not found' }, 404)
  } catch (e) {
    console.error(e)
    return json({ error: message(e) }, 500)
  }
})
