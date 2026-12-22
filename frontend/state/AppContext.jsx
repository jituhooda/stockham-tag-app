import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apexApi } from '../lib/apexApi';
import { apexConfig } from '../lib/apexConfig';
import { clearToken, getToken, onUnauthorized, setToken, tokenClaims } from '../lib/apexHttp';
import { forgetRefreshToken, getRefreshToken, logout } from '../lib/keycloak';
import { log } from '../lib/logger';
import { storage } from '../lib/storage';

const AppContext = createContext(null);

/**
 * App-wide state: who is signed in (from their eMachine token), and per-device
 * preferences (which employee you are -> which divisions' jobs to offer).
 */
export function AppProvider({ children }) {
  const [token, setTokenState] = useState(getToken);
  const [settings, setSettingsState] = useState(() =>
    storage.get(apexConfig.storageKeys.settings, { employee: '', employeeName: '', divisions: [] }),
  );

  const signIn = useCallback((value) => {
    setToken(value.trim());
    forgetRefreshToken();
    setTokenState(getToken());
    log.info('auth', 'Signed in with a pasted token');
  }, []);

  const setSettings = useCallback((next) => {
    setSettingsState(next);
    storage.set(apexConfig.storageKeys.settings, next);
  }, []);

  /** Signs out here at once, then ends the Keycloak session; resolves when that has been tried. */
  const signOut = useCallback(async () => {
    const refreshToken = getRefreshToken();
    log.info('auth', 'Signed out');
    clearToken();
    forgetRefreshToken();
    setTokenState(getToken());
    setSettings({ employee: '', employeeName: '', divisions: [] }); // the next person starts clean
    await logout(refreshToken);
  }, [setSettings]);

  useEffect(() => onUnauthorized(() => {
    log.warn('auth', 'Session ended: the access token was rejected');
    setToken('');
    forgetRefreshToken();
    setTokenState(apexConfig.emachine.token ? '' : getToken());
  }), []);

  const user = useMemo(() => {
    const c = tokenClaims(token);
    return { name: c.name || c.preferred_username || c.email || c.sub || 'Signed in', email: [c.email, c.preferred_username, c.sub].find((v) => typeof v === 'string' && v.includes('@')) || '', employee: c.employeeid || '' };
  }, [token]);

  /**
   * Reads the signed-in employee's division from eMachine now (never cached), so a change in the
   * database shows without signing out. Resolves to the division list; keeps the saved one on failure.
   */
  const refreshDivisions = useCallback(async () => {
    if (!token || !user.employee) return null;
    try {
      const r = await apexApi.master.division(user.employee);
      setSettingsState((prev) => {
        const next = { ...prev, employee: user.employee, employeeName: user.name, divisions: r.divisions };
        storage.set(apexConfig.storageKeys.settings, next);
        return next;
      });
      return r.divisions;
    } catch {
      return null;
    }
  }, [token, user.employee, user.name]);

  // On every start and sign-in, not just the first run.
  useEffect(() => {
    refreshDivisions();
  }, [refreshDivisions]);

  const divisions = settings.divisions?.length ? settings.divisions : apexConfig.app.defaultDivisions;

  const value = useMemo(
    () => ({
      config: apexConfig,
      signedIn: !!token,
      user,
      signIn,
      signOut,
      settings,
      setSettings,
      divisions,
      refreshDivisions,
      writesEnabled: apexConfig.emachine.writesEnabled,
    }),
    [token, user, signIn, signOut, settings, setSettings, divisions, refreshDivisions],
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
