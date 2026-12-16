import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, apiService } from '../services/api';
import type { AuthSessionDto, LoginRequestDto, Role } from '../types/dto';
import { useToast } from './ToastContext';

interface AuthContextValue {
  session: AuthSessionDto | null;
  isLoading: boolean;
  login: (credentials: LoginRequestDto) => Promise<void>;
  loginDemo: (role: Role) => Promise<void>;
  logout: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSessionDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { showToast } = useToast();

  const refreshSession = useCallback(async () => {
    const activeSession = await apiService.getCurrentSession();
    setSession(activeSession);
  }, []);

  useEffect(() => {
    let mounted = true;
    apiService
      .getCurrentSession()
      .then((activeSession) => {
        if (mounted) {
          setSession(activeSession);
        }
      })
      .finally(() => {
        if (mounted) {
          setIsLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(
    async (credentials: LoginRequestDto) => {
      const nextSession = await apiService.login(credentials);
      setSession(nextSession);
      showToast(`Willkommen zurück, ${nextSession.user.fullName}.`, 'success');
    },
    [showToast],
  );

  const loginDemo = useCallback(
    async (role: Role) => {
      try {
        const nextSession = await apiService.loginDemo(role);
        setSession(nextSession);
        showToast(`Angemeldet als ${nextSession.user.fullName}.`, 'success');
      } catch (err) {
        const message =
          err instanceof ApiError ? err.message : 'Demo-Anmeldung fehlgeschlagen.';
        showToast(message, 'error');
      }
    },
    [showToast],
  );

  const logout = useCallback(async () => {
    await apiService.logout();
    setSession(null);
    showToast('Sie wurden erfolgreich abgemeldet.', 'info');
  }, [showToast]);

  const resetDemoData = useCallback(async () => {
    try {
      const updatedSession = await apiService.resetDemoData();
      setSession(updatedSession);
      showToast('Alle Beispieldaten wurden auf den Ausgangszustand zurückgesetzt.', 'success');
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Beispieldaten konnten nicht zurückgesetzt werden.';
      showToast(message, 'error');
      throw err;
    }
  }, [showToast]);

  return (
    <AuthContext.Provider
      value={{
        session,
        isLoading,
        login,
        loginDemo,
        logout,
        resetDemoData,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
