import { apexConfig } from './apexConfig.js';

function extractAnswer(result) {
  const payload = result && result.data !== undefined ? result.data : result;
  if (typeof payload === 'string') return payload;
  if (!payload) return '';
  const block = Array.isArray(payload.content) ? payload.content.find((b) => b.type === 'text') : null;
  return block?.text || payload.text || payload.answer || (typeof payload.data === 'string' ? payload.data : '') || payload.content?.[0]?.text || payload.choices?.[0]?.message?.content || JSON.stringify(payload);
}

export async function askQuestion(question) {
  const res = await fetch(apexConfig.askMe.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: apexConfig.askMe.path, method: 'POST', json_body: { question } }),
  });
  if (!res.ok) throw new Error('Request failed (' + res.status + ')');
  const text = await res.text();
  if (!text.trim()) throw new Error('The assistant returned no answer.');
  const result = (res.headers.get('content-type') || '').toLowerCase().includes('application/json')
    ? JSON.parse(text)
    : text;
  const answer = extractAnswer(result);
  if (typeof answer !== 'string' || !answer.trim()) throw new Error('The assistant returned no answer.');
  return answer;
}
