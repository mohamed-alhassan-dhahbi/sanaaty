import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, apiRequest } from '@/lib/api';
import {
  clearStoredSession,
  loadStoredSession,
  saveStoredSession,
} from '@/lib/session-storage';
import type { AuthResponse, SessionUser, UserProfile } from '@/lib/types';

interface SessionContextValue {
  token: string | null;
  user: SessionUser | null;
  ready: boolean;
  login: (identifier: string, password: string) => Promise<SessionUser>;
  logout: () => Promise<void>;
  updateUser: (user: SessionUser) => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const stored = await loadStoredSession();
      if (cancelled) {
        return;
      }
      if (!stored) {
        setReady(true);
        return;
      }

      setToken(stored.token);
      setUser(stored.user);

      try {
        const profile = await apiRequest<UserProfile>('/api/users/me', {
          token: stored.token,
        });
        if (cancelled) {
          return;
        }
        const merged: SessionUser = {
          id: profile.id,
          firstName: profile.firstName,
          lastName: profile.lastName,
          role: stored.user.role,
        };
        setUser(merged);
        await saveStoredSession({ token: stored.token, user: merged });
      } catch (error) {
        if (cancelled) {
          return;
        }
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          await clearStoredSession();
          setToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setReady(true);
        }
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const auth = await apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: { identifier: identifier.trim(), password },
      timeoutMs: 15000,
      errorMessages: {
        401: 'Identifiants incorrects ou compte non vérifié.',
        403: 'Ce compte n’est pas autorisé à se connecter.',
      },
    });
    const nextUser: SessionUser = {
      id: auth.id,
      firstName: auth.firstName,
      lastName: auth.lastName,
      role: auth.role,
    };
    setToken(auth.accessToken);
    setUser(nextUser);
    await saveStoredSession({ token: auth.accessToken, user: nextUser });
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    setToken(null);
    setUser(null);
    await clearStoredSession();
  }, []);

  const updateUser = useCallback(
    async (nextUser: SessionUser) => {
      setUser(nextUser);
      if (token) {
        await saveStoredSession({ token, user: nextUser });
      }
    },
    [token],
  );

  const value = useMemo<SessionContextValue>(
    () => ({ token, user, ready, login, logout, updateUser }),
    [token, user, ready, login, logout, updateUser],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession doit être utilisé dans SessionProvider.');
  }
  return context;
}
