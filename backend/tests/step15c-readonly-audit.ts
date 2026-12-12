import dotenv from 'dotenv';
import path from 'path';
import { Client } from 'pg';

dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });

const BASE_URL = process.env.DATABASE_URL;
if (!BASE_URL) {
  console.error('DATABASE_URL is missing in environment');
  process.exit(1);
}

function getDbUrl(dbName: string): string {
  const u = new URL(BASE_URL!);
  u.pathname = `/${dbName}`;
  return u.toString();
}

async function inspectDb(dbName: string) {
  console.log(`\n--- Inspecting Database: ${dbName} ---`);
  const client = new Client({ connectionString: getDbUrl(dbName) });
  await client.connect();

  try {
    // 1. Migration count and names
    const migRes = await client.query('SELECT migration_name, finished_at FROM _prisma_migrations ORDER BY started_at;');
    console.log(`Total migrations applied: ${migRes.rows.length}`);
    migRes.rows.forEach((r, idx) => {
      console.log(`  [${idx + 1}] ${r.migration_name} (finished: ${r.finished_at})`);
    });

    // 2. Check for Step 15C specific tables
    const tablesRes = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_name IN (
          'StaffTransferAuditLog', 
          'StaffAttendance', 
          'StaffBranchAssignment', 
          'AttendanceAuditLog', 
          'ClinicHoliday', 
          'SecurityRateLimit'
        );
    `);
    console.log(`Step 15C tables found: ${tablesRes.rows.map(r => r.table_name).join(', ') || 'NONE'}`);

    // 3. Check for Step 15C columns on Branch
    const branchCols = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
        AND table_name = 'Branch' 
        AND column_name = 'weeklyClosureDays';
    `);
    console.log(`Branch.weeklyClosureDays exists: ${branchCols.rows.length > 0}`);

    // 4. Check for Step 15C columns on User
    const userCols = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
        AND table_name = 'User' 
        AND column_name IN (
          'tokenVersion', 
          'mustChangePassword', 
          'passwordResetTokenHash', 
          'emailVerificationTokenHash'
        );
    `);
    console.log(`User Step 15C columns found: ${userCols.rows.map(r => r.column_name).join(', ') || 'NONE'}`);

    // 5. Data baseline check
    const patientCount = await client.query('SELECT COUNT(*)::int as count FROM "Patient";');
    const visitCount = await client.query('SELECT COUNT(*)::int as count FROM "PatientVisit";');
    const opCount = await client.query('SELECT COUNT(*)::int as count FROM "OPRecord";');
    console.log(`Data Baseline: Patients=${patientCount.rows[0].count}, Visits=${visitCount.rows[0].count}, OPRecords=${opCount.rows[0].count}`);

    return {
      migrationCount: migRes.rows.length,
      step15cTables: tablesRes.rows.map(r => r.table_name),
      weeklyClosureDays: branchCols.rows.length > 0,
      userCols: userCols.rows.map(r => r.column_name),
      patients: patientCount.rows[0].count,
      visits: visitCount.rows[0].count,
      opRecords: opCount.rows[0].count
    };
  } finally {
    await client.end();
  }
}

async function checkPostgresDatabases() {
  console.log('\n--- Checking PostgreSQL pg_database for orphan test databases ---');
  const maintUrl = new URL(BASE_URL!);
  maintUrl.pathname = '/postgres';
  const client = new Client({ connectionString: maintUrl.toString() });
  await client.connect();

  try {
    const res = await client.query(`
      SELECT datname 
      FROM pg_database 
      WHERE datname LIKE 'saadhana_test_%' OR datname LIKE '%15c%';
    `);
    console.log(`Found test/15c databases in PostgreSQL: ${res.rows.map(r => r.datname).join(', ') || 'NONE (Zero orphan databases)'}`);
    return res.rows.map(r => r.datname);
  } finally {
    await client.end();
  }
}

async function runAudit() {
  console.log('=== STRICTLY READ-ONLY AUDIT FOR STEP 15C PHASE 1 ===');
  const prod = await inspectDb('saadhana_clinic');
  const restore = await inspectDb('saadhana_clinic_restore_test');
  const testDbs = await checkPostgresDatabases();

  console.log('\n=== AUDIT SUMMARY ===');
  console.log('1. saadhana_clinic migrations:', prod.migrationCount, '(Expected: 12)');
  console.log('2. saadhana_clinic_restore_test migrations:', restore.migrationCount, '(Expected: 12)');
  console.log('3. saadhana_clinic Step 15C tables:', prod.step15cTables.length === 0 ? 'NONE (Clean)' : prod.step15cTables);
  console.log('4. saadhana_clinic_restore_test Step 15C tables:', restore.step15cTables.length === 0 ? 'NONE (Clean)' : restore.step15cTables);
  console.log('5. saadhana_clinic weeklyClosureDays:', prod.weeklyClosureDays ? 'EXISTS (Violation)' : 'ABSENT (Clean)');
  console.log('6. saadhana_clinic_restore_test weeklyClosureDays:', restore.weeklyClosureDays ? 'EXISTS (Violation)' : 'ABSENT (Clean)');
  console.log('7. Orphan test databases count:', testDbs.length, '(Expected: 0)');
  console.log('8. Production data integrity intact:', prod.patients === 14 && prod.visits === 13 && prod.opRecords === 4 ? 'VERIFIED INTACT' : 'ANOMALY DETECTED');
}

runAudit().catch(err => {
  console.error('Audit failed:', err);
  process.exit(1);
});
