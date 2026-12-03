/**
 * Question in plain English -> validated MySQL SELECT.
 *
 * One Claude call returns JSON (structured output). The validator checks the SQL; if it is rejected,
 * Claude gets the problems and tries again, up to config.maxRepairs times.
 */
import Anthropic from '@anthropic-ai/sdk';
import { buildSystemPrompt, buildUserMessage, OUTPUT_SCHEMA } from './prompt.js';
import { renderSchema } from './schema.js';
import { validateSql, ValidationError } from './validator.js';

export class TranslationError extends Error {
  constructor(message, { status = 502, details } = {}) {
    super(message);
    this.name = 'TranslationError';
    this.status = status;
    this.details = details;
  }
}

export function createTranslator({ client = new Anthropic(), tables, semantics, config }) {
  // Built once: identical bytes on every request keep the prompt cache warm.
  const system = [
    {
      type: 'text',
      text: buildSystemPrompt({ schemaText: renderSchema(tables), semantics, maxRows: config.maxRows }),
      cache_control: { type: 'ephemeral' },
    },
  ];

  async function ask(question, previous) {
    let response;
    try {
      response = await client.beta.messages.create({
        model: config.model,
        max_tokens: 16000,
        // If the model declines, the API retries the same request on a fallback model.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: {
          effort: config.effort,
          format: { type: 'json_schema', schema: OUTPUT_SCHEMA },
        },
        system,
        messages: [{ role: 'user', content: buildUserMessage(question, previous) }],
      });
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) throw new TranslationError('The language model is busy; try again shortly.', { status: 503 });
      if (e instanceof Anthropic.AuthenticationError) throw new TranslationError('The service has no valid Anthropic credentials.', { status: 500 });
      if (e instanceof Anthropic.BadRequestError) throw new TranslationError(`The language model rejected the request: ${e.message}`, { status: 500 });
      if (e instanceof Anthropic.APIError) throw new TranslationError(`Language model error (${e.status ?? 'network'}): ${e.message}`);
      throw e;
    }

    if (response.stop_reason === 'refusal') {
      throw new TranslationError('The language model declined this question.', { status: 422, details: response.stop_details });
    }
    if (response.stop_reason === 'max_tokens') {
      throw new TranslationError('The language model ran out of room before finishing the query.');
    }
    const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    let out;
    try {
      out = JSON.parse(text);
    } catch {
      throw new TranslationError('The language model returned something that is not JSON.');
    }
    return { out, usage: response.usage, model: response.model };
  }

  /**
   * @param {string} question
   * @param {{ maxRows?: number }} [opts]
   */
  async function translate(question, { maxRows = config.maxRows } = {}) {
    const rowCap = Math.max(1, Math.min(maxRows, config.maxRows));
    const attempts = [];
    let previous;

    for (let i = 0; i <= config.maxRepairs; i++) {
      const { out, usage, model } = await ask(question, previous);
      attempts.push({ usage, model });

      if (out.status !== 'ok') {
        return {
          status: out.status,
          sql: null,
          explanation: out.explanation,
          assumptions: out.assumptions,
          clarificationQuestion: out.clarification_question || null,
          attempts: attempts.length,
          usage: sumUsage(attempts),
        };
      }

      try {
        const checked = validateSql(out.sql, { tables, blockedColumns: config.blockedColumns, maxRows: rowCap });
        return {
          status: 'ok',
          sql: checked.sql,
          explanation: out.explanation,
          assumptions: out.assumptions,
          tables: checked.tables,
          rowLimitApplied: checked.limitApplied,
          clarificationQuestion: null,
          attempts: attempts.length,
          usage: sumUsage(attempts),
        };
      } catch (e) {
        if (!(e instanceof ValidationError)) throw e;
        previous = { sql: out.sql, problems: e.problems };
      }
    }
    throw new TranslationError('Could not produce a query that passes validation.', {
      status: 422,
      details: { lastSql: previous.sql, problems: previous.problems },
    });
  }

  return { translate, systemPrompt: system[0].text };
}

function sumUsage(attempts) {
  const keys = ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens'];
  const total = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const a of attempts) for (const k of keys) total[k] += a.usage?.[k] ?? 0;
  return total;
}
