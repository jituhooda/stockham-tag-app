import { afterEach, expect, it, vi } from 'vitest';
import { askQuestion } from '../lib/askApi.js';

afterEach(() => vi.unstubAllGlobals());

it('sends the question through the same-origin integration proxy and accepts a plain-text answer', async () => {
  const fetchMock = vi.fn(async () => new Response('Answer', { headers: { 'Content-Type': 'text/html' } }));
  vi.stubGlobal('fetch', fetchMock);
  expect(await askQuestion('A question?')).toBe('Answer');
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/integrations/stockham_nlp_query',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path: '/api/v1/prediction/21567dff-c942-4101-90a0-ba5f52b46804',
        method: 'POST',
        json_body: { question: 'A question?' },
      }),
      signal: expect.any(AbortSignal),
    },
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
