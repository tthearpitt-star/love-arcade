// Runs database migrations and seeds static data, then exits.
// Usage: DATABASE_URL=postgres://... npm run migrate   (or without it for SQLite)
import { openDb, db } from '../server/db/index.js';
import { seedStatic } from '../server/progress.js';

await openDb();
await seedStatic();
console.log(`✅ Database ready (${db.kind})`);
await db.close();
process.exit(0);
