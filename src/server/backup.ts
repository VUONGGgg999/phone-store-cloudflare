import Database from 'better-sqlite3';
import { getConfig } from './env.js';

async function main() {
  const target = process.argv[2] || '/app/data/backup.db';
  const { databasePath } = getConfig();
  const db = new Database(databasePath, { readonly: true });
  await db.backup(target);
  db.close();
  console.log(`[Backup] SQLite online backup written to ${target}`);
}

main().catch((err) => {
  console.error('[Backup] failed:', err);
  process.exit(1);
});
