import { apexConfig } from './apexConfig.js';
import { askOverrideConfig, getAdminSettings } from './adminSettings.js';
import { log } from './logger.js';

function extractAnswer(result) {
  const payload = result && result.data !== undefined ? result.data : result;
  if (typeof payload === 'string') return payload;
  if (!payload) return '';
  const block = Array.isArray(payload.content) ? payload.content.find((b) => b.type === 'text') : null;
  return block?.text || payload.text || payload.answer || (typeof payload.data === 'string' ? payload.data : '') || payload.content?.[0]?.text || payload.choices?.[0]?.message?.content || JSON.stringify(payload);
}

export async function askQuestion(question) {
  const settings = getAdminSettings().askMe;
  const overrideConfig = askOverrideConfig(settings);
  const started = Date.now();
  const details = { model: settings.model || 'chatflow default', chars: question.length };
  let res;
  try {
    res = await fetch(apexConfig.askMe.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: apexConfig.askMe.path, method: 'POST', json_body: { question, ...(overrideConfig ? { overrideConfig } : {}) } }),
      signal: AbortSignal.timeout((Number(settings.timeoutSeconds) || 60) * 1000),
    });
  } catch (e) {
    const timedOut = e?.name === 'TimeoutError';
    log.error('ask-me', timedOut ? 'Ask Me timed out' : 'Ask Me request failed', { ...details, error: e?.message, ms: Date.now() - started });
    throw new Error(timedOut ? 'The assistant took too long to answer.' : 'Can’t reach the assistant.');
  }
  if (!res.ok) {
    log.error('ask-me', `Ask Me returned ${res.status}`, { ...details, status: res.status, ms: Date.now() - started });
    throw new Error('Request failed (' + res.status + ')');
  }
  const text = await res.text();
  if (!text.trim()) {
    log.warn('ask-me', 'Ask Me returned an empty answer', { ...details, ms: Date.now() - started });
    throw new Error('The assistant returned no answer.');
  }
  const result = (res.headers.get('content-type') || '').toLowerCase().includes('application/json')
    ? JSON.parse(text)
    : text;
  const answer = extractAnswer(result);
  if (typeof answer !== 'string' || !answer.trim()) {
    log.warn('ask-me', 'Ask Me returned an empty answer', { ...details, ms: Date.now() - started });
    throw new Error('The assistant returned no answer.');
  }
  log.info('ask-me', 'Ask Me answered', { ...details, ms: Date.now() - started });
  return answer;
}
