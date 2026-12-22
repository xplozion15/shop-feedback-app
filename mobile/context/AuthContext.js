import { createContext, useContext, useEffect, useMemo, useState } from "react";

import { apiRequest } from "../lib/api";
import {
  getStoredToken,
  removeStoredToken,
  storeToken,
} from "../lib/auth-storage";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState({
    ready: false,
    token: null,
    employee: null,
  });

  useEffect(() => {
    async function restoreSession() {
      const token = await getStoredToken();

      if (!token) {
        setSession({ ready: true, token: null, employee: null });
        return;
      }

      try {
        const { employee } = await apiRequest("/auth/me", { token });
        setSession({ ready: true, token, employee });
      } catch {
        await removeStoredToken();
        setSession({ ready: true, token: null, employee: null });
      }
    }

    restoreSession();
  }, []);

  async function startSession(authentication) {
    await storeToken(authentication.token);
    setSession({
      ready: true,
      token: authentication.token,
      employee: authentication.employee,
    });
  }

  async function signIn(values) {
    const authentication = await apiRequest("/auth/login", {
      method: "POST",
      body: values,
    });
    await startSession(authentication);
  }

  async function signUp({ name, email, password }) {
    const authentication = await apiRequest("/auth/register", {
      method: "POST",
      body: { name, email, password },
    });
    await startSession(authentication);
  }

  async function signOut() {
    await removeStoredToken();
    setSession({ ready: true, token: null, employee: null });
  }

  const value = useMemo(
    () => ({
      ...session,
      isAuthenticated: Boolean(session.token),
      signIn,
      signOut,
      signUp,
    }),
    [session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error("useAuth must be used within AuthProvider.");
  }

  return value;
}
