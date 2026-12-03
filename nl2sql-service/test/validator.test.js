import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadSchema, renderSchema } from '../src/schema.js';
import { validateSql, ValidationError } from '../src/validator.js';

const blockedColumns = [{ table: 'employees', column: 'Social Security/Social Insurance Number' }];
const tables = loadSchema(fileURLToPath(new URL('../schema/stockham_schema.sql', import.meta.url)), blockedColumns);
const opts = { tables, blockedColumns, maxRows: 1000 };

const ok = (sql) => validateSql(sql, opts);
const rejects = (sql, re) =>
  assert.throws(() => ok(sql), (e) => e instanceof ValidationError && e.problems.some((p) => re.test(p)), sql);

test('schema: all tables parsed, sensitive column hidden, enum case kept', () => {
  assert.equal(Object.keys(tables).length, 29);
  assert.ok(!tables.employees.columns.some((c) => /social/i.test(c.name)));
  const text = renderSchema(tables);
  assert.match(text, /status enum\('Draft','Submitted','Approved'\) NOT NULL/);
  assert.match(text, /FK \(tag_id\) -> tags\(Id\)/);
  assert.doesNotMatch(text, /@/); // no DEFAULT values (some hold email addresses)
});

test('accepts compound selects: joins, group by, having, order, CTE, window, union, subquery', () => {
  for (const sql of [
    `SELECT t.tag_number, SUM(COALESCE(tl.regularhours,0)) AS hrs FROM tags t LEFT JOIN tag_labor tl ON tl.tag_id = t.Id
     WHERE t.status = 'Draft' GROUP BY t.Id, t.tag_number HAVING SUM(tl.regularhours) > 8 ORDER BY hrs DESC LIMIT 10`,
    `WITH c AS (SELECT t.JobNo, COUNT(*) AS n FROM tags t GROUP BY t.JobNo)
     SELECT j.JobName, c.n, RANK() OVER (ORDER BY c.n DESC) AS r FROM c JOIN job j ON j.JobNo = c.JobNo`,
    `SELECT t.Id FROM tags t UNION ALL SELECT j.Id FROM job j`,
    `SELECT d.x FROM (SELECT t.Id AS x FROM tags t) AS d`,
    `SELECT t.tag_number FROM tags t WHERE t.Id IN (SELECT tl.tag_id FROM tag_labor tl WHERE tl.overtime > 2)`,
    `SELECT CONCAT(e.First, ' ', e.Last) AS name FROM employees e WHERE e.Status = 'Active Status'`,
  ]) {
    const r = ok(sql);
    assert.match(r.sql, /LIMIT \d+/);
  }
});

test('adds a LIMIT when missing and lowers one that is too large', () => {
  assert.equal(ok('SELECT t.Id FROM tags t;').sql, 'SELECT t.Id FROM tags t\nLIMIT 1000');
  assert.match(ok('SELECT t.Id FROM tags t LIMIT 50000').sql, /LIMIT 1000$/);
  assert.match(ok('SELECT t.Id FROM tags t LIMIT 20, 50000').sql, /LIMIT 20, 1000$/);
  const keep = ok('SELECT t.Id FROM tags t LIMIT 5');
  assert.equal(keep.limitApplied, false);
  assert.match(ok('SELECT t.Id FROM tags t UNION SELECT j.Id FROM job j LIMIT 99999').sql, /LIMIT 1000$/);
});

test('rejects writes and multiple statements', () => {
  rejects('DELETE FROM tags', /Only SELECT/);
  rejects("UPDATE tags SET status='Approved'", /Only SELECT/);
  rejects('SELECT 1; DROP TABLE tags', /one statement/);
  rejects('DROP TABLE tags', /Only SELECT/);
});

test('rejects unknown tables and columns', () => {
  rejects('SELECT x.a FROM invoices x', /Unknown table: invoices/);
  rejects('SELECT t.amount FROM tags t', /Unknown column: tags.amount/);
  rejects('SELECT * FROM information_schema.tables', /system schemas|Database/);
});

test('protects the SSN column', () => {
  rejects('SELECT e.`Social Security/Social Insurance Number` FROM employees e', /may not be queried/);
  rejects('SELECT * FROM employees', /SELECT \* is not allowed on employees/);
  rejects('SELECT e.* FROM employees e', /SELECT \* is not allowed on employees/);
  assert.ok(ok('SELECT t.* FROM tags t'));
});

test('rejects dangerous functions', () => {
  rejects("SELECT LOAD_FILE('/etc/passwd') AS f FROM tags t", /LOAD_FILE/);
  rejects('SELECT SLEEP(10) FROM tags t', /sleep/);
  rejects("SELECT t.Id FROM tags t INTO OUTFILE '/tmp/x'", /OUTFILE/);
  rejects('SELECT t.Id FROM tags t FOR UPDATE', /locking/);
});
