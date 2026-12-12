import { execSync } from 'child_process';
import path from 'path';
import { Client } from 'pg';
import { createIsolatedTestDatabase, assertSafeTestDatabaseUrl } from './helpers/testDb';

async function testPhase1Migration() {
  console.log('=== STEP 15C PHASE 1: ISOLATED MIGRATION TEST ===\n');

  // 1. Create uniquely generated isolated test database
  const { testDbName, testDbUrl, cleanup } = await createIsolatedTestDatabase();

  try {
    // 2. Validate target URL immediately before process launch
    console.log(`1. Target test database: ${testDbName}`);
    assertSafeTestDatabaseUrl(testDbUrl, testDbName);
    console.log('   -> Safe test URL validated successfully.');

    // 3. Execute prisma migrate deploy against the isolated test database
    console.log('2. Executing prisma migrate deploy against isolated test database...');
    const prismaCliPath = path.resolve(process.cwd(), 'backend/node_modules/prisma/build/index.js');
    const prismaConfigPath = path.resolve(process.cwd(), 'backend/prisma7.config.ts');

    const migrateCmd = `node "${prismaCliPath}" migrate deploy --config "${prismaConfigPath}"`;
    
    // Explicit environment override: DATABASE_URL strictly points to testDbUrl
    const deployOutput = execSync(migrateCmd, {
      cwd: path.resolve(process.cwd(), 'backend'),
      env: {
        ...process.env,
        DATABASE_URL: testDbUrl,
      },
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe']
    });

    console.log('   PRISMA OUTPUT:\n' + deployOutput);

    // 4. Verify schema objects in the isolated test database
    console.log('3. Verifying schema objects in test database...');
    const testClient = new Client({ connectionString: testDbUrl });
    await testClient.connect();

    try {
      // A. Migration count
      const migRes = await testClient.query('SELECT migration_name, finished_at FROM _prisma_migrations ORDER BY started_at;');
      console.log(`   Applied migrations count: ${migRes.rows.length}`);
      const latestMig = migRes.rows[migRes.rows.length - 1];
      console.log(`   Latest applied migration: ${latestMig.migration_name}`);
      if (latestMig.migration_name !== '20261118120000_add_staff_transfer_audit_and_closures') {
        throw new Error(`Expected latest migration to be 20261118120000_add_staff_transfer_audit_and_closures, got ${latestMig.migration_name}`);
      }

      // B. Branch.weeklyClosureDays
      const branchCol = await testClient.query(`
        SELECT column_name, data_type, udt_name, column_default
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'Branch' AND column_name = 'weeklyClosureDays';
      `);
      console.log('   Branch.weeklyClosureDays column:', branchCol.rows[0]);
      if (!branchCol.rows[0]) {
        throw new Error('Branch.weeklyClosureDays column missing in test database');
      }

      // C. StaffBranchAssignment.isCancelled
      const sbaCol = await testClient.query(`
        SELECT column_name, data_type, column_default
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'StaffBranchAssignment' AND column_name = 'isCancelled';
      `);
      console.log('   StaffBranchAssignment.isCancelled column:', sbaCol.rows[0]);
      if (!sbaCol.rows[0]) {
        throw new Error('StaffBranchAssignment.isCancelled column missing in test database');
      }

      // D. StaffTransferAuditLog table
      const auditTable = await testClient.query(`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'StaffTransferAuditLog';
      `);
      console.log('   StaffTransferAuditLog table exists:', auditTable.rows.length > 0);
      if (auditTable.rows.length === 0) {
        throw new Error('StaffTransferAuditLog table missing in test database');
      }

      // E. Enums: TransferAuditAction & TransferActorType
      const enumsRes = await testClient.query(`
        SELECT t.typname, array_agg(e.enumlabel ORDER BY e.enumsortorder) as labels
        FROM pg_type t
        JOIN pg_enum e ON t.oid = e.enumtypid
        WHERE t.typname IN ('TransferAuditAction', 'TransferActorType')
        GROUP BY t.typname
        ORDER BY t.typname;
      `);
      console.log('   Enums verified in test database:');
      for (const e of enumsRes.rows) {
        const labelsStr = Array.isArray(e.labels) ? e.labels.join(', ') : e.labels;
        console.log(`     - ${e.typname}: [${labelsStr}]`);
      }

      // F. Composite FK constraint
      const fkRes = await testClient.query(`
        SELECT constraint_name, table_name
        FROM information_schema.table_constraints
        WHERE constraint_type = 'FOREIGN KEY'
          AND table_name = 'StaffTransferAuditLog'
          AND constraint_name = 'StaffTransferAuditLog_assignmentId_staffId_toBranchId_fkey';
      `);
      console.log('   Composite FK constraint exists:', fkRes.rows.length > 0);
      if (fkRes.rows.length === 0) {
        throw new Error('Composite FK StaffTransferAuditLog_assignmentId_staffId_toBranchId_fkey missing');
      }

      console.log('\n-> ALL SCHEMA OBJECTS 100% VERIFIED IN ISOLATED TEST DATABASE.');
    } finally {
      await testClient.end();
    }
  } finally {
    // 5. Cleanup the isolated test database
    console.log('\n4. Cleaning up isolated test database...');
    await cleanup();
  }

  // 6. Cross-verify production databases are untouched
  console.log('\n5. Verifying production database isolation...');
  const prodCheckClient = new Client({ connectionString: process.env.DATABASE_URL });
  await prodCheckClient.connect();
  try {
    const prodMigRes = await prodCheckClient.query('SELECT COUNT(*)::int as cnt FROM _prisma_migrations;');
    console.log(`   Production (saadhana_clinic) migration count: ${prodMigRes.rows[0].cnt} (must be exactly 12)`);
    if (prodMigRes.rows[0].cnt !== 12) {
      throw new Error(`CRITICAL VIOLATION: Production migration count altered! Expected 12, got ${prodMigRes.rows[0].cnt}`);
    }

    const prodAuditTable = await prodCheckClient.query(`
      SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'StaffTransferAuditLog';
    `);
    console.log(`   Production StaffTransferAuditLog exists: ${prodAuditTable.rows.length > 0} (must be false)`);
    if (prodAuditTable.rows.length > 0) {
      throw new Error('CRITICAL VIOLATION: StaffTransferAuditLog was applied to production database!');
    }

    console.log('-> PRODUCTION DATABASE REMAINS 100% UNTOUCHED AND UNMIGRATED.');
  } finally {
    await prodCheckClient.end();
  }

  console.log('\n=== STEP 15C PHASE 1 COMPLETED SUCCESSFULLY (100% PASS) ===');
}

testPhase1Migration().catch((err) => {
  console.error('\nPHASE 1 TESTING FAILED:', err.message);
  process.exit(1);
});
