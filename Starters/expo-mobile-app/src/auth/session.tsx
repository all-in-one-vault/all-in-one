import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { setCachedToken } from '@/api/client';
import { queryClient } from '@/lib/query-client';
import { KEYS, secureStorage } from '@/lib/secure-storage';

type Session = {
  token: string | null;
  isLoading: boolean;
  signIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    secureStorage
      .get(KEYS.authToken)
      .then((stored) => {
        if (!alive) return;
        setCachedToken(stored);
        setToken(stored);
      })
      .catch(() => {
        // Keychain unavailable (rare): treat as signed out.
      })
      .finally(() => {
        if (alive) setIsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const signIn = useCallback(async (newToken: string) => {
    await secureStorage.set(KEYS.authToken, newToken);
    setCachedToken(newToken);
    setToken(newToken);
  }, []);

  const signOut = useCallback(async () => {
    await secureStorage.remove(KEYS.authToken);
    setCachedToken(null);
    setToken(null);
    queryClient.clear(); // drop the previous user's cached data
  }, []);

  const value = useMemo<Session>(() => ({ token, isLoading, signIn, signOut }), [token, isLoading, signIn, signOut]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession must be used inside <SessionProvider>');
  return session;
}
