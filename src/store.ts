import { create } from 'zustand'
import type { Session } from '@supabase/supabase-js'
import type { UserProfile } from './types'
import { supabase } from './lib/supabase'
import { ensureProfile, updateProfile, awardXp as awardXpApi } from './lib/api'
import { getDueCount } from './lib/srs'

export interface XpToast {
  amount: number
  streak: number
  streakIncremented: boolean
  id: number
}

interface AppState {
  session: Session | null
  profile: UserProfile | null
  dueCount: number
  loading: boolean
  xpToast: XpToast | null
  init: () => Promise<void>
  loadProfile: () => Promise<void>
  signOut: () => Promise<void>
  patchProfile: (patch: Partial<UserProfile>) => Promise<void>
  refreshDue: () => Promise<void>
  awardXp: (amount: number, countsForStreak?: boolean) => Promise<void>
  clearXpToast: () => void
}

let subscribed = false

let toastSeq = 0

export const useApp = create<AppState>((set, get) => ({
  session: null,
  profile: null,
  dueCount: 0,
  loading: true,
  xpToast: null,

  init: async () => {
    set({ loading: true })
    const { data } = await supabase.auth.getSession()
    set({ session: data.session })
    if (data.session) await get().loadProfile()
    set({ loading: false })

    // React to sign-in / sign-out exactly once.
    if (!subscribed) {
      subscribed = true
      supabase.auth.onAuthStateChange(async (_event, session) => {
        set({ session })
        if (session) {
          await get().loadProfile()
        } else {
          set({ profile: null, dueCount: 0 })
        }
      })
    }
  },

  loadProfile: async () => {
    try {
      const profile = await ensureProfile()
      let dueCount = 0
      try {
        dueCount = await getDueCount()
      } catch {
        /* empty for a brand-new user */
      }
      set({ profile, dueCount })
    } catch {
      /* no session yet */
    }
  },

  signOut: async () => {
    await supabase.auth.signOut()
    set({ session: null, profile: null, dueCount: 0 })
  },

  patchProfile: async (patch) => {
    const profile = await updateProfile(patch)
    set({ profile })
  },

  refreshDue: async () => {
    try {
      set({ dueCount: await getDueCount() })
    } catch {
      /* noop */
    }
  },

  awardXp: async (amount, countsForStreak = true) => {
    try {
      const res = await awardXpApi(amount, countsForStreak)
      if (!res) return
      const { profile } = get()
      if (profile) {
        set({ profile: { ...profile, xp: res.xp, streak_count: res.streak_count } })
      }
      set({
        xpToast: {
          amount: Math.round(amount),
          streak: res.streak_count,
          streakIncremented: res.streak_incremented,
          id: ++toastSeq,
        },
      })
    } catch {
      /* XP is best-effort — never block the learning flow */
    }
  },

  clearXpToast: () => set({ xpToast: null }),
}))
