// Loads a `npx convex export --include-file-storage` snapshot (unzipped) into Supabase:
//   - every document -> public.documents (same _id and _creationTime, so all references hold)
//   - every stored file -> Storage bucket `files`, object name = its storage _id
//   - old Convex file URLs saved inside documents (e.g. students.avatar) -> new Storage URLs
//
// Usage:
//   DB_URL=postgres://... SUPABASE_URL=https://<ref>.supabase.co SERVICE_KEY=... \
//   node scripts/import-convex-export.mjs <export-dir> [--skip-files] [--wipe]
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import path from 'node:path'
import postgres from 'postgres'

const dir = process.argv[2]
const skipFiles = process.argv.includes('--skip-files')
const wipe = process.argv.includes('--wipe')
const { DB_URL, SUPABASE_URL, SERVICE_KEY } = process.env
if (!dir || !DB_URL || !SUPABASE_URL) {
  console.error('need <export-dir>, DB_URL, SUPABASE_URL (and SERVICE_KEY for files)')
  process.exit(1)
}
const BUCKET = 'files'
const publicUrl = (id) => `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${id}`

const readJsonl = (file) =>
  existsSync(file)
    ? readFileSync(file, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l))
    : []

// ---- storage metadata and the URL rewrite map
const storageDocs = readJsonl(path.join(dir, '_storage/documents.jsonl'))
const urlMap = new Map(storageDocs.map((s) => [s.internalId, publicUrl(s._id)]))
const OLD_URL = /https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.convex\.cloud\/api\/storage\/([0-9a-f-]{36})/g
let rewritten = 0
let unknownUrls = 0
function rewrite(value) {
  if (typeof value === 'string') {
    return value.replace(OLD_URL, (m, uuid) => {
      const u = urlMap.get(uuid)
      if (!u) {
        unknownUrls++
        return m
      }
      rewritten++
      return u
    })
  }
  if (Array.isArray(value)) return value.map(rewrite)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, rewrite(v)]))
  return value
}

const sql = postgres(DB_URL, { prepare: false, max: 2 })

if (wipe) {
  await sql`truncate documents`
  await sql`truncate scheduled_jobs`
}

const rows = []
for (const table of readdirSync(dir)) {
  if (table.startsWith('_') && table !== '_storage') continue
  const docs = readJsonl(path.join(dir, table, 'documents.jsonl'))
  for (const d of docs) {
    const { _id, _creationTime, ...fields } = d
    if (table === '_storage') delete fields.internalId
    rows.push({ _id, tbl: table, _ct: _creationTime, doc: table === '_storage' ? fields : rewrite(fields) })
  }
  console.log(table.padEnd(22), docs.length)
}

for (let i = 0; i < rows.length; i += 500) {
  const chunk = rows.slice(i, i + 500).map((r) => ({ ...r, doc: sql.json(r.doc) }))
  await sql`insert into documents ${sql(chunk, '_id', 'tbl', '_ct', 'doc')} on conflict (_id) do update set tbl = excluded.tbl, _ct = excluded._ct, doc = excluded.doc`
}
console.log(`documents: ${rows.length}, file URLs rewritten: ${rewritten}, unknown file URLs: ${unknownUrls}`)

if (!skipFiles) {
  if (!SERVICE_KEY) throw new Error('SERVICE_KEY required to upload files')
  const headers = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` }
  await fetch(`${SUPABASE_URL}/storage/v1/bucket`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true }),
  })
  const onDisk = readdirSync(path.join(dir, '_storage')).filter((f) => f !== 'documents.jsonl')
  let uploaded = 0
  for (const s of storageDocs) {
    const file = onDisk.find((f) => f.split('.')[0] === s._id)
    if (!file) {
      console.warn('missing file for', s._id)
      continue
    }
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${s._id}`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': s.contentType || 'application/octet-stream', 'x-upsert': 'true' },
      body: readFileSync(path.join(dir, '_storage', file)),
    })
    if (!res.ok) console.warn('upload failed', s._id, res.status, await res.text())
    else uploaded++
  }
  console.log(`files uploaded: ${uploaded}/${storageDocs.length}`)
}

const [{ count }] = await sql`select count(*)::int as count from documents`
console.log('documents in database:', count)
await sql.end()
