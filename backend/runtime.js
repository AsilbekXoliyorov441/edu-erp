// Executes the Convex functions in `convex/` on Supabase: Postgres for the database,
// Supabase Storage for files, Realtime broadcast for live query updates, and the
// `scheduled_jobs` table for ctx.scheduler.
import postgres from 'npm:postgres@3.4.5'
import { getFunctionName } from 'convex/server'
import { createHmac, createHash, timingSafeEqual } from 'node:crypto'
import { Db, newId, newCreationTime } from './db.js'
import { validate } from './validate.js'
import { modules } from './modules.js'

const env = (k) => Deno.env.get(k)
const SUPABASE_URL = env('SUPABASE_URL')
const SERVICE_KEY = env('SUPABASE_SERVICE_ROLE_KEY')
const SECRET = env('CRON_SECRET') ?? SERVICE_KEY
const BUCKET = 'files'
/** Public URL the browser uses for this function (uploads go here). */
const FUNCTION_URL = env('PUBLIC_FUNCTION_URL') ?? `${SUPABASE_URL}/functions/v1/api`
/** Mutations run one at a time, like Convex's serializable transactions. */
const MUTATION_LOCK = 724100

export const sql = postgres(env('SUPABASE_DB_URL'), { prepare: false, max: 4, idle_timeout: 20, connect_timeout: 15 })

// ---------------------------------------------------------------- registry
const registry = new Map()
for (const [moduleName, mod] of Object.entries(modules)) {
  for (const [name, fn] of Object.entries(mod)) {
    if (fn && fn.__fn) registry.set(`${moduleName}:${name}`, fn)
  }
}

function resolve(ref) {
  const path = typeof ref === 'string' ? ref : getFunctionName(ref)
  const fn = registry.get(path) ?? registry.get(path.replace(/:default$/, ''))
  if (!fn) throw new Error(`Could not find function ${path}`)
  return { path, fn }
}

// ---------------------------------------------------------------- background work
const background = (p) => {
  const guarded = Promise.resolve(p).catch((e) => console.error('background task failed', e))
  // deno-lint-ignore no-undef
  if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(guarded)
  return guarded
}

/** Tells every open browser which tables changed, so their live queries refetch. */
async function broadcast(tables) {
  if (!tables.size) return
  await fetch(`${SUPABASE_URL}/realtime/v1/api/broadcast`, {
    method: 'POST',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ topic: 'db-changes', event: 'changed', payload: { tables: [...tables] }, private: false }] }),
  }).catch((e) => console.error('broadcast failed', e))
}

// ---------------------------------------------------------------- storage
export const storageUrl = (id) => `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${id}`

async function removeObjects(ids) {
  if (!ids.length) return
  await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}`, {
    method: 'DELETE',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefixes: ids }),
  })
}

function signUpload(expires) {
  return createHmac('sha256', SECRET).update(`upload:${expires}`).digest('hex')
}
function uploadUrl() {
  const expires = Date.now() + 60 * 60 * 1000
  return `${FUNCTION_URL}/upload?e=${expires}&s=${signUpload(expires)}`
}

/** Stores a blob: the object goes to Storage, its metadata to `_storage`. */
async function storeBlob(blob, contentType) {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const id = newId()
  const type = contentType || blob.type || 'application/octet-stream'
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${id}`, {
    method: 'POST',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': type },
    body: bytes,
  })
  if (!res.ok) throw new Error(`Storage upload failed: ${res.status} ${await res.text()}`)
  const sha256 = createHash('sha256').update(bytes).digest('base64')
  await sql`insert into documents (_id, tbl, _ct, doc) values (${id}, '_storage', ${newCreationTime()}, ${sql.json({ sha256, size: bytes.length, contentType: type })})`
  return id
}

async function storageExists(q, id) {
  if (typeof id !== 'string') return false
  const [row] = await q`select 1 from documents where _id = ${id} and tbl = '_storage'`
  return !!row
}

// ---------------------------------------------------------------- contexts
function schedulerFor(q, pending) {
  const schedule = async (runAtMs, ref, args) => {
    const { path } = resolve(ref)
    const [job] = await q`insert into scheduled_jobs (fn, args, run_at) values (${path}, ${q.json(args ?? {})}, ${new Date(runAtMs)}) returning id`
    pending.push(runAtMs)
    return String(job.id)
  }
  return {
    runAfter: (ms, ref, args) => schedule(Date.now() + Math.max(0, ms), ref, args),
    runAt: (ts, ref, args) => schedule(ts instanceof Date ? ts.getTime() : ts, ref, args),
    cancel: async (id) => {
      await q`update scheduled_jobs set status = 'cancelled' where id = ${Number(id)} and status = 'pending'`
    },
  }
}

function makeQueryCtx(db) {
  const ctx = {
    db,
    auth: { getUserIdentity: async () => null },
    storage: {
      getUrl: async (id) => ((await storageExists(db.sql, id)) ? storageUrl(id) : null),
      getMetadata: (id) => db.system.get(id),
    },
    runQuery: (ref, args) => callInDb(ref, args, db, 'query'),
  }
  return ctx
}

/** State one mutation transaction collects to act on after commit. */
function makeMutationCtx(db, effects) {
  const ctx = makeQueryCtx(db)
  ctx.storage.generateUploadUrl = async () => uploadUrl()
  ctx.storage.delete = async (id) => {
    if (typeof id !== 'string') return
    db.write('_storage')
    await db.sql`delete from documents where _id = ${id} and tbl = '_storage'`
    effects.deleteFiles.push(id)
  }
  ctx.scheduler = schedulerFor(db.sql, effects.jobs)
  ctx.runMutation = (ref, args) => callInDb(ref, args, db, 'mutation', effects)
  return ctx
}

/** A query/mutation called from inside another one shares its transaction. */
async function callInDb(ref, args, db, maxKind, effects) {
  const { path, fn } = resolve(ref)
  if (fn.kind === 'action') throw new Error(`${path} is an action and can't be called from a ${maxKind}`)
  if (fn.kind === 'mutation' && maxKind === 'query') throw new Error(`${path} is a mutation and can't be called from a query`)
  if (fn.argsJson) validate(fn.argsJson, args ?? {})
  const ctx = fn.kind === 'mutation' ? makeMutationCtx(db, effects) : makeQueryCtx(db)
  return fn.handler(ctx, args ?? {})
}

function makeActionCtx() {
  const jobs = []
  const ctx = {
    auth: { getUserIdentity: async () => null },
    runQuery: (ref, args) => runFunction(ref, args, { from: 'action' }).then((r) => r.value),
    runMutation: (ref, args) => runFunction(ref, args, { from: 'action' }).then((r) => r.value),
    runAction: (ref, args) => runFunction(ref, args, { from: 'action' }).then((r) => r.value),
    scheduler: schedulerFor(sql, jobs),
    storage: {
      getUrl: async (id) => ((await storageExists(sql, id)) ? storageUrl(id) : null),
      generateUploadUrl: async () => uploadUrl(),
      get: async (id) => {
        if (!(await storageExists(sql, id))) return null
        const res = await fetch(storageUrl(id))
        return res.ok ? await res.blob() : null
      },
      store: (blob) => storeBlob(blob),
      delete: async (id) => {
        await sql`delete from documents where _id = ${id} and tbl = '_storage'`
        await removeObjects([id])
      },
    },
  }
  return { ctx, jobs }
}

// ---------------------------------------------------------------- running functions
const REPEATABLE_READ = 'isolation level repeatable read read only'

/**
 * Runs one function by path. `from: 'client'` only allows public functions.
 * Returns `{ value, tables }` — `tables` is what a query read (for live updates).
 */
export async function runFunction(ref, args = {}, { from = 'internal' } = {}) {
  const { path, fn } = resolve(ref)
  if (from === 'client' && fn.visibility !== 'public') throw new Error(`Could not find public function for '${path}'`)
  if (fn.kind === 'http') throw new Error(`${path} is an HTTP action`)
  if (fn.argsJson) validate(fn.argsJson, args)

  if (fn.kind === 'query') {
    let db
    const value = await sql.begin(REPEATABLE_READ, async (tx) => {
      db = new Db(tx, { writable: false })
      return fn.handler(makeQueryCtx(db), args)
    })
    return { value: value ?? null, tables: [...db.readTables] }
  }

  if (fn.kind === 'mutation') {
    const effects = { jobs: [], deleteFiles: [] }
    let db
    const value = await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(${MUTATION_LOCK})`
      db = new Db(tx, { writable: true })
      return fn.handler(makeMutationCtx(db, effects), args)
    })
    // committed — now the side effects
    background(broadcast(db.writeTables))
    if (effects.deleteFiles.length) background(removeObjects(effects.deleteFiles))
    wakeScheduler(effects.jobs)
    return { value: value ?? null, tables: [...db.writeTables] }
  }

  // action
  const { ctx, jobs } = makeActionCtx()
  const value = await fn.handler(ctx, args)
  wakeScheduler(jobs)
  return { value: value ?? null, tables: [] }
}

// ---------------------------------------------------------------- scheduler
/** Jobs due within this window run from this same request (pg_cron covers the rest). */
const INLINE_WINDOW_MS = 110_000

function wakeScheduler(runAts) {
  for (const at of runAts) {
    const wait = at - Date.now()
    if (wait > INLINE_WINDOW_MS) continue
    background(new Promise((r) => setTimeout(r, Math.max(0, wait) + 50)).then(() => runDueJobs()))
  }
}

/** Claims and runs every job whose time has come. Safe to call concurrently. */
export async function runDueJobs(maxMs = 100_000) {
  const started = Date.now()
  let ran = 0
  while (Date.now() - started < maxMs) {
    const [job] = await sql`
      update scheduled_jobs set status = 'running', attempts = attempts + 1
      where id = (
        select id from scheduled_jobs
        where status = 'pending' and run_at <= now()
        order by run_at limit 1
        for update skip locked
      )
      returning id, fn, args`
    if (!job) break
    ran++
    try {
      await runFunction(job.fn, job.args)
      await sql`update scheduled_jobs set status = 'done' where id = ${job.id}`
    } catch (e) {
      console.error('scheduled job failed', job.fn, e)
      await sql`update scheduled_jobs set status = 'failed', error = ${String(e?.stack ?? e)} where id = ${job.id}`
    }
  }
  // Jobs stuck in `running` (the worker died) are retried once after 10 minutes.
  await sql`update scheduled_jobs set status = 'pending' where status = 'running' and attempts < 2 and run_at < now() - interval '10 minutes'`
  // Keep the table small.
  await sql`delete from scheduled_jobs where status in ('done', 'cancelled') and run_at < now() - interval '7 days'`
  return ran
}

// ---------------------------------------------------------------- HTTP entry
export function checkSecret(provided) {
  if (!provided || !SECRET) return false
  const a = Buffer.from(String(provided))
  const b = Buffer.from(SECRET)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function handleUpload(req, url) {
  const e = Number(url.searchParams.get('e'))
  const s = url.searchParams.get('s') ?? ''
  const expected = signUpload(e)
  if (!e || e < Date.now() || s.length !== expected.length || !timingSafeEqual(Buffer.from(s), Buffer.from(expected))) {
    return new Response('Upload URL expired or invalid', { status: 401 })
  }
  const blob = await req.blob()
  if (blob.size > 20 * 1024 * 1024) return new Response('File too large', { status: 413 })
  const storageId = await storeBlob(blob, req.headers.get('content-type'))
  return { storageId }
}
