import { afterEach, expect, it, vi } from 'vitest';
import { askQuestion } from '../lib/askApi.js';

afterEach(() => vi.unstubAllGlobals());

it('sends the question to the prediction service and accepts a plain-text answer', async () => {
  const fetchMock = vi.fn(async () => new Response('Answer', { headers: { 'Content-Type': 'text/html' } }));
  vi.stubGlobal('fetch', fetchMock);
  expect(await askQuestion('A question?')).toBe('Answer');
  expect(fetchMock).toHaveBeenCalledWith(
    'https://apex.aziro.io/apexflow/api/v1/prediction/429c8c5d-6875-46a9-90fc-97e32d9acd85',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: 'A question?' }) },
  );
});

it('accepts a JSON answer envelope', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ data: { answer: 'Answer' } }), { headers: { 'Content-Type': 'application/json' } })));
  expect(await askQuestion('A question?')).toBe('Answer');
});

it('reports failed and empty responses', async () => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(new Response('', { status: 404 }))
    .mockResolvedValueOnce(new Response('   ')));
  await expect(askQuestion('A question?')).rejects.toThrow('Request failed (404)');
  await expect(askQuestion('A question?')).rejects.toThrow('The assistant returned no answer.');
});
