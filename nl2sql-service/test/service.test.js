/** The translator and HTTP API with a fake Claude client and a fake eMachine: no network. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { config } from '../src/config.js';
import { createApp } from '../src/server.js';

/** A stand-in for `new Anthropic()` that replies with the queued JSON objects in order. */
function fakeClient(replies) {
  const calls = [];
  return {
    calls,
    beta: {
      messages: {
        create: async (params) => {
          calls.push(params);
          const next = replies.shift();
          return {
            model: params.model,
            stop_reason: 'end_turn',
            usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 100 },
            content: [{ type: 'text', text: JSON.stringify(next) }],
          };
        },
      },
    },
  };
}

const reply = (sql, extra = {}) => ({
  status: 'ok', sql, explanation: 'x', assumptions: [], tables_used: [], clarification_question: '', ...extra,
});

async function withServer(opts, fn) {
  const server = createServer(createApp({ ...opts, config: { ...config, serviceKey: '', ...opts.config } }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn((path, body, headers = {}) =>
      fetch(base + path, {
        method: body ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: body && JSON.stringify(body),
      }).then(async (r) => ({ status: r.status, body: await r.json() })));
  } finally {
    server.close();
  }
}

test('translate: returns validated SQL with a row cap, and caches the system prompt', async () => {
  const client = fakeClient([reply("SELECT t.tag_number FROM tags t WHERE t.status = 'Draft'")]);
  await withServer({ client }, async (call) => {
    const r = await call('/v1/translate', { question: 'draft tags', maxRows: 50 });
    assert.equal(r.status, 200);
    assert.equal(r.body.sql, "SELECT t.tag_number FROM tags t WHERE t.status = 'Draft'\nLIMIT 50");
    assert.deepEqual(r.body.tables, ['tags']);
  });
  const params = client.calls[0];
  assert.equal(params.system[0].cache_control.type, 'ephemeral');
  assert.match(params.system[0].text, /TABLE tag_labor/);
  assert.equal(params.output_config.format.type, 'json_schema');
  assert.match(params.messages[0].content, /<question>\ndraft tags\n<\/question>/);
});

test('translate: a rejected query is sent back to the model with the problems, then fixed', async () => {
  const client = fakeClient([reply('SELECT t.total FROM tags t'), reply('SELECT t.Id FROM tags t')]);
  await withServer({ client }, async (call) => {
    const r = await call('/v1/translate', { question: 'tag totals' });
    assert.equal(r.status, 200);
    assert.equal(r.body.attempts, 2);
  });
  assert.match(client.calls[1].messages[0].content, /Unknown column: tags.total/);
  // The system prompt is byte-identical on the retry, so it is read from cache.
  assert.equal(client.calls[0].system[0].text, client.calls[1].system[0].text);
});

test('translate: gives up with 422 after the allowed repairs', async () => {
  const client = fakeClient([reply('DELETE FROM tags'), reply('DELETE FROM tags'), reply('DELETE FROM tags')]);
  await withServer({ client }, async (call) => {
    const r = await call('/v1/translate', { question: 'remove all tags' });
    assert.equal(r.status, 422);
    assert.ok(r.body.details.problems.length);
  });
});

test('translate: passes clarification questions through', async () => {
  const client = fakeClient([{ ...reply(''), status: 'needs_clarification', clarification_question: 'Which job?' }]);
  await withServer({ client }, async (call) => {
    const r = await call('/v1/translate', { question: 'hours on the job' });
    assert.equal(r.body.status, 'needs_clarification');
    assert.equal(r.body.clarificationQuestion, 'Which job?');
    assert.equal(r.body.sql, null);
  });
});

test('query: runs on eMachine with the caller token, base64-encoded', async () => {
  const seen = [];
  const fetchImpl = async (url, init) => {
    seen.push({ url, init });
    return new Response(JSON.stringify({ data: [{ tag_number: 'A-1' }] }), { status: 200 });
  };
  const client = fakeClient([reply('SELECT t.tag_number FROM tags t')]);
  await withServer({ client, fetchImpl }, async (call) => {
    const r = await call('/v1/query', { question: 'tags' }, { Authorization: 'Bearer user-token' });
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.rows, [{ tag_number: 'A-1' }]);
  });
  const url = new URL(seen[0].url);
  assert.equal(Buffer.from(url.searchParams.get('query'), 'base64').toString(), 'SELECT t.tag_number FROM tags t\nLIMIT 1000');
  assert.equal(seen[0].init.headers.Authorization, 'Bearer user-token');
});

test('run: validates hand-written SQL before running it', async () => {
  await withServer({ client: fakeClient([]), fetchImpl: async () => new Response('[]') }, async (call) => {
    const bad = await call('/v1/run', { sql: 'DELETE FROM tags' }, { Authorization: 'Bearer t' });
    assert.equal(bad.status, 422);
    const good = await call('/v1/run', { sql: 'SELECT t.Id FROM tags t' }, { Authorization: 'Bearer t' });
    assert.equal(good.status, 200);
    assert.equal(good.body.rowCount, 0);
  });
});

test('service key is enforced when configured', async () => {
  await withServer({ client: fakeClient([]), config: { serviceKey: 'k' } }, async (call) => {
    assert.equal((await call('/v1/schema')).status, 401);
    assert.equal((await call('/v1/schema', undefined, { 'X-Service-Key': 'k' })).status, 200);
    assert.equal((await call('/health')).status, 200);
  });
});
