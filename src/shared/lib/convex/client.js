import { ConvexReactClient } from 'convex/react'

/** The backend is the Supabase `api` edge function (see backend/ and supabase/). `convex/react`
 * is aliased to `src/shared/lib/backend/convex-react.js` in vite.config.js, so the rest of the
 * app keeps using the familiar `useQuery` / `useMutation` API. */
export const convexClient = new ConvexReactClient(import.meta.env.VITE_SUPABASE_URL, {
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
  functionUrl: import.meta.env.VITE_API_URL || undefined,
})
