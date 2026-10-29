import { create } from 'zustand';
import { Session, User } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../api/supabase';
import { signOutAndClearUserData } from '../services/auth-session';

interface AuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  initialized: boolean;
  isGuest: boolean;
  setGuest: (isGuest: boolean) => Promise<void>;
  initializeAuth: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  loading: true,
  initialized: false,
  isGuest: false,

  setGuest: async (isGuest: boolean) => {
    if (isGuest) {
      await AsyncStorage.setItem('is_guest', 'true');
    } else {
      await AsyncStorage.removeItem('is_guest');
    }
    set({ isGuest });
  },

  initializeAuth: async () => {
    if (get().initialized) return;

    // Set initialized flag first to prevent double-init
    set({ initialized: true });

    // Check stored guest flag
    const isGuestStored = await AsyncStorage.getItem('is_guest');
    const isGuest = isGuestStored === 'true';

    // Get initial session
    supabase.auth.getSession()
      .then(async ({ data: { session }, error }) => {
        if (error) {
          await signOutAndClearUserData();
          set({ session: null, user: null, isGuest, loading: false });
          return;
        }
        set({
          session,
          user: session?.user ?? null,
          isGuest: session?.user ? false : isGuest,
          loading: false,
        });
      })
      .catch(async () => {
        await signOutAndClearUserData();
        set({ session: null, user: null, isGuest, loading: false });
      });

    // Single global auth listener — manages all auth events including SIGNED_OUT.
    // Navigation on SIGNED_OUT is handled reactively in _layout.tsx via user state change.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      let currentGuest = get().isGuest;
      if (session) {
        currentGuest = false;
        await AsyncStorage.removeItem('is_guest').catch(() => {});
      } else {
        const stored = await AsyncStorage.getItem('is_guest');
        currentGuest = stored === 'true';
      }
      set({
        session,
        user: session?.user ?? null,
        isGuest: currentGuest,
        loading: false,
      });
    });

    // Store the unsubscribe so it lives for the lifetime of the app (singleton store)
    // We do NOT return it here since create() doesn't support cleanup,
    // but attaching to window object ensures GC doesn't collect it prematurely.
    (globalThis as any).__authStoreSubscription = subscription;
  },

  signOut: async () => {
    await signOutAndClearUserData();
    await AsyncStorage.removeItem('is_guest');
    set({ session: null, user: null, isGuest: false, loading: false });
  },
}));
