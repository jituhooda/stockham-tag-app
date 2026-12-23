import { useMemo, useState, useSyncExternalStore } from 'react';
import { Link, NavLink, Navigate, useParams } from 'react-router-dom';
import { IconBack, IconTrash } from '../components/icons';
import { ConfirmDialog, cx, useToast } from '../components/ui';
import { ASK_MODELS, DEFAULT_SETTINGS, askMeAllowed, resetAdminSettings, saveAdminSettings, useAdminSettings } from '../lib/adminSettings';
import { clearLogs, getLogs, subscribeLogs } from '../lib/logger';
import { useApp } from '../state/AppContext';

const SECTIONS = [
  { key: 'logs', label: 'Logs' },
  { key: 'settings', label: 'Settings' },
];

export function AdminPage() {
  const { section } = useParams();
  if (!SECTIONS.some((s) => s.key === section)) return <Navigate to="/admin/logs" replace />;
  return (
    <div className="detail-page admin">
      <header className="detail-head">
        <Link to="/" className="icon-btn icon-btn--light" aria-label="Back to tags"><IconBack size={30} /></Link>
        <div className="detail-head__title"><h2>ADMIN</h2><span>Logs and settings</span></div>
      </header>
      <nav className="subtabs admin__tabs" aria-label="Admin">
        {SECTIONS.map((s) => (
          <NavLink key={s.key} to={`/admin/${s.key}`} className={() => cx('subtab', section === s.key && 'is-active')}>{s.label}</NavLink>
        ))}
      </nav>
      <div className="admin__body">
        {section === 'logs' ? <LogsSection /> : <SettingsSection />}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Logs */

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'info', label: 'Info' },
  { key: 'warn', label: 'Warning' },
  { key: 'error', label: 'Error' },
];
const LEVEL_LABEL = { info: 'Info', warn: 'Warning', error: 'Error' };

let snapshot = getLogs();
subscribeLogs(() => { snapshot = getLogs(); });
const useLogs = () => useSyncExternalStore(subscribeLogs, () => snapshot, () => snapshot);

export function LogsSection() {
  const logs = useLogs();
  const { config } = useApp();
  const [level, setLevel] = useState('all');
  const [source, setSource] = useState('');
  const [text, setText] = useState('');
  const [confirming, setConfirming] = useState(false);

  const counts = useMemo(() => logs.reduce((c, e) => ({ ...c, [e.level]: (c[e.level] || 0) + 1 }), {}), [logs]);
  const sources = useMemo(() => [...new Set(logs.map((e) => e.source))].sort(), [logs]);
  const shown = useMemo(() => {
    const q = text.trim().toLowerCase();
    return logs.filter((e) => (level === 'all' || e.level === level)
      && (!source || e.source === source)
      && (!q || `${e.message} ${JSON.stringify(e.details ?? '')}`.toLowerCase().includes(q)));
  }, [logs, level, source, text]);

  const fmt = useMemo(() => new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium', timeStyle: 'medium', timeZone: config.app.timezone || undefined,
  }), [config.app.timezone]);

  const download = () => {
    const blob = new Blob([JSON.stringify(shown, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `stockham-logs-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <section aria-label="Logs">
      <div className="admin__toolbar">
        <div className="admin__filters" role="group" aria-label="Level">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" className={cx('admin__chip', `admin__chip--${f.key}`, level === f.key && 'is-active')} aria-pressed={level === f.key} onClick={() => setLevel(f.key)}>
              {f.label} <span className="admin__count">{f.key === 'all' ? logs.length : counts[f.key] || 0}</span>
            </button>
          ))}
        </div>
        <div className="admin__search">
          <select className="input" value={source} onChange={(e) => setSource(e.target.value)} aria-label="Source">
            <option value="">All sources</option>
            {sources.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <input className="input" type="search" placeholder="Search messages and details" aria-label="Search logs" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <div className="admin__actions">
          <button type="button" className="btn btn--outline" onClick={download} disabled={!shown.length}>Export</button>
          <button type="button" className="btn btn--outline" onClick={() => setConfirming(true)} disabled={!logs.length}><IconTrash size={18} /> Clear</button>
        </div>
      </div>

      <p className="muted small">Newest first. Logs are kept in this browser only. Showing {shown.length} of {logs.length}.</p>

      {!shown.length ? (
        <div className="form-card admin__empty muted">{logs.length ? 'No log entries match the filters.' : 'No log entries yet.'}</div>
      ) : (
        <ol className="admin__logs">
          {shown.map((e) => (
            <li key={e.id} className={cx('admin__log', `admin__log--${e.level}`)}>
              <details>
                <summary>
                  <span className={cx('admin__level', `admin__level--${e.level}`)}>{LEVEL_LABEL[e.level]}</span>
                  <time dateTime={e.time}>{fmt.format(new Date(e.time))}</time>
                  <span className="admin__source">{e.source}</span>
                  <span className="admin__msg">{e.message}</span>
                </summary>
                <dl className="admin__meta">
                  <dt>Time (UTC)</dt><dd>{e.time}</dd>
                  {e.page && (<><dt>Page</dt><dd>{e.page}</dd></>)}
                  {e.details !== undefined && (<><dt>Details</dt><dd><pre>{JSON.stringify(e.details, null, 2)}</pre></dd></>)}
                </dl>
              </details>
            </li>
          ))}
        </ol>
      )}

      {confirming && (
        <ConfirmDialog
          text="Clear all log entries on this device?"
          onConfirm={() => { clearLogs(); setConfirming(false); }}
          onCancel={() => setConfirming(false)}
        />
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- Settings */

const toForm = (s) => ({ ...s, askMe: { ...s.askMe, starters: s.askMe.starters.join('\n') } });

export function SettingsSection() {
  const saved = useAdminSettings();
  const { config, writesEnabled } = useApp();
  const toast = useToast();
  const [form, setForm] = useState(() => toForm(saved));
  const known = ASK_MODELS.some((m) => m.value === form.askMe.model);
  const [custom, setCustom] = useState(!known);

  const setAsk = (k, v) => setForm((f) => ({ ...f, askMe: { ...f.askMe, [k]: v } }));
  const setLog = (k, v) => setForm((f) => ({ ...f, logging: { ...f.logging, [k]: v } }));

  const temperature = form.askMe.temperature === '' ? null : Number(form.askMe.temperature);
  const problems = [
    temperature != null && !(temperature >= 0 && temperature <= 2) && 'Temperature must be between 0 and 2.',
    !(Number(form.askMe.timeoutSeconds) >= 5 && Number(form.askMe.timeoutSeconds) <= 600) && 'Ask Me timeout must be 5–600 seconds.',
    !(Number(form.logging.maxEntries) >= 50 && Number(form.logging.maxEntries) <= 5000) && 'Log entries to keep must be 50–5000.',
  ].filter(Boolean);

  const save = (e) => {
    e.preventDefault();
    if (problems.length) return;
    const next = saveAdminSettings({
      askMe: {
        ...form.askMe,
        model: form.askMe.model.trim(),
        temperature: form.askMe.temperature === '' ? '' : Number(form.askMe.temperature),
        timeoutSeconds: Number(form.askMe.timeoutSeconds),
        greeting: form.askMe.greeting.trim() || DEFAULT_SETTINGS.askMe.greeting,
        starters: form.askMe.starters.split('\n').map((s) => s.trim()).filter(Boolean),
      },
      logging: { ...form.logging, maxEntries: Number(form.logging.maxEntries) },
    });
    setForm(toForm(next));
    toast('Settings saved');
  };

  const reset = () => {
    const next = resetAdminSettings();
    setForm(toForm(next));
    setCustom(false);
    toast('Settings reset to defaults');
  };

  return (
    <form className="admin__settings" onSubmit={save} aria-label="Settings">
      <fieldset className="form-card">
        <legend>Ask Me</legend>
        <label className="check"><input type="checkbox" checked={askMeAllowed && form.askMe.enabled} disabled={!askMeAllowed} onChange={(e) => setAsk('enabled', e.target.checked)} /> Show the Ask Me assistant (this browser)</label>
        <p className="muted small">{askMeAllowed
          ? 'Ask Me is turned on for all devices in the app configuration. This checkbox only hides it in this browser.'
          : 'Ask Me is turned off for all devices in the app configuration, so it can’t be shown here.'}</p>

        <label className="admin__field">
          <span>AI model</span>
          <select className="input" value={custom ? '__custom' : form.askMe.model} onChange={(e) => {
            if (e.target.value === '__custom') { setCustom(true); return; }
            setCustom(false);
            setAsk('model', e.target.value);
          }}>
            {ASK_MODELS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            <option value="__custom">Other (enter model name)…</option>
          </select>
        </label>
        {custom && (
          <label className="admin__field">
            <span>Model name</span>
            <input className="input" value={form.askMe.model} onChange={(e) => setAsk('model', e.target.value)} placeholder="e.g. gpt-4o" />
          </label>
        )}
        <p className="muted small">Sent to the chatflow as <code>overrideConfig.modelName</code>. The chatflow must allow overriding modelName, or this has no effect.</p>

        <div className="admin__row">
          <label className="admin__field">
            <span>Temperature (0–2, blank = default)</span>
            <input className="input" type="number" min="0" max="2" step="0.1" value={form.askMe.temperature} onChange={(e) => setAsk('temperature', e.target.value)} />
          </label>
          <label className="admin__field">
            <span>Timeout (seconds)</span>
            <input className="input" type="number" min="5" max="600" value={form.askMe.timeoutSeconds} onChange={(e) => setAsk('timeoutSeconds', e.target.value)} />
          </label>
        </div>

        <label className="admin__field">
          <span>Greeting</span>
          <input className="input" value={form.askMe.greeting} onChange={(e) => setAsk('greeting', e.target.value)} />
        </label>
        <label className="admin__field">
          <span>Suggested questions (one per line)</span>
          <textarea className="input" rows={4} value={form.askMe.starters} onChange={(e) => setAsk('starters', e.target.value)} />
        </label>

        <dl className="admin__info">
          <dt>Integration</dt><dd>{config.askMe.url}</dd>
          <dt>Chatflow path</dt><dd>{config.askMe.path}</dd>
        </dl>
      </fieldset>

      <fieldset className="form-card">
        <legend>Logging</legend>
        <label className="admin__field">
          <span>Log entries to keep</span>
          <input className="input" type="number" min="50" max="5000" value={form.logging.maxEntries} onChange={(e) => setLog('maxEntries', e.target.value)} />
        </label>
        <label className="check"><input type="checkbox" checked={form.logging.logRequests} onChange={(e) => setLog('logRequests', e.target.checked)} /> Log successful eMachine requests as Info</label>
      </fieldset>

      <fieldset className="form-card">
        <legend>App (read-only, from config)</legend>
        <dl className="admin__info">
          <dt>Version</dt><dd>{config.app.version}</dd>
          <dt>Saving to eMachine</dt><dd>{writesEnabled ? 'On' : 'Off'}</dd>
          <dt>eMachine</dt><dd>{config.emachine.baseUrl}</dd>
          <dt>Default divisions</dt><dd>{config.app.defaultDivisions.join(', ')}</dd>
          <dt>Editable statuses</dt><dd>{config.editableStatuses.join(', ')}</dd>
          <dt>Time zone</dt><dd>{config.app.timezone || 'Browser default'}</dd>
          <dt>Sign-in</dt><dd>{config.auth.issuer || 'Token only'}</dd>
          <dt>Features</dt><dd>{Object.entries(config.features).filter(([k]) => k !== '$schema').map(([k, v]) => `${k}: ${v ? 'on' : 'off'}`).join(', ')}</dd>
        </dl>
      </fieldset>

      {problems.length > 0 && <div className="banner banner--error" role="alert">{problems.join(' ')}</div>}
      <p className="muted small">Settings are saved in this browser only.</p>
      <div className="admin__actions">
        <button type="button" className="btn btn--outline" onClick={reset}>Reset to defaults</button>
        <button type="submit" className="btn btn--dark" disabled={problems.length > 0}>Save settings</button>
      </div>
    </form>
  );
}
