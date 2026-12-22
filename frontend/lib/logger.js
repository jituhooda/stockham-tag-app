/**
 * In-browser activity log shown on /admin. The app has no backend, so entries are kept on this device
 * (localStorage) and capped. Never log tokens, signatures or request bodies with personal data.
 */
import { storage } from './storage';

export const LOG_KEY = 'stockham.logs.v1';
export const LEVELS = ['info', 'warn', 'error'];
const DEFAULT_MAX = 500;

let maxEntries = DEFAULT_MAX;
let entries = storage.get(LOG_KEY, []);
if (!Array.isArray(entries)) entries = [];
const listeners = new Set();
let seq = entries.reduce((m, e) => Math.max(m, e.id || 0), 0);

const persist = () => storage.set(LOG_KEY, entries);
const notify = () => listeners.forEach((fn) => fn());

/** Strip secrets from details before they are stored. */
function scrub(value, depth = 0) {
  if (value == null || depth > 4) return value;
  if (value instanceof Error) return { name: value.name, message: value.message, ...(value.status ? { status: value.status } : {}) };
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => scrub(v, depth + 1));
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = /token|authorization|password|secret|signature/i.test(k) ? '[hidden]' : scrub(v, depth + 1);
    }
    return out;
  }
  if (typeof value === 'string') return value.length > 1000 ? `${value.slice(0, 1000)}…` : value;
  return value;
}

export function addLog(level, source, message, details) {
  const entry = {
    id: ++seq,
    time: new Date().toISOString(),
    level: LEVELS.includes(level) ? level : 'info',
    source: String(source || 'app'),
    message: String(message || ''),
    ...(details === undefined ? {} : { details: scrub(details) }),
    page: typeof window !== 'undefined' ? window.location?.pathname : undefined,
  };
  entries = [...entries, entry].slice(-maxEntries);
  persist();
  notify();
  return entry;
}

export const log = {
  info: (source, message, details) => addLog('info', source, message, details),
  warn: (source, message, details) => addLog('warn', source, message, details),
  error: (source, message, details) => addLog('error', source, message, details),
};

/** Newest first. */
export const getLogs = () => entries.slice().reverse();

export function clearLogs() {
  entries = [];
  persist();
  notify();
}

export function setMaxLogEntries(n) {
  const v = Number(n);
  maxEntries = Number.isFinite(v) && v >= 50 ? Math.min(Math.round(v), 5000) : DEFAULT_MAX;
  if (entries.length > maxEntries) {
    entries = entries.slice(-maxEntries);
    persist();
    notify();
  }
}

export const subscribeLogs = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** A URL without its query string (eMachine puts base64 SQL there). */
export const urlForLog = (url) => String(url || '').split('?')[0];

/** Record uncaught errors and rejected promises. */
export function captureGlobalErrors(target = window) {
  target.addEventListener('error', (e) => log.error('browser', e.message || 'Uncaught error', { file: e.filename, line: e.lineno }));
  target.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    if (r?.name === 'AbortError') return;
    log.error('browser', r?.message || String(r) || 'Unhandled promise rejection', r instanceof Error ? r : undefined);
  });
}
