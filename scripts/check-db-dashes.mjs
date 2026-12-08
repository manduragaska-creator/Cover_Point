/**
 * Verifies that no long dashes or ellipsis characters survive in the database.
 * Run after seeding: node scripts/check-db-dashes.mjs
 */
import { all, closeDb } from '../server/src/db.js';

const TABLES = [
  ['boards', ['name', 'description']],
  ['groups', ['name']],
  ['columns', ['title']],
  ['items', ['name']],
  ['comments', ['body']],
  ['activities', ['payload']],
  ['notifications', ['title', 'body']],
  ['users', ['name', 'title']],
  ['templates', ['name', 'description']],
];

const BAD = /[\u2014\u2013\u2012\u2015\u2026]/;
const problems = [];

for (const [table, columns] of TABLES) {
  for (const column of columns) {
    const rows = await all(`SELECT id, ${column} AS value FROM ${table} WHERE ${column} IS NOT NULL`);
    for (const row of rows) {
      if (BAD.test(String(row.value))) {
        problems.push(`${table}.${column} (${row.id}): ${String(row.value).slice(0, 90)}`);
      }
    }
  }
}

await closeDb();

if (problems.length) {
  console.log(`\n${problems.length} row(s) still contain long dashes:`);
  problems.forEach((p) => console.log('  ' + p));
  process.exitCode = 1;
} else {
  console.log('\nDatabase is clean. No long dashes or ellipsis characters found.');
}
