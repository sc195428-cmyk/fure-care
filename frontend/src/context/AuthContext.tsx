import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, clearToken, getToken, setToken } from "@/src/api";

type User = { id: string; email: string; name: string; role?: string };

type AuthCtx = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const t = await getToken();
      if (t) {
        try {
          const me = await api.me();
          setUser(me);
        } catch {
          await clearToken();
        }
      }
      setLoading(false);
    })();
  }, []);

  const signIn = async (email: string, password: string) => {
    const r = await api.login({ email, password });
    await setToken(r.token);
    setUser(r.user);
    // seed for existing accounts silently (idempotent-ish for global data)
    try { await api.seed(); } catch {}
  };

  const signUp = async (name: string, email: string, password: string) => {
    const r = await api.register({ name, email, password });
    await setToken(r.token);
    setUser(r.user);
    try { await api.seed(); } catch {}
  };

  const signOut = async () => {
    await clearToken();
    setUser(null);
  };

  const value = useMemo(() => ({ user, loading, signIn, signUp, signOut }), [user, loading]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth outside provider");
  return c;
}
