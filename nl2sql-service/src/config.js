import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const env = process.env;

const int = (v, d) => (v === undefined || v === '' ? d : Number.parseInt(v, 10));
const list = (v) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : []);

export const config = {
  port: int(env.PORT, 8787),
  host: env.HOST || '0.0.0.0',

  /** If set, callers must send it in the X-Service-Key header. */
  serviceKey: env.NL2SQL_SERVICE_KEY || '',
  corsOrigins: list(env.CORS_ORIGINS),

  schemaPath: env.SCHEMA_PATH || resolve(root, 'schema/stockham_schema.sql'),
  semanticsPath: env.SEMANTICS_PATH || resolve(root, 'schema/semantics.md'),

  model: env.NL2SQL_MODEL || 'claude-opus-5-5',
  /** low | medium | high | xhigh | max. Higher = better on hard questions, slower and costlier. */
  effort: env.NL2SQL_EFFORT || 'high',
  /** How many times the model may fix a query the validator rejected. */
  maxRepairs: int(env.NL2SQL_MAX_REPAIRS, 2),

  /** Every query returned is capped to this many rows. */
  maxRows: int(env.NL2SQL_MAX_ROWS, 1000),

  /** Columns that may never appear in a query (and are hidden from the model). */
  blockedColumns: [
    { table: 'employees', column: 'Social Security/Social Insurance Number' },
    ...list(env.NL2SQL_BLOCKED_COLUMNS).map((s) => {
      const i = s.indexOf('.');
      return { table: s.slice(0, i), column: s.slice(i + 1) };
    }),
  ],

  emachine: {
    baseUrl: (env.EMACHINE_BASE_URL || 'https://emachine.instantar.io').replace(/\/$/, ''),
    queryPath: env.EMACHINE_QUERY_PATH || '/datamodel/api/model_query',
    /** Fallback token. Callers normally send their own in `Authorization: Bearer ...`. */
    token: env.EMACHINE_TOKEN || '',
    timeoutMs: int(env.EMACHINE_TIMEOUT_MS, 30000),
  },
};
