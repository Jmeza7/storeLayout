import { defaultDbPath, openDatabase } from '../db/connection.ts';
import { isEmpty, seedDatabase } from './seed.ts';

const path = defaultDbPath();
const reset = process.argv.includes('--reset');
const db = openDatabase(path);

if (!reset && !isEmpty(db)) {
  console.error(`${path} already has data. Run "npm run seed -- --reset" to delete it and start again.`);
  process.exitCode = 1;
} else {
  seedDatabase(db, { reset });
  console.log(`Sample store created in ${path}`);
}
db.close();
