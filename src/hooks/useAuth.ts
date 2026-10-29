import { useAuthStore } from '../store/useAuthStore';

export function useAuth() {
    const session = useAuthStore(state => state.session);
    const user = useAuthStore(state => state.user);
    const isGuest = useAuthStore(state => state.isGuest);
    const loading = useAuthStore(state => state.loading);
    const signOut = useAuthStore(state => state.signOut);
    const setGuest = useAuthStore(state => state.setGuest);

    return { session, user, isGuest, loading, signOut, setGuest, isAuthenticated: !!session };
}
