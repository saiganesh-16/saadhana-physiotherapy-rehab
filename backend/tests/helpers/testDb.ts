import dotenv from 'dotenv';
import path from 'path';
import { Client } from 'pg';

dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });

const FORBIDDEN_DATABASES = [
  'saadhana_clinic',
  'saadhana_clinic_restore_test',
  'postgres'
];

export function assertSafeTestDatabaseUrl(urlStr: string, expectedDbName: string) {
  const parsed = new URL(urlStr);

  // 1. Host and port validation
  if (parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
    throw new Error(`CRITICAL TEST ABORT: Target host must be localhost, found: ${parsed.hostname}`);
  }
  if (parsed.port !== '5432' && parsed.port !== '') {
    throw new Error(`CRITICAL TEST ABORT: Target port must be 5432, found: ${parsed.port}`);
  }

  // 2. Database name extraction
  const targetDb = parsed.pathname.replace(/^\//, '');

  // 3. Strict match against created unique database name
  if (targetDb !== expectedDbName) {
    throw new Error(`CRITICAL TEST ABORT: Target DB "${targetDb}" does not match created test DB "${expectedDbName}"`);
  }

  // 4. Explicit forbidden database rejection
  if (FORBIDDEN_DATABASES.includes(targetDb)) {
    throw new Error(`CRITICAL TEST ABORT: Refusing connection to protected database: ${targetDb}`);
  }
}

export interface TestDatabaseContext {
  testDbName: string;
  testDbUrl: string;
  cleanup: () => Promise<void>;
}

export async function createIsolatedTestDatabase(): Promise<TestDatabaseContext> {
  const baseDbUrl = process.env.DATABASE_URL;
  if (!baseDbUrl) {
    throw new Error('DATABASE_URL is not defined in environment');
  }

  const parsedBase = new URL(baseDbUrl);
  if (parsedBase.hostname !== 'localhost' && parsedBase.hostname !== '127.0.0.1') {
    throw new Error(`CRITICAL TEST ABORT: Configured host must be localhost, found: ${parsedBase.hostname}`);
  }

  // Unique DB name per run
  const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  const testDbName = `saadhana_test_15c_${uniqueSuffix}`;

  // Maintenance URL (strictly 'postgres' db)
  const maintUrl = new URL(baseDbUrl);
  maintUrl.pathname = '/postgres';

  // Effective test database URL
  const testUrl = new URL(baseDbUrl);
  testUrl.pathname = `/${testDbName}`;

  // Assert target URL before touching anything
  assertSafeTestDatabaseUrl(testUrl.toString(), testDbName);

  const maintClient = new Client({ connectionString: maintUrl.toString() });
  await maintClient.connect();

  let dbCreated = false;
  try {
    // Check if by any astronomical chance it exists
    const checkRes = await maintClient.query('SELECT datname FROM pg_database WHERE datname = $1;', [testDbName]);
    if (checkRes.rows.length > 0) {
      throw new Error(`Fatal collision: database "${testDbName}" already exists`);
    }

    await maintClient.query(`CREATE DATABASE "${testDbName}";`);
    dbCreated = true;
    console.log(`[TEST_DB] Successfully created isolated test database: ${testDbName}`);
  } catch (err: any) {
    await maintClient.end();
    throw new Error(`Failed to create isolated test database: ${err.message}`);
  }

  const cleanup = async () => {
    if (!dbCreated) {
      await maintClient.end();
      return;
    }

    // Ownership & naming validation
    if (!testDbName.startsWith('saadhana_test_15c_') || FORBIDDEN_DATABASES.includes(testDbName)) {
      console.error(`[TEST_DB_SAFETY] Refusing drop: Database "${testDbName}" failed ownership check.`);
      await maintClient.end();
      return;
    }

    try {
      // Terminate any active connections to the test database
      await maintClient.query(`
        SELECT pg_terminate_backend(pid) 
        FROM pg_stat_activity 
        WHERE datname = $1 AND pid <> pg_backend_pid();
      `, [testDbName]);

      // Drop only the exact database created by this run
      await maintClient.query(`DROP DATABASE "${testDbName}";`);

      // Verify deletion
      const verifyDrop = await maintClient.query('SELECT datname FROM pg_database WHERE datname = $1;', [testDbName]);
      if (verifyDrop.rows.length === 0) {
        console.log(`[TEST_DB] Cleanly dropped isolated test database: ${testDbName}`);
      } else {
        console.error(`[TEST_DB_ERROR] Failed to drop isolated test database: ${testDbName}`);
      }
    } finally {
      await maintClient.end();
    }
  };

  return {
    testDbName,
    testDbUrl: testUrl.toString(),
    cleanup
  };
}
