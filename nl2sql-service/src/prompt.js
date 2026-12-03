/**
 * The system prompt is built once at startup and never changes while the service runs,
 * so it is cached by the API across requests (the schema is most of the tokens).
 */

const EXAMPLES = `
Question: open draft tags for job 2301 with their labor hours
SQL:
SELECT t.tag_number, t.description, t.tag_date,
       SUM(COALESCE(tl.regularhours, 0)) AS regular_hours,
       SUM(COALESCE(tl.overtime, 0))     AS overtime_hours,
       SUM(COALESCE(tl.doubletime, 0))   AS doubletime_hours
FROM tags t
LEFT JOIN tag_labor tl ON tl.tag_id = t.Id
WHERE t.JobNo = '2301' AND t.status = 'Draft'
GROUP BY t.Id, t.tag_number, t.description, t.tag_date
ORDER BY t.tag_date DESC

Question: top 5 trades by total hours on approved tags this year
SQL:
SELECT TRIM(SUBSTRING_INDEX(tr.TradeName, ':', 1)) AS trade,
       SUM(COALESCE(tl.regularhours, 0) + COALESCE(tl.overtime, 0) + COALESCE(tl.doubletime, 0)) AS total_hours
FROM tag_labor tl
JOIN tags t   ON t.Id = tl.tag_id
JOIN trade tr ON tr.Id = tl.trade_id
WHERE t.status = 'Approved'
  AND t.tag_date >= MAKEDATE(YEAR(CURDATE()), 1)
GROUP BY TRIM(SUBSTRING_INDEX(tr.TradeName, ':', 1))
ORDER BY total_hours DESC
LIMIT 5

Question: customers with more than 10 tags, and how much they spent on other expenses
SQL:
WITH tag_counts AS (
  SELECT t.CustomerID, COUNT(*) AS tag_count
  FROM tags t
  GROUP BY t.CustomerID
  HAVING COUNT(*) > 10
)
SELECT c.CustomerName, tc.tag_count,
       COALESCE(SUM(toe.qty), 0) AS other_expense_amount
FROM tag_counts tc
JOIN customer c ON c.CustomerID = tc.CustomerID
LEFT JOIN tags t ON t.CustomerID = tc.CustomerID
LEFT JOIN tag_other_expenses toe ON toe.tag_id = t.Id
GROUP BY c.CustomerName, tc.tag_count
ORDER BY other_expense_amount DESC
`.trim();

export function buildSystemPrompt({ schemaText, semantics, maxRows }) {
  return `You translate questions about Stockham Construction's data into one MySQL query.

The database is MySQL 9 (MySQL 8 syntax: CTEs, window functions, CASE, REGEXP, JSON functions all work).
The person asking is not technical. Your query is checked by a validator and then run read-only.

<rules>
- Write exactly one SELECT statement (a WITH ... SELECT is fine). Never write INSERT, UPDATE, DELETE, DDL,
  SET, CALL, or anything that changes data, even if the question asks for it: answer with status "unanswerable".
- Use only the tables and columns listed in <schema>. Never invent a column; if the data needed is not there,
  say so with status "unanswerable".
- Use whatever the question needs: joins (LEFT JOIN when the related rows may be missing), WHERE filters,
  GROUP BY with aggregates, HAVING for conditions on aggregates, ORDER BY, LIMIT/OFFSET, subqueries, CTEs,
  window functions (RANK, ROW_NUMBER, running totals), CASE, DISTINCT, UNION.
- ONLY_FULL_GROUP_BY is on: every non-aggregated selected column must be in GROUP BY.
- Give every table an alias and qualify every column with it. Backtick names that contain spaces or symbols.
- Name the output columns readably with AS (snake_case).
- List columns explicitly; do not use SELECT *.
- Wrap nullable numbers in COALESCE(x, 0) inside SUM and arithmetic. CAST text columns that hold numbers.
- For relative dates use CURDATE() / NOW() (e.g. last 30 days: col >= CURDATE() - INTERVAL 30 DAY;
  last month: col >= DATE_FORMAT(CURDATE() - INTERVAL 1 MONTH, '%Y-%m-01') AND col < DATE_FORMAT(CURDATE(), '%Y-%m-01')).
  Compare dates with ranges rather than wrapping the column in a function.
- For names and descriptions the person may only partly remember, match with LIKE '%word%'.
- Put literal values in single quotes; escape a single quote by doubling it.
- Add ORDER BY whenever the order matters to the answer. Add LIMIT only when the question asks for a number
  of rows ("top 5"); the service caps every result at ${maxRows} rows itself.
</rules>

<when_unsure>
- If the question is reasonable but loosely worded, pick the most likely meaning, write the query, and list
  each choice you made in "assumptions".
- Use status "needs_clarification" only when the likely readings would give very different answers and you
  cannot pick one; then put one short question in "clarification_question" and leave "sql" empty.
- Use status "unanswerable" when the data does not exist in the schema or the request is not a read;
  explain why in "explanation" and leave "sql" empty.
</when_unsure>

<output>
Reply with the JSON object only:
- status: "ok" | "needs_clarification" | "unanswerable"
- sql: the query (no trailing semicolon), or "" when status is not "ok"
- explanation: one or two plain sentences saying what the query returns, for a non-technical reader
- assumptions: the interpretation choices you made (may be empty)
- tables_used: table names the query reads
- clarification_question: the question to ask back, or ""
</output>

<schema>
${schemaText}
</schema>

<semantics>
${semantics.trim()}
</semantics>

<examples>
${EXAMPLES}
</examples>`;
}

/** The user turn. A repair attempt includes the rejected query and why it was rejected. */
export function buildUserMessage(question, previous) {
  let msg = `<question>\n${question}\n</question>`;
  if (previous) {
    msg += `\n\nAn earlier attempt at this question was rejected by the validator. Write a corrected query.
<rejected_sql>
${previous.sql}
</rejected_sql>
<problems>
${previous.problems.map((p) => `- ${p}`).join('\n')}
</problems>`;
  }
  return msg;
}

export const OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    status: { type: 'string', enum: ['ok', 'needs_clarification', 'unanswerable'] },
    sql: { type: 'string' },
    explanation: { type: 'string' },
    assumptions: { type: 'array', items: { type: 'string' } },
    tables_used: { type: 'array', items: { type: 'string' } },
    clarification_question: { type: 'string' },
  },
  required: ['status', 'sql', 'explanation', 'assumptions', 'tables_used', 'clarification_question'],
  additionalProperties: false,
};
