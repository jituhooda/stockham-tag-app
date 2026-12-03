# nl2sql-service

Ask questions about the Stockham eMachine database in plain English and get back one MySQL query,
checked and ready to run, with filters, joins, GROUP BY / HAVING, ORDER BY, CTEs, window functions
and subqueries as the question needs. It can also run the query on eMachine and return the rows.

```
question ──▶ Claude (schema + business notes, JSON output) ──▶ validator ──▶ SQL
                     ▲                                             │
                     └──── rejected? problems sent back (max 2) ◀──┘
                                                                   └──▶ eMachine model_query (optional) ──▶ rows
```

It is a separate Node service because it needs an Anthropic API key, which must never be built
into the browser app.

## Run

```bash
cd nl2sql-service
npm install
cp .env.example .env        # set ANTHROPIC_API_KEY
node --env-file=.env src/server.js
```

## API

| Call | Body | Returns |
| --- | --- | --- |
| `POST /v1/translate` | `{"question": "...", "maxRows"?: 100}` | SQL, explanation, assumptions |
| `POST /v1/query` | same | the above plus `rows` from eMachine |
| `POST /v1/run` | `{"sql": "SELECT ..."}` | validates SQL you wrote or edited, then runs it |
| `GET /v1/schema` | | the schema text the model sees |
| `GET /health` | | |

`/v1/query` and `/v1/run` use the caller's `Authorization: Bearer <eMachine token>` (falling back to
`EMACHINE_TOKEN`). When `NL2SQL_SERVICE_KEY` is set, `/v1/*` needs `X-Service-Key`.

```bash
curl -s localhost:8787/v1/translate -H 'Content-Type: application/json' \
  -d '{"question":"Top 5 trades by total hours on approved tags this year"}'
```

A response looks like this (illustrative):

```json
{
  "status": "ok",
  "sql": "SELECT TRIM(SUBSTRING_INDEX(tr.TradeName, ':', 1)) AS trade, SUM(...) AS total_hours FROM tag_labor tl JOIN tags t ... GROUP BY ... ORDER BY total_hours DESC LIMIT 5",
  "explanation": "The five trades with the most labor hours on approved tags since January 1.",
  "assumptions": ["'This year' means tag_date in the current calendar year", "Total hours = regular + overtime + doubletime"],
  "tables": ["tag_labor", "tags", "trade"],
  "rowLimitApplied": false,
  "attempts": 1
}
```

`status` can also be `needs_clarification` (with `clarificationQuestion`) or `unanswerable`
(for data that is not in the schema, or a request to change data).

## Safety

eMachine's `model_query` runs whatever SQL it receives, deletes included, so every query passes
`src/validator.js` before it is returned or run:

- one statement, SELECT only (WITH, UNION, subqueries allowed); no INTO OUTFILE, LOAD_FILE, SLEEP,
  locking reads or system schemas
- only tables in the schema; qualified columns must exist (catches invented columns, which go back to the model)
- `employees.Social Security/Social Insurance Number` is hidden from the model and refused, as is
  `SELECT *` on `employees`; add more with `NL2SQL_BLOCKED_COLUMNS`
- a LIMIT of at most `NL2SQL_MAX_ROWS` is always added or enforced

The validator is a guard, not a permission system. If eMachine can give this service a read-only
database user, use one.

## Teaching it about the data

- `schema/stockham_schema.sql`: the mysqldump schema. Replace it when tables change.
- `schema/semantics.md`: join paths that are not declared as foreign keys and what columns mean
  (`tag_other_expenses.qty` is a dollar amount, trade names are split on `:`, and so on).
  Most wrong answers are fixed by adding a line here. Lines marked "likely" are guesses to confirm.
- Example question/SQL pairs are in `src/prompt.js`.

## Model and cost

Claude Opus 5.5 at effort `high` (`NL2SQL_MODEL`, `NL2SQL_EFFORT`). The schema and notes (about 5k
tokens) are a fixed system prompt, so they are served from the prompt cache on repeated questions;
`usage` in each response shows the cache reads. Refusal fallback is on (`fallbacks: "default"`).

## Tests

```bash
npm test     # validator + API with a fake model and a fake eMachine; no network
```
