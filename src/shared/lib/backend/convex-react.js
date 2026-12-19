// Drop-in replacement for `convex/react`, talking to the Supabase `api` edge function.
// Vite aliases `convex/react` here, so components keep their `useQuery` / `useMutation` /
// `useAction` calls unchanged.
//
// Live queries: each query result says which tables it read. When a mutation commits, the
// server broadcasts the tables it wrote over Supabase Realtime; every open query that read one
// of them is refetched — the same "always up to date" behaviour Convex gave.
import { createContext, createElement, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { getFunctionName } from 'convex/server'
import { ConvexError } from 'convex/values'
// Only the realtime part of Supabase is needed here (the full client is ~4× bigger).
import { RealtimeClient } from '@supabase/realtime-js'

const SKIP = 'skip'
const stableArgs = (args) => JSON.stringify(args ?? {}, (k, v) => (v === undefined ? null : v))
const keyOf = (path, args) => `${path}|${stableArgs(args)}`

function toError(body) {
  if ('errorData' in body) {
    const err = new ConvexError(body.errorData)
    err.message = body.errorMessage
    return err
  }
  return new Error(body.errorMessage || 'Server Error')
}

export class ConvexReactClient {
  constructor(supabaseUrl, { anonKey, functionUrl } = {}) {
    this.url = (functionUrl ?? `${supabaseUrl}/functions/v1/api`).replace(/\/+$/, '')
    this.anonKey = anonKey
    this.entries = new Map()
    this.state = { hasEverConnected: false, isWebSocketConnected: false }
    this.stateListeners = new Set()
    this.recentLocalWrites = []
    this.pendingTables = new Set()
    this.flushTimer = null

    if (supabaseUrl && anonKey && typeof window !== 'undefined') {
      this.realtime = new RealtimeClient(`${supabaseUrl.replace(/^http/, 'ws').replace(/\/+$/, '')}/realtime/v1`, { params: { apikey: anonKey } })
      this.realtime.setAuth(anonKey)
      this.realtime
        .channel('db-changes')
        .on('broadcast', { event: 'changed' }, ({ payload }) => this._onRemoteChange(payload?.tables ?? []))
        .subscribe((status) => {
          const up = status === 'SUBSCRIBED'
          const wasUp = this.state.isWebSocketConnected
          this._setState({ isWebSocketConnected: up })
          // Reconnected after a drop: we may have missed changes.
          if (up && !wasUp && this.everSubscribed) this._refetchAll()
          if (up) this.everSubscribed = true
        })
      // Safety net while the realtime connection is down, and when the tab comes back.
      setInterval(() => {
        if (!this.state.isWebSocketConnected && document.visibilityState === 'visible') this._refetchAll()
      }, 15000)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') this._refetchAll()
      })
    }
  }

  // ------------------------------------------------------------ transport
  async _call(kind, ref, args) {
    const path = typeof ref === 'string' ? ref : getFunctionName(ref)
    const headers = { 'Content-Type': 'application/json' }
    if (this.anonKey) {
      headers.apikey = this.anonKey
      headers.Authorization = `Bearer ${this.anonKey}`
    }
    const res = await fetch(`${this.url}/api/${kind}`, { method: 'POST', headers, body: JSON.stringify({ path, args: args ?? {} }) })
    let body
    try {
      body = await res.json()
    } catch {
      throw new Error(`Server error (${res.status})`)
    }
    if (!this.state.hasEverConnected) this._setState({ hasEverConnected: true })
    if (body.status !== 'success') throw toError(body)
    return body
  }

  async query(ref, args) {
    return (await this._call('query', ref, args)).value
  }

  async mutation(ref, args) {
    const { value, tables } = await this._call('mutation', ref, args)
    this._onLocalWrite(tables ?? [])
    return value
  }

  async action(ref, args) {
    const { value } = await this._call('action', ref, args)
    // Actions write through internal mutations; their broadcast refreshes the views.
    return value
  }

  // ------------------------------------------------------------ live queries
  _entry(path, args) {
    const key = keyOf(path, args)
    let e = this.entries.get(key)
    if (!e) {
      e = { key, path, args, value: undefined, error: undefined, loaded: false, tables: null, listeners: new Set(), seq: 0, inflight: null, again: false }
      this.entries.set(key, e)
    }
    return e
  }

  _fetch(e) {
    if (e.inflight) {
      e.again = true
      return e.inflight
    }
    const seq = ++e.seq
    e.inflight = this._call('query', e.path, e.args)
      .then(
        ({ value, tables }) => {
          if (seq !== e.seq) return
          e.value = value
          e.error = undefined
          e.loaded = true
          e.tables = new Set(tables ?? [])
        },
        (err) => {
          if (seq !== e.seq) return
          // Network blips keep the last good value; real query errors surface.
          if (e.loaded && !(err instanceof ConvexError) && /fetch|network|Server error/i.test(err.message)) return
          e.error = err
          e.loaded = true
        },
      )
      .finally(() => {
        e.inflight = null
        e.listeners.forEach((l) => l())
        if (e.again) {
          e.again = false
          this._fetch(e)
        }
      })
    return e.inflight
  }

  subscribe(path, args, listener) {
    const e = this._entry(path, args)
    e.listeners.add(listener)
    clearTimeout(e.dropTimer)
    if (!e.loaded && !e.inflight) this._fetch(e)
    return () => {
      e.listeners.delete(listener)
      if (e.listeners.size === 0) {
        // Keep the result briefly so quick remounts (route changes) render instantly.
        e.dropTimer = setTimeout(() => {
          if (e.listeners.size === 0) this.entries.delete(e.key)
        }, 30000)
      }
    }
  }

  _invalidate(tables) {
    for (const e of this.entries.values()) {
      if (e.listeners.size === 0) {
        if (!e.tables || tables.some((t) => e.tables.has(t))) e.loaded = false
        continue
      }
      if (!e.tables || tables.some((t) => e.tables.has(t))) this._fetch(e)
    }
  }

  _onLocalWrite(tables) {
    if (!tables.length) return
    this.recentLocalWrites.push({ at: Date.now(), tables: new Set(tables) })
    this._invalidate(tables)
  }

  _onRemoteChange(tables) {
    const now = Date.now()
    this.recentLocalWrites = this.recentLocalWrites.filter((w) => now - w.at < 1500)
    // Our own mutation already refreshed these a moment ago.
    const fresh = tables.filter((t) => !this.recentLocalWrites.some((w) => w.tables.has(t)))
    fresh.forEach((t) => this.pendingTables.add(t))
    if (this.flushTimer) return
    // Coalesce bursts (a game round writes many rows at once) into one refetch.
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null
      const t = [...this.pendingTables]
      this.pendingTables.clear()
      if (t.length) this._invalidate(t)
    }, 120)
  }

  _refetchAll() {
    for (const e of this.entries.values()) {
      if (e.listeners.size) this._fetch(e)
      else e.loaded = false
    }
  }

  watchQuery(ref, args) {
    const path = getFunctionName(ref)
    const e = this._entry(path, args)
    return {
      onUpdate: (cb) => this.subscribe(path, args, cb),
      localQueryResult: () => {
        if (e.error) throw e.error
        return e.value
      },
    }
  }

  // ------------------------------------------------------------ connection state
  connectionState() {
    return { ...this.state }
  }
  subscribeToConnectionState(cb) {
    const l = () => cb(this.connectionState())
    this.stateListeners.add(l)
    return () => this.stateListeners.delete(l)
  }
  _setState(patch) {
    this.state = { ...this.state, ...patch }
    this.stateListeners.forEach((l) => l())
  }
}

// ---------------------------------------------------------------- React bindings
const ClientContext = createContext(null)

export function ConvexProvider({ client, children }) {
  return createElement(ClientContext.Provider, { value: client }, children)
}

export function useConvex() {
  const client = useContext(ClientContext)
  if (!client) throw new Error('useConvex must be used inside <ConvexProvider>')
  return client
}

export function useQuery(ref, ...rest) {
  const client = useConvex()
  const args = rest[0]
  const skip = args === SKIP
  const path = skip ? null : getFunctionName(ref)
  const argsKey = skip ? null : stableArgs(args)
  const [, force] = useState(0)
  const argsRef = useRef(args)
  argsRef.current = args

  useEffect(() => {
    if (skip) return
    return client.subscribe(path, argsRef.current ?? {}, () => force((n) => n + 1))
  }, [client, skip, path, argsKey])

  if (skip) return undefined
  const e = client.entries.get(keyOf(path, args ?? {}))
  if (!e || !e.loaded) return e?.value
  if (e.error) throw e.error
  return e.value
}

export function useMutation(ref) {
  const client = useConvex()
  const path = getFunctionName(ref)
  return useMemo(() => {
    const fn = (args) => client.mutation(path, args)
    fn.withOptimisticUpdate = () => fn
    return fn
  }, [client, path])
}

export function useAction(ref) {
  const client = useConvex()
  const path = getFunctionName(ref)
  return useCallback((args) => client.action(path, args), [client, path])
}

export function useConvexConnectionState() {
  const client = useConvex()
  const [state, setState] = useState(() => client.connectionState())
  useEffect(() => client.subscribeToConnectionState(setState), [client])
  return state
}
