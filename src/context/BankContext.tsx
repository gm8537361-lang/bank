import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AuthSession,
  BankDatabase,
  PermissionKey,
  ToastMessage,
  ThemeSettings,
} from '../types';
import {
  authenticateUser,
  hasPermission,
  loadDatabase,
  loadSession,
  resetDemoDatabase,
  saveDatabase,
  saveSession,
} from '../services/bankStore';
import { applyThemeToDocument } from '../styles/themes';
import { uid } from '../utils/formatters';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
}

interface BankContextValue {
  db: BankDatabase | null;
  loading: boolean;
  session: AuthSession | null;
  can: (permission: PermissionKey) => boolean;
  updateDb: (nextDb: BankDatabase) => void;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => void;
  resetDemoData: () => Promise<void>;
  toggleColorMode: () => void;
  previewTheme: (theme: ThemeSettings) => void;
  toasts: ToastMessage[];
  notify: (type: ToastMessage['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;
  confirmState: ConfirmOptions | null;
  askConfirm: (options: ConfirmOptions) => void;
  closeConfirm: () => void;
}

const BankContext = createContext<BankContextValue | null>(null);

export function BankProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<BankDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<AuthSession | null>(() => loadSession());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);

  useEffect(() => {
    let mounted = true;
    loadDatabase().then((loaded) => {
      if (!mounted) return;
      setDb(loaded);
      applyThemeToDocument(loaded.themeSettings);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (db?.themeSettings) {
      applyThemeToDocument(db.themeSettings);
    }
  }, [db?.themeSettings]);

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = uid('toast');
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateDb = useCallback((nextDb: BankDatabase) => {
    saveDatabase(nextDb);
    setDb(nextDb);
  }, []);

  const can = useCallback(
    (permission: PermissionKey) => {
      if (!db || !session) return false;
      return hasPermission(db, session.roleId, permission);
    },
    [db, session]
  );

  const login = useCallback(
    async (identifier: string, password: string) => {
      if (!db) return;
      const { session: nextSession, nextDb } = await authenticateUser(db, identifier, password);
      setDb(nextDb);
      setSession(nextSession);
      notify('success', `Welcome back, ${nextSession.fullName}`);
    },
    [db, notify]
  );

  const logout = useCallback(() => {
    if (db && session) {
      const now = new Date().toISOString();
      const nextDb: BankDatabase = {
        ...db,
        loginHistory: [
          {
            id: uid('lh'),
            userId: session.userId,
            username: session.username,
            roleId: session.roleId,
            timestamp: now,
            event: 'Logout' as const,
            status: 'Success' as const,
          },
          ...db.loginHistory,
        ].slice(0, 200),
      };
      saveDatabase(nextDb);
      setDb(nextDb);
    }
    saveSession(null);
    setSession(null);
    notify('info', 'Signed out of IDRISI Bank Studio');
  }, [db, session, notify]);

  const resetDemoData = useCallback(async () => {
    const fresh = await resetDemoDatabase();
    setDb(fresh);
    applyThemeToDocument(fresh.themeSettings);
    saveSession(null);
    setSession(null);
    notify('success', 'Demo data restored to defaults', 'Sign in again with any demo role.');
  }, [notify]);

  const toggleColorMode = useCallback(() => {
    if (!db) return;
    const nextMode: 'light' | 'dark' = db.themeSettings.mode === 'dark' ? 'light' : 'dark';
    const nextTheme: ThemeSettings = {
      ...db.themeSettings,
      mode: nextMode,
      updatedAt: new Date().toISOString(),
    };
    const nextDb: BankDatabase = { ...db, themeSettings: nextTheme };
    saveDatabase(nextDb);
    setDb(nextDb);
    applyThemeToDocument(nextTheme);
  }, [db]);

  const previewTheme = useCallback((theme: ThemeSettings) => {
    applyThemeToDocument(theme);
  }, []);

  const askConfirm = useCallback((options: ConfirmOptions) => {
    setConfirmState(options);
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState(null);
  }, []);

  return (
    <BankContext.Provider
      value={{
        db,
        loading,
        session,
        can,
        updateDb,
        login,
        logout,
        resetDemoData,
        toggleColorMode,
        previewTheme,
        toasts,
        notify,
        dismissToast,
        confirmState,
        askConfirm,
        closeConfirm,
      }}
    >
      {children}
    </BankContext.Provider>
  );
}

export function useBank(): BankContextValue {
  const ctx = useContext(BankContext);
  if (!ctx) throw new Error('useBank must be used inside <BankProvider>');
  return ctx;
}
