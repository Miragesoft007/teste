import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { api, ApiError, type User } from './api';

const TOKEN_KEY = 'maijia.token';

interface SessionValue {
  user: User | null;
  token: string | null;
  /** Vrai tant que le jeton stocké n'a pas été vérifié au démarrage. */
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName?: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const stored = await AsyncStorage.getItem(TOKEN_KEY);
      if (!stored) {
        if (!cancelled) setLoading(false);
        return;
      }
      try {
        const { user: me } = await api.me(stored);
        if (cancelled) return;
        setToken(stored);
        setUser(me);
      } catch (error) {
        // Jeton expiré ou révoqué : on le jette. Une panne réseau, en revanche,
        // ne doit pas déconnecter — l'utilisateur retrouvera sa session.
        if (error instanceof ApiError && error.status === 401) {
          await AsyncStorage.removeItem(TOKEN_KEY);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const adopt = useCallback(async (next: { token: string; user: User }) => {
    await AsyncStorage.setItem(TOKEN_KEY, next.token);
    setToken(next.token);
    setUser(next.user);
  }, []);

  const value = useMemo<SessionValue>(
    () => ({
      user,
      token,
      loading,
      signIn: async (email, password) => adopt(await api.login(email, password)),
      signUp: async (email, password, displayName) =>
        adopt(await api.register(email, password, displayName)),
      signOut: async () => {
        await AsyncStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
      },
      refresh: async () => {
        if (!token) return;
        const { user: me } = await api.me(token);
        setUser(me);
      },
    }),
    [adopt, loading, token, user],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession doit être utilisé dans un SessionProvider');
  return ctx;
}
