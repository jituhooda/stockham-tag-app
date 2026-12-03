/**
 * Checks a generated query before anyone runs it. eMachine's model_query endpoint executes whatever SQL it is
 * given (deletes included), so this is the only thing standing between a question and a write.
 *
 * Rules:
 *  - exactly one statement, and it is a SELECT (CTEs, subqueries, UNION, window functions are fine)
 *  - only tables from the schema (or CTE / derived-table names defined in the query)
 *  - qualified columns must exist on their table (catches invented columns)
 *  - blocked columns never appear, and `*` is not allowed on a table that has a blocked column
 *  - no file, lock, sleep or system functions; no INTO OUTFILE / FOR UPDATE
 *  - a LIMIT no larger than maxRows is always present (added or lowered when needed)
 */
import pkg from 'node-sql-parser';

const { Parser } = pkg;
const parser = new Parser();
const OPT = { database: 'MySQL' };

const FORBIDDEN = [
  [/\binto\s+(out|dump)file\b/i, 'INTO OUTFILE / DUMPFILE'],
  [/\binto\s+@/i, 'SELECT ... INTO variables'],
  [/\bload_file\s*\(/i, 'LOAD_FILE()'],
  [/\b(sleep|benchmark|get_lock|release_lock|release_all_locks)\s*\(/i, 'sleep / lock functions'],
  [/\bfor\s+update\b|\block\s+in\s+share\s+mode\b|\bfor\s+share\b/i, 'locking reads'],
  [/\b(information_schema|performance_schema|mysql|sys)\s*\./i, 'system schemas'],
];

export class ValidationError extends Error {
  constructor(problems) {
    super(problems.join('; '));
    this.name = 'ValidationError';
    this.problems = problems;
  }
}

/** Names defined by WITH clauses anywhere in the query (they show up in tableList like real tables). */
function collectCteNames(node, out = new Set()) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    node.forEach((n) => collectCteNames(n, out));
    return out;
  }
  if (node.type === 'select' && Array.isArray(node.with)) {
    for (const w of node.with) {
      const n = w?.name?.value ?? w?.name;
      if (typeof n === 'string') out.add(n.toLowerCase());
    }
  }
  for (const v of Object.values(node)) if (v && typeof v === 'object') collectCteNames(v, out);
  return out;
}

/** Aliases given to derived tables: FROM (SELECT ...) AS d */
function collectDerivedAliases(node, out = new Set()) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    node.forEach((n) => collectDerivedAliases(n, out));
    return out;
  }
  if (node.expr?.ast && typeof node.as === 'string') out.add(node.as.toLowerCase());
  for (const v of Object.values(node)) if (v && typeof v === 'object') collectDerivedAliases(v, out);
  return out;
}

/** The node that owns the query's final LIMIT (the last part of a UNION chain). */
function lastInChain(ast) {
  let n = ast;
  while (n._next) n = n._next;
  return n;
}

function limitCount(node) {
  const v = node.limit?.value;
  if (!Array.isArray(v) || !v.length) return null;
  const countNode = node.limit.seperator === ',' ? v[1] : v[0];
  return countNode;
}

/**
 * @param {string} sql
 * @param {{ tables: Record<string, {columns: {name: string}[]}>, blockedColumns: {table: string, column: string}[], maxRows: number }} opts
 * @returns {{ sql: string, tables: string[], limitApplied: boolean }}
 */
export function validateSql(sql, { tables, blockedColumns, maxRows }) {
  const problems = [];
  let text = String(sql ?? '').trim().replace(/;+\s*$/, '');
  if (!text) throw new ValidationError(['The query is empty.']);

  for (const [re, label] of FORBIDDEN) if (re.test(text)) problems.push(`Not allowed: ${label}.`);
  for (const b of blockedColumns) {
    if (text.toLowerCase().includes(b.column.toLowerCase())) problems.push(`Column ${b.table}.${b.column} may not be queried.`);
  }

  let parsed;
  try {
    parsed = parser.parse(text, OPT);
  } catch (e) {
    throw new ValidationError([...problems, `The query is not valid MySQL the validator can read: ${e.message.split('\n')[0]}`]);
  }
  const statements = Array.isArray(parsed.ast) ? parsed.ast : [parsed.ast];
  if (statements.length !== 1) problems.push('Exactly one statement is allowed.');
  const ast = statements[0];
  if (ast?.type !== 'select') {
    throw new ValidationError([...problems, `Only SELECT queries are allowed (got ${String(ast?.type).toUpperCase()}).`]);
  }

  const known = new Map(Object.keys(tables).map((t) => [t.toLowerCase(), t]));
  const localNames = new Set([...collectCteNames(ast), ...collectDerivedAliases(ast)]);
  const used = new Set();

  for (const entry of parsed.tableList) {
    const [action, db, name] = entry.split('::');
    if (action.toLowerCase() !== 'select') problems.push(`Only reads are allowed (found ${action}).`);
    if (db && db !== 'null' && db.toLowerCase() !== 'stockham') problems.push(`Database ${db} is not allowed.`);
    const lower = name.toLowerCase();
    if (known.has(lower)) used.add(known.get(lower));
    else if (!localNames.has(lower)) problems.push(`Unknown table: ${name}.`);
  }

  const blockedByTable = new Map();
  for (const b of blockedColumns) blockedByTable.set(b.table.toLowerCase(), b.column);

  for (const entry of parsed.columnList) {
    const [, table, column] = entry.split('::');
    const tLower = table?.toLowerCase();
    if (column === '(.*)') {
      // SELECT * or t.*: refuse when it would reach a table with a hidden column.
      const reach = tLower && tLower !== 'null' ? [tLower] : [...used].map((u) => u.toLowerCase());
      for (const t of reach) {
        if (blockedByTable.has(t)) problems.push(`List ${t} columns explicitly; SELECT * is not allowed on ${t}.`);
      }
      continue;
    }
    if (!tLower || tLower === 'null' || !known.has(tLower)) continue;
    const def = tables[known.get(tLower)];
    if (!def.columns.some((c) => c.name.toLowerCase() === column.toLowerCase())) {
      problems.push(`Unknown column: ${known.get(tLower)}.${column}.`);
    }
  }

  if (problems.length) throw new ValidationError([...new Set(problems)]);

  // Row cap.
  const tail = lastInChain(ast);
  const count = limitCount(tail);
  let limitApplied = false;
  if (!count) {
    text = `${text}\nLIMIT ${maxRows}`;
    limitApplied = true;
  } else if (count.type === 'number' && count.value > maxRows) {
    count.value = maxRows;
    text = parser.sqlify(ast, OPT);
    limitApplied = true;
  } else if (count.type !== 'number') {
    throw new ValidationError(['LIMIT must be a plain number.']);
  }

  return { sql: text, tables: [...used].sort(), limitApplied };
}
