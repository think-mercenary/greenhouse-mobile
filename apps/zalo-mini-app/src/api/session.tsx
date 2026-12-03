import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as api from './client';

interface Ctx {
  user: api.SessionUser | null; ready: boolean;
  login: (u: string, p: string) => Promise<void>; logout: () => Promise<void>; changePassword: (a: string, b: string) => Promise<void>;
  can: (...perms: string[]) => boolean; is: (...roles: string[]) => boolean;
}
const C = createContext<Ctx>(null as unknown as Ctx);
export const useSession = () => useContext(C);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<api.SessionUser | null>(null), [ready, setReady] = useState(false), qc = useQueryClient();
  useEffect(() => {
    api.setOnExpired(() => setUser(null));
    // Mở lại app: khôi phục phiên từ refresh token đã lưu.
    void api.refresh().then((r) => { setUser(r?.user ?? null); setReady(true); });
  }, []);
  const value: Ctx = {
    user, ready,
    login: async (u, p) => { qc.clear(); setUser(await api.login(u.trim(), p)); },
    logout: async () => { await api.logout(); qc.clear(); setUser(null); },
    changePassword: async (a, b) => setUser(await api.changePassword(a, b)),
    can: useCallback((...ps: string[]) => !!user && ps.some((p) => user.permissions.includes(p)), [user]),
    is: useCallback((...rs: string[]) => !!user && rs.some((r) => user.roles.includes(r)), [user]),
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}
