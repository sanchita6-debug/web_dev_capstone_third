import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => api('/auth/me').then((d) => setUser(d.user)), []);

  useEffect(() => {
    if (!localStorage.getItem('rt_token')) return setLoading(false);
    refresh().catch(() => localStorage.removeItem('rt_token')).finally(() => setLoading(false));
  }, [refresh]);

  const authenticate = async (path, body) => {
    const d = await api(path, { method: 'POST', body });
    localStorage.setItem('rt_token', d.token);
    setUser(d.user);
    return d.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user, loading, refresh,
        login: (email, password) => authenticate('/auth/login', { email, password }),
        register: (form) => authenticate('/auth/register', form),
        logout: () => { localStorage.removeItem('rt_token'); setUser(null); },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
