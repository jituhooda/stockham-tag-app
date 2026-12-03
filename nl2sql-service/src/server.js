/**
 * HTTP API
 *   GET  /health
 *   GET  /v1/schema                      the schema text the model sees
 *   POST /v1/translate  {question, maxRows?}   -> SQL only
 *   POST /v1/query      {question, maxRows?}   -> SQL + rows from eMachine
 *   POST /v1/run        {sql, maxRows?}        -> validate and run SQL you wrote or edited
 *
 * eMachine calls use the caller's `Authorization: Bearer <eMachine token>`, else EMACHINE_TOKEN.
 * When NL2SQL_SERVICE_KEY is set, every /v1 call needs `X-Service-Key: <key>`.
 */
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { config as defaultConfig } from './config.js';
import { loadSchema, renderSchema } from './schema.js';
import { createTranslator, TranslationError } from './translator.js';
import { validateSql, ValidationError } from './validator.js';
import { runQuery, EmachineError } from './emachine.js';

const MAX_BODY = 64 * 1024;
const MAX_QUESTION = 2000;

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > MAX_BODY) throw new HttpError(413, 'Request body too large.');
    chunks.push(c);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    throw new HttpError(400, 'Body must be JSON.');
  }
}

const sameKey = (a, b) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

function bearer(req) {
  const h = req.headers.authorization || '';
  return h.toLowerCase().startsWith('bearer ') ? h.slice(7).trim() : '';
}

function parseMaxRows(v, cap) {
  if (v === undefined || v === null) return cap;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, 'maxRows must be a positive integer.');
  return Math.min(n, cap);
}

function parseQuestion(body) {
  const q = typeof body.question === 'string' ? body.question.trim() : '';
  if (!q) throw new HttpError(400, 'Send {"question": "..."}');
  if (q.length > MAX_QUESTION) throw new HttpError(400, `Question is longer than ${MAX_QUESTION} characters.`);
  return q;
}

export function createApp({ config = defaultConfig, client, fetchImpl } = {}) {
  const tables = loadSchema(config.schemaPath, config.blockedColumns);
  const semantics = readFileSync(config.semanticsPath, 'utf8');
  const translator = createTranslator({ client, tables, semantics, config });
  const schemaText = renderSchema(tables);

  const emachine = (req) => ({ ...config.emachine, token: bearer(req) || config.emachine.token, fetchImpl });

  const routes = {
    'GET /health': async () => ({ ok: true, model: config.model, tables: Object.keys(tables).length }),
    'GET /v1/schema': async () => ({ schema: schemaText }),

    'POST /v1/translate': async (req) => {
      const body = await readJson(req);
      return translator.translate(parseQuestion(body), { maxRows: parseMaxRows(body.maxRows, config.maxRows) });
    },

    'POST /v1/query': async (req) => {
      const body = await readJson(req);
      const result = await translator.translate(parseQuestion(body), { maxRows: parseMaxRows(body.maxRows, config.maxRows) });
      if (result.status !== 'ok') return result;
      const rows = await runQuery(result.sql, emachine(req));
      return { ...result, rowCount: rows.length, rows };
    },

    'POST /v1/run': async (req) => {
      const body = await readJson(req);
      if (typeof body.sql !== 'string' || !body.sql.trim()) throw new HttpError(400, 'Send {"sql": "SELECT ..."}');
      const checked = validateSql(body.sql, {
        tables,
        blockedColumns: config.blockedColumns,
        maxRows: parseMaxRows(body.maxRows, config.maxRows),
      });
      const rows = await runQuery(checked.sql, emachine(req));
      return { sql: checked.sql, tables: checked.tables, rowLimitApplied: checked.limitApplied, rowCount: rows.length, rows };
    },
  };

  function cors(req, res) {
    const origin = req.headers.origin;
    if (origin && (config.corsOrigins.includes('*') || config.corsOrigins.includes(origin))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Service-Key');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
  }

  const send = (res, status, payload) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(payload));
  };

  return async function handler(req, res) {
    cors(req, res);
    if (req.method === 'OPTIONS') return void res.writeHead(204).end();
    const path = new URL(req.url, 'http://x').pathname.replace(/\/$/, '') || '/';
    const route = routes[`${req.method} ${path}`];
    try {
      if (!route) throw new HttpError(404, 'Not found.');
      if (path.startsWith('/v1/') && config.serviceKey && !sameKey(String(req.headers['x-service-key'] || ''), config.serviceKey)) {
        throw new HttpError(401, 'Missing or wrong X-Service-Key.');
      }
      send(res, 200, await route(req));
    } catch (e) {
      if (e instanceof ValidationError) return send(res, 422, { error: 'The SQL was rejected.', problems: e.problems });
      if (e instanceof HttpError || e instanceof TranslationError || e instanceof EmachineError) {
        return send(res, e.status, { error: e.message, ...(e.details ? { details: e.details } : {}) });
      }
      console.error(e);
      send(res, 500, { error: 'Internal error.' });
    }
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const handler = createApp();
  createServer(handler).listen(defaultConfig.port, defaultConfig.host, () => {
    console.log(`nl2sql listening on http://${defaultConfig.host}:${defaultConfig.port} (model ${defaultConfig.model})`);
  });
}
