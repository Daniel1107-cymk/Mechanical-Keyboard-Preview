import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export type Provider = 'github' | 'google'

/** The signed-in session, or null. Updates when the person signs in or out. */
export function useSession(): Session | null {
  const [session, setSession] = useState<Session | null>(null)
  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}

/** Sends the person to the provider, then back to this same page. */
export const signIn = (provider: Provider) =>
  supabase?.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.href } })

export const signOut = () => supabase?.auth.signOut()
