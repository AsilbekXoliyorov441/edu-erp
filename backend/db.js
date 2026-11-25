// `ctx.db` on top of Postgres. Every Convex document is one row of `documents`
// (`_id`, `tbl`, `_ct` = _creationTime, `doc` = the other fields as jsonb).
import schema from '../convex/schema.js'

const INDEXES = {}
for (const [table, def] of Object.entries(schema.tables)) {
  INDEXES[table] = { by_creation_time: [] }
  for (const { indexDescriptor, fields } of def.indexes) INDEXES[table][indexDescriptor] = fields
}

const ID_ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz'
export function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  let id = ''
  for (const b of bytes) id += ID_ALPHABET[b & 31]
  return id
}

let lastCt = 0
export function newCreationTime() {
  lastCt = Math.max(Date.now(), lastCt + 0.001)
  return lastCt
}

const fieldSql = (f) => {
  if (f === '_creationTime') return '_ct'
  if (f === '_id') return '_id'
  return `(doc->'${f.replace(/'/g, "''")}')`
}

export function toDoc(row) {
  if (!row) return null
  return { _id: row._id, _creationTime: row._ct, ...row.doc }
}

/** Fields of a document without undefined values / system fields, ready for jsonb. */
function clean(value) {
  const out = {}
  for (const [k, v] of Object.entries(value)) {
    if (v === undefined || k === '_id' || k === '_creationTime') continue
    out[k] = v
  }
  return out
}

// ---- filter expressions (`.filter((q) => q.eq(q.field('x'), 1))`) evaluated in JS ----
const FIELD = Symbol('field')
function getPath(doc, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), doc)
}
function cmp(a, b) {
  if (a === b) return 0
  if (a === undefined) return -1
  if (b === undefined) return 1
  if (a === null) return -1
  if (b === null) return 1
  return a < b ? -1 : a > b ? 1 : 0
}
const deepEq = (a, b) => JSON.stringify(a) === JSON.stringify(b)
function makeFilterBuilder(doc) {
  const val = (x) => (x && x[FIELD] !== undefined ? getPath(doc, x[FIELD]) : x)
  return {
    field: (path) => ({ [FIELD]: path }),
    eq: (a, b) => deepEq(val(a), val(b)),
    neq: (a, b) => !deepEq(val(a), val(b)),
    lt: (a, b) => cmp(val(a), val(b)) < 0,
    lte: (a, b) => cmp(val(a), val(b)) <= 0,
    gt: (a, b) => cmp(val(a), val(b)) > 0,
    gte: (a, b) => cmp(val(a), val(b)) >= 0,
    and: (...xs) => xs.every((x) => val(x)),
    or: (...xs) => xs.some((x) => val(x)),
    not: (x) => !val(x),
    add: (a, b) => val(a) + val(b),
    sub: (a, b) => val(a) - val(b),
    mul: (a, b) => val(a) * val(b),
    div: (a, b) => val(a) / val(b),
    mod: (a, b) => val(a) % val(b),
    neg: (a) => -val(a),
  }
}

class Query {
  constructor(db, table) {
    this.db = db
    this.table = table
    this.indexFields = []
    this.eqs = []
    this.lower = null
    this.upper = null
    this.ord = 'asc'
    this.filters = []
  }

  withIndex(name, build) {
    const fields = INDEXES[this.table]?.[name]
    if (!fields) throw new Error(`Index ${this.table}.${name} not found`)
    this.indexFields = fields
    if (build) {
      const self = this
      const b = {
        eq(field, value) {
          self.eqs.push([field, value])
          return b
        },
        gt(field, value) {
          self.lower = [field, '>', value]
          return b
        },
        gte(field, value) {
          self.lower = [field, '>=', value]
          return b
        },
        lt(field, value) {
          self.upper = [field, '<', value]
          return b
        },
        lte(field, value) {
          self.upper = [field, '<=', value]
          return b
        },
      }
      build(b)
    }
    return this
  }

  order(o) {
    this.ord = o === 'desc' ? 'desc' : 'asc'
    return this
  }

  filter(fn) {
    this.filters.push(fn)
    return this
  }

  _sql(limit, offset) {
    const params = [this.table]
    const where = ['tbl = $1']
    const p = (v, json = true) => {
      params.push(json ? JSON.stringify(v) : v)
      return `$${params.length}${json ? '::text::jsonb' : ''}`
    }
    const bound = (field, op, value) => {
      if (field === '_creationTime') return `_ct ${op} ${p(value, false)}`
      if (field === '_id') return `_id ${op} ${p(value, false)}`
      return `${fieldSql(field)} ${op} ${p(value)}`
    }
    for (const [field, value] of this.eqs) {
      if (value === undefined) where.push(`${fieldSql(field)} is null`)
      else where.push(bound(field, '=', value))
    }
    if (this.lower) where.push(bound(...this.lower))
    if (this.upper) where.push(bound(...this.upper))
    const dir = this.ord === 'desc' ? 'desc' : 'asc'
    const orderBy = [...this.indexFields.map((f) => `${fieldSql(f)} ${dir}`), `_ct ${dir}`].join(', ')
    let text = `select _id, _ct, doc from documents where ${where.join(' and ')} order by ${orderBy}`
    if (limit != null) text += ` limit ${Number(limit)}`
    if (offset) text += ` offset ${Number(offset)}`
    return [text, params]
  }

  async _run(limit, offset) {
    this.db.read(this.table)
    const canLimit = this.filters.length === 0
    const [text, params] = this._sql(canLimit ? limit : null, canLimit ? offset : 0)
    let docs = (await this.db.sql.unsafe(text, params)).map(toDoc)
    if (!canLimit) {
      docs = docs.filter((d) => this.filters.every((f) => f(makeFilterBuilder(d))))
      if (offset) docs = docs.slice(offset)
      if (limit != null) docs = docs.slice(0, limit)
    }
    return docs
  }

  collect() {
    return this._run(null)
  }
  take(n) {
    return this._run(n)
  }
  async first() {
    return (await this._run(1))[0] ?? null
  }
  async unique() {
    const docs = await this._run(2)
    if (docs.length > 1) throw new Error(`unique() query on ${this.table} returned more than one result`)
    return docs[0] ?? null
  }
  async paginate({ cursor, numItems }) {
    const offset = cursor ? Number(cursor) : 0
    const page = await this._run(numItems + 1, offset)
    const isDone = page.length <= numItems
    return {
      page: page.slice(0, numItems),
      isDone,
      continueCursor: isDone ? String(offset + page.length) : String(offset + numItems),
    }
  }
  async *[Symbol.asyncIterator]() {
    for (const d of await this.collect()) yield d
  }
}

/** One `ctx.db`. `sql` is a postgres.js connection or transaction; `writable` = mutation. */
export class Db {
  constructor(sql, { writable }) {
    this.sql = sql
    this.writable = writable
    this.readTables = new Set()
    this.writeTables = new Set()
    this.system = {
      get: async (id) => {
        if (typeof id !== 'string') return null
        this.read('_storage')
        const [row] = await this.sql`select _id, _ct, doc from documents where _id = ${id} and tbl = '_storage'`
        return toDoc(row)
      },
      query: (table) => new Query(this, table),
    }
  }

  read(table) {
    this.readTables.add(table)
  }
  write(table) {
    if (!this.writable) throw new Error('This function is read-only (query): it cannot write to the database')
    this.writeTables.add(table)
  }

  query(table) {
    return new Query(this, table)
  }

  async get(id) {
    if (typeof id !== 'string') return null
    const [row] = await this.sql`select _id, tbl, _ct, doc from documents where _id = ${id} and tbl <> '_storage'`
    if (row) this.read(row.tbl)
    return toDoc(row)
  }

  async normalizeId(table, id) {
    if (typeof id !== 'string') return null
    this.read(table)
    const [row] = await this.sql`select 1 from documents where _id = ${id} and tbl = ${table}`
    return row ? id : null
  }

  async insert(table, value) {
    this.write(table)
    const id = newId()
    await this.sql`insert into documents (_id, tbl, _ct, doc) values (${id}, ${table}, ${newCreationTime()}, ${this.sql.json(clean(value))})`
    return id
  }

  async _load(id) {
    const [row] = await this.sql`select tbl, doc from documents where _id = ${id} for update`
    if (!row) throw new Error(`Document ${id} does not exist`)
    this.write(row.tbl)
    return row
  }

  async patch(id, value) {
    const row = await this._load(id)
    const doc = { ...row.doc }
    for (const [k, v] of Object.entries(value)) {
      if (k === '_id' || k === '_creationTime') continue
      if (v === undefined) delete doc[k]
      else doc[k] = v
    }
    await this.sql`update documents set doc = ${this.sql.json(doc)} where _id = ${id}`
  }

  async replace(id, value) {
    await this._load(id)
    await this.sql`update documents set doc = ${this.sql.json(clean(value))} where _id = ${id}`
  }

  async delete(id) {
    await this._load(id)
    await this.sql`delete from documents where _id = ${id}`
  }
}
