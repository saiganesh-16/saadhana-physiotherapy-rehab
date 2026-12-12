import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { Client } from 'pg';
import { execSync } from 'child_process';

dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });

const SCRATCH_DB_NAME = 'saadhana_scratch_idx_verify';
const FORBIDDEN_DATABASES = ['saadhana_clinic', 'saadhana_clinic_restore_test'];

// Expected local PostgreSQL server configuration
const EXPECTED_HOSTS = ['localhost', '127.0.0.1', '::1'];
const EXPECTED_PORT = '5432';
const EXPECTED_MAINTENANCE_DB = 'postgres';

/**
 * Robust regex helper to detect DROP INDEX statements:
 * Matches:
 *   DROP INDEX [IF EXISTS] [schema.]indexName
 *   where schema and indexName may be quoted or unquoted.
 */
function detectDropIndex(sqlText: string, indexName: string): boolean {
  const escapedName = indexName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `DROP\\s+INDEX\\s+(?:IF\\s+EXISTS\\s+)?(?:(?:"?[a-zA-Z0-9_]+"?)?\\.)?(?:"${escapedName}"|\\b${escapedName}\\b)`,
    'i'
  );
  return pattern.test(sqlText);
}

async function runPartialIndexVerification() {
  const rawDbUrl = process.env.DATABASE_URL;
  if (!rawDbUrl) {
    throw new Error('DATABASE_URL is not defined in backend/.env');
  }

  // 1. Validate database connection targets strictly
  const parsedUrl = new URL(rawDbUrl);
  
  if (!EXPECTED_HOSTS.includes(parsedUrl.hostname.toLowerCase())) {
    throw new Error(`Connection security error: Host "${parsedUrl.hostname}" is not in expected local hosts list.`);
  }

  const port = parsedUrl.port || '5432';
  if (port !== EXPECTED_PORT) {
    throw new Error(`Connection security error: Port "${port}" does not match expected port ${EXPECTED_PORT}.`);
  }

  // Derive maintenance connection URL
  const maintUrl = new URL(rawDbUrl);
  maintUrl.pathname = `/${EXPECTED_MAINTENANCE_DB}`;

  // Derive scratch database connection URL
  const scratchUrl = new URL(rawDbUrl);
  scratchUrl.pathname = `/${SCRATCH_DB_NAME}`;

  // Assert safety boundary against protected databases
  for (const forbidden of FORBIDDEN_DATABASES) {
    if (maintUrl.pathname === `/${forbidden}` || scratchUrl.pathname === `/${forbidden}`) {
      throw new Error(`CRITICAL SECURITY VIOLATION: Attempted connection to protected database: ${forbidden}`);
    }
  }

  console.log('=== STEP 15B PARTIAL INDEX PRESERVATION VERIFICATION ===');
  console.log(`Validated target server: ${parsedUrl.hostname}:${port}`);
  console.log(`Maintenance DB:         ${EXPECTED_MAINTENANCE_DB}`);
  console.log(`Target scratch DB:      ${SCRATCH_DB_NAME}`);
  console.log('Protected databases (saadhana_clinic, saadhana_clinic_restore_test) are isolated and forbidden.\n');

  const maintClient = new Client({
    connectionString: maintUrl.toString(),
  });

  let scratchCreated = false;
  let configCreated = false;

  // Generate unique temporary Prisma config path inside backend directory for proper module resolution
  const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  const scratchConfigFileName = `temp_prisma_diff_${uniqueSuffix}.config.ts`;
  const scratchConfigPath = path.resolve(process.cwd(), 'backend', scratchConfigFileName);

  try {
    // 2. Connect to maintenance DB
    await maintClient.connect();
    console.log('1. Connected to PostgreSQL maintenance database.');

    // 3. Check if scratch database already exists (NEVER drop automatically)
    const existCheck = await maintClient.query(
      'SELECT datname FROM pg_database WHERE datname = $1;',
      [SCRATCH_DB_NAME]
    );

    if (existCheck.rows.length > 0) {
      throw new Error(
        `Pre-flight safety abort: Scratch database "${SCRATCH_DB_NAME}" already exists on server. ` +
        'Automated drop is blocked. Please inspect and resolve manually before proceeding.'
      );
    }
    console.log(`2. Verified: Scratch database "${SCRATCH_DB_NAME}" does not pre-exist.`);

    // 4. Create scratch database
    await maintClient.query(`CREATE DATABASE "${SCRATCH_DB_NAME}";`);
    scratchCreated = true;
    console.log(`3. Successfully created isolated scratch database: ${SCRATCH_DB_NAME}`);

    // 5. Connect to scratch DB and set up minimal tables & partial indexes
    let scratchClient: Client | null = null;
    try {
      scratchClient = new Client({
        connectionString: scratchUrl.toString(),
      });
      await scratchClient.connect();

      console.log('4. Creating minimal tables and all three partial indexes in scratch database...');
      await scratchClient.query(`
        CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'ABSENT', 'HALF_DAY', 'ON_LEAVE');

        CREATE TABLE "StaffBranchAssignment" (
            "id" TEXT NOT NULL,
            "staffId" TEXT NOT NULL,
            "branchId" TEXT NOT NULL,
            "effectiveFrom" DATE NOT NULL,
            "effectiveTo" DATE,
            "isCurrent" BOOLEAN NOT NULL DEFAULT true,
            "notes" TEXT,
            "assignedById" TEXT,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL,
            CONSTRAINT "StaffBranchAssignment_pkey" PRIMARY KEY ("id")
        );

        CREATE TABLE "ClinicHoliday" (
            "id" TEXT NOT NULL,
            "name" TEXT NOT NULL,
            "date" DATE NOT NULL,
            "branchId" TEXT,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL,
            CONSTRAINT "ClinicHoliday_pkey" PRIMARY KEY ("id")
        );

        -- Standard Prisma-represented indexes
        CREATE INDEX "StaffBranchAssignment_staffId_isCurrent_idx" ON "StaffBranchAssignment"("staffId", "isCurrent");
        CREATE INDEX "StaffBranchAssignment_branchId_idx" ON "StaffBranchAssignment"("branchId");
        CREATE INDEX "StaffBranchAssignment_effectiveFrom_effectiveTo_idx" ON "StaffBranchAssignment"("effectiveFrom", "effectiveTo");
        CREATE UNIQUE INDEX "StaffBranchAssignment_id_staffId_branchId_key" ON "StaffBranchAssignment"("id", "staffId", "branchId");

        CREATE INDEX "ClinicHoliday_date_idx" ON "ClinicHoliday"("date");
        CREATE INDEX "ClinicHoliday_branchId_idx" ON "ClinicHoliday"("branchId");

        -- THE THREE EXACT PARTIAL UNIQUE INDEXES UNDER TEST:
        CREATE UNIQUE INDEX "unique_current_staff_branch_assignment" 
        ON "StaffBranchAssignment" ("staffId") 
        WHERE "isCurrent" = true;

        CREATE UNIQUE INDEX "unique_branch_holiday" 
        ON "ClinicHoliday" ("date", "branchId") 
        WHERE "branchId" IS NOT NULL;

        CREATE UNIQUE INDEX "unique_global_holiday" 
        ON "ClinicHoliday" ("date") 
        WHERE "branchId" IS NULL;
      `);

      // Verify partial indexes in pg_indexes catalog
      const verifyIdx = await scratchClient.query(`
        SELECT tablename, indexname, indexdef 
        FROM pg_indexes 
        WHERE tablename IN ('StaffBranchAssignment', 'ClinicHoliday') 
          AND indexname LIKE 'unique_%'
        ORDER BY indexname;
      `);

      console.log(`5. Confirmed ${verifyIdx.rows.length} partial indexes present in ${SCRATCH_DB_NAME}:`);
      for (const r of verifyIdx.rows) {
        console.log(`   - [${r.tablename}] ${r.indexname}: ${r.indexdef}`);
      }

      if (verifyIdx.rows.length !== 3) {
        throw new Error(`Expected exactly 3 partial indexes, but found ${verifyIdx.rows.length}.`);
      }
    } finally {
      if (scratchClient) {
        try {
          await scratchClient.end();
          console.log('6. Closed scratch database client connection.');
        } catch (closeErr: any) {
          console.error('6. Error: Failed to cleanly close scratch client connection:', closeErr.message);
          throw closeErr;
        }
      }
    }

    // 6. Write unique temporary Prisma config file in backend directory
    if (fs.existsSync(scratchConfigPath)) {
      throw new Error(`Safety abort: Temporary config file "${scratchConfigPath}" already exists. Collision detected.`);
    }

    console.log(`7. Writing unique temporary Prisma config: ${scratchConfigFileName} (zero credentials on disk)...`);
    fs.writeFileSync(
      scratchConfigPath,
      [
        'import { defineConfig } from "prisma/config";',
        'export default defineConfig({',
        '  datasource: {',
        '    url: process.env["PRISMA_SCRATCH_TEST_URL"],',
        '  },',
        '});',
        ''
      ].join('\n')
    );
    configCreated = true;

    const proposedSchemaPath = path.resolve(
      process.env.USERPROFILE || '',
      '.gemini/antigravity/brain/663c2ac1-8bd6-4d2c-9046-da17a4e0dd07/scratch/test-proposed-schema.prisma'
    );

    const cliPath = path.resolve(process.cwd(), 'backend/node_modules/prisma/build/index.js');
    const diffCmd = `node "${cliPath}" migrate diff --config "${scratchConfigPath}" --from-config-datasource --to-schema "${proposedSchemaPath}" --script`;

    console.log('8. Executing Prisma migrate diff...');
    let diffOutput = '';
    try {
      diffOutput = execSync(diffCmd, {
        encoding: 'utf8',
        env: {
          ...process.env,
          PRISMA_SCRATCH_TEST_URL: scratchUrl.toString(),
        },
        stdio: ['pipe', 'pipe', 'pipe'],
      });
    } catch (cmdErr: any) {
      const stdout = cmdErr.stdout ? cmdErr.stdout.toString() : '';
      const stderr = cmdErr.stderr ? cmdErr.stderr.toString() : '';
      console.error('\nPRISMA MIGRATE DIFF EXECUTION FAILED:');
      if (stdout) console.error('STDOUT:\n' + stdout);
      if (stderr) console.error('STDERR:\n' + stderr);
      throw new Error(`Prisma migrate diff exited with error: ${cmdErr.message}`);
    }

    console.log('\n================================================================================');
    console.log('ACTUAL PRISMA MIGRATE DIFF GENERATED SQL OUTPUT:');
    console.log('================================================================================');
    console.log(diffOutput.trim() ? diffOutput.trim() : '(Empty diff - no schema alterations generated)');
    console.log('================================================================================\n');

    // 7. Validate usable diff output (Requirement 5: An empty diff must NOT establish preservation)
    if (!diffOutput.trim() || diffOutput.trim().length === 0) {
      throw new Error('VERIFICATION FAILED: Prisma migrate diff produced an empty diff. Diff must contain generated DDL to prove introspection succeeded.');
    }

    // Assert that the diff reflects comparisons against the full schema (e.g. creating remaining tables)
    const containsExpectedDdl = diffOutput.includes('CREATE TABLE "StaffAttendance"') ||
                                diffOutput.includes('CREATE TABLE "User"') ||
                                diffOutput.includes('CREATE TABLE "Patient"');
    if (!containsExpectedDdl) {
      throw new Error('VERIFICATION FAILED: Generated diff does not contain expected schema comparison DDL.');
    }
    console.log('9. Confirmed diff is usable, valid, and reflects active schema comparison.');

    // 8. Verify partial index preservation individually using robust detection
    console.log('\n10. Evaluating Partial Index Preservation Status:');

    const dropsCurrent = detectDropIndex(diffOutput, 'unique_current_staff_branch_assignment');
    const dropsBranch = detectDropIndex(diffOutput, 'unique_branch_holiday');
    const dropsGlobal = detectDropIndex(diffOutput, 'unique_global_holiday');

    console.log(`   - unique_current_staff_branch_assignment: ${dropsCurrent ? 'FAIL (DROP INDEX detected in diff)' : 'PASS (PRESERVED - Not dropped by Prisma)'}`);
    console.log(`   - unique_branch_holiday:                  ${dropsBranch ? 'FAIL (DROP INDEX detected in diff)' : 'PASS (PRESERVED - Not dropped by Prisma)'}`);
    console.log(`   - unique_global_holiday:                  ${dropsGlobal ? 'FAIL (DROP INDEX detected in diff)' : 'PASS (PRESERVED - Not dropped by Prisma)'}`);

    if (dropsCurrent || dropsBranch || dropsGlobal) {
      throw new Error('VERIFICATION FAILED: Prisma migrate diff generated DROP INDEX for one or more partial indexes.');
    }

    console.log('\nOVERALL PARTIAL INDEX VERIFICATION RESULT: 100% PASS');

  } finally {
    // 9. Reliable, verified cleanup with guaranteed maintenance connection closure
    console.log('\n11. Initiating reliable cleanup sequence...');

    try {
      // Clean up temporary config file created by this execution
      if (configCreated) {
        try {
          if (fs.existsSync(scratchConfigPath)) {
            fs.unlinkSync(scratchConfigPath);
            console.log(`    - Cleaned up temporary Prisma configuration file: ${scratchConfigFileName}`);
          }
        } catch (fileErr: any) {
          console.error('    - Error: Failed to delete temporary Prisma config file:', fileErr.message);
          throw fileErr;
        }
      }

      // Terminate connections & drop scratch database only if created by this execution
      if (scratchCreated) {
        try {
          console.log(`    - Terminating any remaining connections to "${SCRATCH_DB_NAME}"...`);
          await maintClient.query(
            `SELECT pg_terminate_backend(pid) 
             FROM pg_stat_activity 
             WHERE datname = $1 AND pid <> pg_backend_pid();`,
            [SCRATCH_DB_NAME]
          );

          console.log(`    - Dropping scratch database "${SCRATCH_DB_NAME}"...`);
          await maintClient.query(`DROP DATABASE "${SCRATCH_DB_NAME}";`);

          // Verify removal from PostgreSQL catalog
          const checkRes = await maintClient.query(
            'SELECT datname FROM pg_database WHERE datname = $1;',
            [SCRATCH_DB_NAME]
          );

          if (checkRes.rows.length === 0) {
            console.log(`    - Verified: "${SCRATCH_DB_NAME}" successfully removed from pg_database catalog.`);
          } else {
            throw new Error(`CRITICAL CLEANUP FAILURE: Scratch database "${SCRATCH_DB_NAME}" still exists in catalog.`);
          }
        } catch (cleanErr: any) {
          console.error('    - Error during database cleanup:', cleanErr.message);
          throw cleanErr;
        }
      }
    } finally {
      try {
        await maintClient.end();
        console.log('    - Closed PostgreSQL maintenance database connection.');
      } catch (maintCloseErr: any) {
        console.error('    - Error closing maintenance client connection:', maintCloseErr.message);
      }
    }
  }
}

runPartialIndexVerification().catch((err) => {
  console.error('\nEXECUTION ABORTED / FAILED:', err.message);
  process.exit(1);
});
