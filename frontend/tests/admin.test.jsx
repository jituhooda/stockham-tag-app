import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const mem = new Map();
vi.stubGlobal('localStorage', {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
});
vi.mock('../state/AppContext', async () => {
  const { apexConfig } = await import('../lib/apexConfig');
  return { useApp: () => ({ config: apexConfig, writesEnabled: false }) };
});

const { addLog, clearLogs, getLogs, log } = await import('../lib/logger');
const { askOverrideConfig, resetAdminSettings, saveAdminSettings, DEFAULT_SETTINGS } = await import('../lib/adminSettings');
const { askQuestion } = await import('../lib/askApi');
const { AdminPage } = await import('../pages/AdminPage');

beforeEach(() => { clearLogs(); resetAdminSettings(); });
afterEach(() => vi.unstubAllGlobals());

it('keeps logs newest first and hides secrets in details', () => {
  log.info('test', 'first');
  log.warn('test', 'second', { token: 'abc', nested: { Authorization: 'Bearer x', ok: 1 } });
  const [newest, oldest] = getLogs();
  expect([newest.message, oldest.message]).toEqual(['second', 'first']);
  expect(newest.level).toBe('warn');
  expect(newest.details).toEqual({ token: '[hidden]', nested: { Authorization: '[hidden]', ok: 1 } });
});

it('caps stored entries at the configured maximum', () => {
  saveAdminSettings({ ...DEFAULT_SETTINGS, logging: { ...DEFAULT_SETTINGS.logging, maxEntries: 50 } });
  for (let i = 0; i < 60; i++) addLog('info', 'test', `m${i}`);
  expect(getLogs()).toHaveLength(50);
  expect(getLogs()[0].message).toBe('m59');
});

it('sends the chosen model and temperature to Ask Me only when set, and logs the outcome', async () => {
  expect(askOverrideConfig()).toBeUndefined();
  saveAdminSettings({ ...DEFAULT_SETTINGS, askMe: { ...DEFAULT_SETTINGS.askMe, model: 'gpt-4o', temperature: 0.2 } });
  const fetchMock = vi.fn(async () => new Response('Answer'));
  vi.stubGlobal('fetch', fetchMock);
  await askQuestion('Q?');
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).json_body).toEqual({ question: 'Q?', overrideConfig: { modelName: 'gpt-4o', temperature: 0.2 } });
  expect(getLogs()[0]).toMatchObject({ level: 'info', source: 'ask-me', details: { model: 'gpt-4o' } });

  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 500 })));
  await expect(askQuestion('Q?')).rejects.toThrow('Request failed (500)');
  expect(getLogs()[0]).toMatchObject({ level: 'error', message: 'Ask Me returned 500' });
});

it('takes the Ask Me default from the app-wide feature switch', async () => {
  const { apexConfig } = await import('../lib/apexConfig');
  const { askMeAllowed } = await import('../lib/adminSettings');
  expect(askMeAllowed).toBe(apexConfig.features.askMe !== false);
  expect(DEFAULT_SETTINGS.askMe.enabled).toBe(askMeAllowed);
});

const render = (path) => renderToStaticMarkup(
  <MemoryRouter initialEntries={[path]}><Routes><Route path="/admin/:section?" element={<AdminPage />} /></Routes></MemoryRouter>,
);

it('shows logs with level filters and counts', () => {
  log.info('emachine', 'GET tags');
  log.warn('auth', 'Session ended');
  const html = render('/admin/logs');
  expect(html).toContain('Info <span class="admin__count">1</span>');
  expect(html).toContain('Warning <span class="admin__count">1</span>');
  expect(html.indexOf('Session ended')).toBeLessThan(html.indexOf('GET tags'));
});

it('shows Ask Me model and app settings', () => {
  const html = render('/admin/settings');
  expect(html).toContain('AI model');
  expect(html).toContain('Chatflow default');
  expect(html).toContain('Log entries to keep');
  expect(html).toContain('Saving to eMachine');
});
