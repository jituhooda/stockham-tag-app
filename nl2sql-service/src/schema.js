/**
 * Reads the mysqldump schema file and turns it into a compact text description for the model.
 *
 * Only names, types, keys and foreign keys are kept. Column DEFAULT values are dropped on purpose:
 * they add tokens, tell the model nothing useful, and some of them hold personal data.
 */
import { readFileSync } from 'node:fs';

const TABLE_RE = /CREATE TABLE `([^`]+)` \(([\s\S]*?)\n\)\s*ENGINE/g;
const COLUMN_RE = /^`([^`]+)`\s+([a-z]+(?:\([^)]*\))?(?:\s+unsigned)?)(.*)$/i;
const KEY_COLS_RE = /\(([^)]*)\)/;

const splitCols = (s) => s.split(',').map((c) => c.trim().replace(/`/g, '')).filter(Boolean);

/** Parse CREATE TABLE statements into { tableName: { columns, primaryKey, unique, foreignKeys } }. */
export function parseSchema(sqlText) {
  const tables = {};
  for (const [, name, body] of sqlText.matchAll(TABLE_RE)) {
    const table = { name, columns: [], primaryKey: [], unique: [], foreignKeys: [] };
    for (const raw of body.split('\n')) {
      const line = raw.trim().replace(/,$/, '');
      if (!line) continue;
      const col = line.match(COLUMN_RE);
      if (col) {
        const [, colName, type, rest] = col;
        table.columns.push({ name: colName, type: type.replace(/^[a-z]+/i, (w) => w.toLowerCase()), notNull: /NOT NULL/i.test(rest) });
      } else if (line.startsWith('PRIMARY KEY')) {
        table.primaryKey = splitCols(line.match(KEY_COLS_RE)[1]);
      } else if (line.startsWith('UNIQUE KEY')) {
        table.unique.push(splitCols(line.match(KEY_COLS_RE)[1]));
      } else if (line.startsWith('CONSTRAINT') && line.includes('FOREIGN KEY')) {
        const m = line.match(/FOREIGN KEY \(([^)]*)\) REFERENCES `([^`]+)` \(([^)]*)\)/);
        if (m) table.foreignKeys.push({ columns: splitCols(m[1]), refTable: m[2], refColumns: splitCols(m[3]) });
      }
    }
    tables[name] = table;
  }
  return tables;
}

/**
 * Remove columns the service must never expose. `blocked` entries are "table.column".
 * Returns a new object; the input is not changed.
 */
export function withoutBlockedColumns(tables, blocked) {
  const out = {};
  for (const [name, t] of Object.entries(tables)) {
    const hidden = new Set(blocked.filter((b) => b.table === name).map((b) => b.column.toLowerCase()));
    out[name] = { ...t, columns: t.columns.filter((c) => !hidden.has(c.name.toLowerCase())) };
  }
  return out;
}

const ident = (n) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(n) ? n : `\`${n}\``);

/** One block per table, e.g. `tags: Id int PK, tag_number varchar(20) NOT NULL UNIQUE, ...` */
export function renderSchema(tables) {
  return Object.values(tables)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((t) => {
      const uniqueSingles = new Set(t.unique.filter((u) => u.length === 1).map((u) => u[0]));
      const cols = t.columns.map((c) => {
        const tags = [];
        if (t.primaryKey.includes(c.name)) tags.push('PK');
        else if (c.notNull) tags.push('NOT NULL');
        if (uniqueSingles.has(c.name)) tags.push('UNIQUE');
        return `  ${ident(c.name)} ${c.type}${tags.length ? ' ' + tags.join(' ') : ''}`;
      });
      const extra = [
        ...t.unique.filter((u) => u.length > 1).map((u) => `  UNIQUE (${u.join(', ')})`),
        ...t.foreignKeys.map((fk) => `  FK (${fk.columns.join(', ')}) -> ${fk.refTable}(${fk.refColumns.join(', ')})`),
      ];
      return `TABLE ${t.name}\n${[...cols, ...extra].join('\n')}`;
    })
    .join('\n\n');
}

export function loadSchema(path, blocked = []) {
  const tables = withoutBlockedColumns(parseSchema(readFileSync(path, 'utf8')), blocked);
  if (!Object.keys(tables).length) throw new Error(`No CREATE TABLE statements found in ${path}`);
  return tables;
}
