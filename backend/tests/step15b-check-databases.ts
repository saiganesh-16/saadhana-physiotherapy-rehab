import dotenv from 'dotenv';
import path from 'path';
import { Client } from 'pg';

dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });

async function checkDatabases() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    throw new Error('DATABASE_URL is not defined in environment');
  }

  // Connect to the maintenance 'postgres' database using the configured host/port/credentials
  const url = new URL(dbUrl);
  url.pathname = '/postgres';

  const client = new Client({
    connectionString: url.toString()
  });

  try {
    await client.connect();
    const res = await client.query("SELECT datname FROM pg_database WHERE datname LIKE 'saadhana%' ORDER BY datname;");
    console.log('DATABASES_FOUND:');
    for (const row of res.rows) {
      console.log(`- ${row.datname}`);
    }
  } finally {
    await client.end();
  }
}

checkDatabases().catch((err) => {
  console.error('Error checking databases:', err.message);
  process.exit(1);
});
