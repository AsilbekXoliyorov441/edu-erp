// Stand-in for `convex/_generated/server`: the same builders, producing plain descriptors that
// `runtime.js` executes on Postgres.
import { v } from 'convex/values'

function make(kind, visibility) {
  return (def) => {
    const { args, handler } = typeof def === 'function' ? { args: undefined, handler: def } : def
    let argsJson = null
    if (args) argsJson = args.isConvexValidator ? args.json : v.object(args).json
    return { __fn: true, kind, visibility, argsJson, handler }
  }
}

export const query = make('query', 'public')
export const internalQuery = make('query', 'internal')
export const mutation = make('mutation', 'public')
export const internalMutation = make('mutation', 'internal')
export const action = make('action', 'public')
export const internalAction = make('action', 'internal')
export const httpAction = (handler) => ({ __fn: true, kind: 'http', visibility: 'internal', handler })
