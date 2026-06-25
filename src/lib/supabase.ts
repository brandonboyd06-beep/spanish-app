import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

if (!url || !anonKey) {
  // Fail loud in dev so a missing .env is obvious.
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY')
}

// All app tables live in the isolated `spanish_app` schema.
export const supabase = createClient(url, anonKey, {
  db: { schema: 'spanish_app' },
  auth: { persistSession: true, autoRefreshToken: true },
})

/** Invoke an Edge Function with the current user's JWT attached. */
export async function callFn<T = unknown>(name: string, body: unknown): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, {
    body: body as Record<string, unknown>,
  })
  if (error) throw error
  return data as T
}
