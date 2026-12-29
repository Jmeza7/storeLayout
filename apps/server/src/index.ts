import { buildApp } from './app.ts';
import { defaultDbPath, openDatabase } from './db/connection.ts';

const db = openDatabase(defaultDbPath());
const app = buildApp(db, { logger: true });
app.addHook('onClose', () => db.close());

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close().then(() => process.exit(0)));
}

await app.listen({
  host: process.env['HOST'] ?? '127.0.0.1',
  port: Number(process.env['PORT'] ?? 3001),
});
