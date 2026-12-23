/**
 * Settings changed on /admin. Stored on this device only (there is no backend), layered over config/*.json.
 */
import { useSyncExternalStore } from 'react';
import { apexConfig } from './apexConfig';
import { setMaxLogEntries } from './logger';
import { storage } from './storage';

export const SETTINGS_KEY = 'stockham.admin.v1';

/**
 * Models offered for Ask Me. Sent as Flowise `overrideConfig.modelName`; the chatflow only honours it when
 * "Override Configuration" allows modelName. Empty = whatever model the chatflow is built with.
 */
export const ASK_MODELS = [
  { value: '', label: 'Chatflow default' },
  { value: 'gpt-4o', label: 'OpenAI GPT-4o' },
  { value: 'gpt-4o-mini', label: 'OpenAI GPT-4o mini' },
  { value: 'gpt-4.1', label: 'OpenAI GPT-4.1' },
  { value: 'gpt-4.1-mini', label: 'OpenAI GPT-4.1 mini' },
  { value: 'claude-3-5-sonnet-latest', label: 'Anthropic Claude 3.5 Sonnet' },
  { value: 'claude-3-5-haiku-latest', label: 'Anthropic Claude 3.5 Haiku' },
  { value: 'gemini-1.5-pro', label: 'Google Gemini 1.5 Pro' },
  { value: 'gemini-1.5-flash', label: 'Google Gemini 1.5 Flash' },
];

/** App-wide Ask Me switch from config/features.config.json (same on every device). false = hidden everywhere. */
export const askMeAllowed = apexConfig.features?.askMe !== false;

export const DEFAULT_STARTERS = [
  'How many tags have used the most employees?',
  'Which are the top most expensive tags in 2026?',
  'What materials cost the most?',
];

export const DEFAULT_SETTINGS = {
  askMe: {
    enabled: askMeAllowed,
    model: '',
    temperature: '',
    timeoutSeconds: 60,
    greeting: 'Hi! Ask me about tags, costs, materials, labor and equipment.',
    starters: DEFAULT_STARTERS,
  },
  logging: {
    maxEntries: 500,
    logRequests: true,
  },
};

const merge = (saved) => ({
  askMe: { ...DEFAULT_SETTINGS.askMe, ...(saved?.askMe || {}) },
  logging: { ...DEFAULT_SETTINGS.logging, ...(saved?.logging || {}) },
});

let current = merge(storage.get(SETTINGS_KEY, null));
setMaxLogEntries(current.logging.maxEntries);
const listeners = new Set();

export const getAdminSettings = () => current;

export function saveAdminSettings(next) {
  current = merge(next);
  storage.set(SETTINGS_KEY, current);
  setMaxLogEntries(current.logging.maxEntries);
  listeners.forEach((fn) => fn());
  return current;
}

export const resetAdminSettings = () => saveAdminSettings(DEFAULT_SETTINGS);

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const useAdminSettings = () => useSyncExternalStore(subscribe, getAdminSettings, getAdminSettings);

/** Flowise overrideConfig for Ask Me, or undefined when nothing is overridden. */
export function askOverrideConfig(s = current.askMe) {
  const cfg = {};
  if (s.model) cfg.modelName = s.model;
  const t = s.temperature === '' || s.temperature == null ? NaN : Number(s.temperature);
  if (Number.isFinite(t)) cfg.temperature = t;
  return Object.keys(cfg).length ? cfg : undefined;
}
