import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, tx } from '../src/db.js';

const dir = fileURLToPath(new URL('.', import.meta.url));

await tx(async (db) => {
  await db.query(readFileSync(join(dir, 'schema.sql'), 'utf8'));
  await db.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  const migDir = join(dir, 'migrations');
  if (existsSync(migDir)) {
    const files = readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort();
    for (const f of files) {
      const { rowCount } = await db.query('SELECT 1 FROM schema_migrations WHERE filename = $1', [f]);
      if (rowCount === 0) {
        await db.query(readFileSync(join(migDir, f), 'utf8'));
        await db.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [f]);
        console.log(`Migrasi diterapkan: ${f}`);
      }
    }
  }
});

console.log('Skema database dan migrasi siap.');
await pool.end();
