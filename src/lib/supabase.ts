import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** The community backend, or null when the site was built without VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. */
export const supabase = url && key ? createClient(url, key) : null
