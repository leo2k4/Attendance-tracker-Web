import { createContext, useContext, useEffect, useState } from 'react';
import { api, readSession, sessionExpired, sessionKey } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  useEffect(() => {
    const sync = () => setSession(readSession());
    window.addEventListener(sessionExpired, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(sessionExpired, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  async function login(credential) {
    const { data } = await api.post('/auth/google', { id_token: credential });
    localStorage.setItem(sessionKey, JSON.stringify(data.data));
    setSession(data.data);
  }

  function logout() {
    localStorage.removeItem(sessionKey);
    setSession(null);
  }

  return <AuthContext.Provider value={{ user: session?.user, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
