// Checks function arguments against Convex validators (their `.json` form), the way the
// Convex server did before calling a handler: wrong types and unknown fields are rejected.

function fail(path, msg) {
  throw new Error(`ArgumentValidationError: ${path || 'args'}: ${msg}`)
}

function isPlainObject(x) {
  return x !== null && typeof x === 'object' && !Array.isArray(x)
}

export function validate(t, value, path = '') {
  switch (t.type) {
    case 'any':
      return
    case 'null':
      if (value !== null) fail(path, 'expected null')
      return
    case 'string':
    case 'id':
      if (typeof value !== 'string') fail(path, `expected ${t.type === 'id' ? `Id<${t.tableName}>` : 'string'}`)
      return
    case 'number':
    case 'float64':
      if (typeof value !== 'number') fail(path, 'expected number')
      return
    case 'bigint':
    case 'int64':
      if (typeof value !== 'bigint' && !Number.isInteger(value)) fail(path, 'expected int64')
      return
    case 'boolean':
      if (typeof value !== 'boolean') fail(path, 'expected boolean')
      return
    case 'literal':
      if (value !== t.value) fail(path, `expected ${JSON.stringify(t.value)}`)
      return
    case 'array':
      if (!Array.isArray(value)) fail(path, 'expected array')
      value.forEach((item, i) => validate(t.value, item, `${path}[${i}]`))
      return
    case 'record':
      if (!isPlainObject(value)) fail(path, 'expected object')
      for (const [k, item] of Object.entries(value)) {
        validate(t.keys, k, `${path}.${k}`)
        validate(t.values.fieldType, item, `${path}.${k}`)
      }
      return
    case 'object': {
      if (!isPlainObject(value)) fail(path, 'expected object')
      for (const [k, f] of Object.entries(t.value)) {
        if (value[k] === undefined) {
          if (!f.optional) fail(`${path}.${k}`, 'missing required field')
        } else validate(f.fieldType, value[k], `${path}.${k}`)
      }
      for (const k of Object.keys(value)) {
        if (!(k in t.value) && value[k] !== undefined) fail(`${path}.${k}`, 'unexpected field')
      }
      return
    }
    case 'union': {
      for (const member of t.value) {
        try {
          validate(member, value, path)
          return
        } catch {
          /* try the next member */
        }
      }
      fail(path, 'value matches no member of the union')
      return
    }
    default:
      return
  }
}
