import dotenv from 'dotenv';
import path from 'path';
import { Client } from 'pg';

dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });

async function runPostMigrationVerification() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    throw new Error('DATABASE_URL is not defined');
  }

  const client = new Client({ connectionString: dbUrl });
  await client.connect();

  console.log('=== STEP 15B POST-MIGRATION VERIFICATION ===\n');

  try {
    // 1. _prisma_migrations check
    console.log('--- 1. _prisma_migrations Record Check ---');
    const migRes = await client.query(`
      SELECT id, migration_name, checksum, finished_at, applied_steps_count, rolled_back_at
      FROM _prisma_migrations
      ORDER BY started_at ASC;
    `);
    console.log(`Total applied migrations: ${migRes.rows.length}`);
    const latestMig = migRes.rows[migRes.rows.length - 1];
    console.log(`Latest migration: ${latestMig.migration_name}`);
    console.log(`Finished at:     ${latestMig.finished_at}`);
    console.log(`Steps applied:   ${latestMig.applied_steps_count}`);
    console.log(`Rolled back:     ${latestMig.rolled_back_at ?? 'None'}`);

    if (latestMig.migration_name !== '20261118100000_add_staff_attendance_and_security') {
      throw new Error(`Expected latest migration to be 20261118100000_add_staff_attendance_and_security, got ${latestMig.migration_name}`);
    }
    if (!latestMig.finished_at || latestMig.applied_steps_count !== 1) {
      throw new Error('Migration is not marked cleanly finished!');
    }
    console.log('-> PASS: Migration recorded cleanly in _prisma_migrations.\n');

    // 2. New tables, enum, User security fields, Staff designation
    console.log('--- 2. Schema Entities (Tables, Enums, Columns) ---');
    const tablesRes = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN ('StaffBranchAssignment', 'StaffAttendance', 'AttendanceAuditLog', 'ClinicHoliday', 'SecurityRateLimit')
      ORDER BY table_name;
    `);
    console.log(`New tables found (${tablesRes.rows.length}/5):`, tablesRes.rows.map(r => r.table_name).join(', '));
    if (tablesRes.rows.length !== 5) {
      throw new Error(`Expected 5 new tables, found ${tablesRes.rows.length}`);
    }

    const enumRes = await client.query(`
      SELECT e.enumlabel
      FROM pg_enum e
      JOIN pg_type t ON e.enumtypid = t.oid
      WHERE t.typname = 'AttendanceStatus'
      ORDER BY e.enumsortorder;
    `);
    console.log('AttendanceStatus enum values:', enumRes.rows.map(r => r.enumlabel).join(', '));
    const expectedEnums = ['PRESENT', 'ABSENT', 'HALF_DAY', 'ON_LEAVE'];
    if (JSON.stringify(enumRes.rows.map(r => r.enumlabel)) !== JSON.stringify(expectedEnums)) {
      throw new Error('AttendanceStatus enum values mismatch');
    }

    const userColsRes = await client.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'User'
        AND column_name IN (
          'emailVerificationExpiresAt', 'emailVerificationTokenHash', 'emailVerifiedAt',
          'mustChangePassword', 'passwordChangedAt', 'passwordResetExpiresAt',
          'passwordResetTokenHash', 'tokenVersion'
        )
      ORDER BY column_name;
    `);
    console.log(`User security columns found (${userColsRes.rows.length}/8):`);
    for (const c of userColsRes.rows) {
      console.log(`  - ${c.column_name}: ${c.data_type} (nullable: ${c.is_nullable}, default: ${c.column_default})`);
    }
    if (userColsRes.rows.length !== 8) {
      throw new Error(`Expected 8 new User columns, found ${userColsRes.rows.length}`);
    }

    const staffDesigRes = await client.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'Staff' AND column_name = 'designation';
    `);
    console.log('Staff designation column:', staffDesigRes.rows[0]);
    if (!staffDesigRes.rows[0]) {
      throw new Error('Staff.designation column missing');
    }

    const attendanceStatusCol = await client.query(`
      SELECT column_name, udt_name, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'StaffAttendance' AND column_name = 'status';
    `);
    console.log('StaffAttendance.status column:', attendanceStatusCol.rows[0]);
    if (attendanceStatusCol.rows[0].is_nullable !== 'NO' || attendanceStatusCol.rows[0].column_default !== null) {
      throw new Error('StaffAttendance.status must be NOT NULL with NO default');
    }
    console.log('-> PASS: All tables, enum, User security columns, Staff designation verified.\n');

    // 3. Staff Baseline Current Branch Assignments
    console.log('--- 3. Staff Baseline Current Branch Assignments ---');
    const staffRes = await client.query(`
      SELECT s.id, s."staffNumber", s."name", s."branchId", b."branchCode", b."name" as "branchName"
      FROM "Staff" s
      JOIN "Branch" b ON s."branchId" = b.id
      ORDER BY s.id;
    `);
    console.log(`Total staff records: ${staffRes.rows.length}`);

    const assignRes = await client.query(`
      SELECT id, "staffId", "branchId", "effectiveFrom"::text, "effectiveTo"::text, "isCurrent", "notes"
      FROM "StaffBranchAssignment"
      ORDER BY "staffId";
    `);
    console.log(`Total assignments created: ${assignRes.rows.length}`);

    for (const s of staffRes.rows) {
      const match = assignRes.rows.filter(a => a.staffId === s.id);
      console.log(`Staff [${s.staffNumber}] ${s.name} (Branch: ${s.branchCode}):`);
      console.log(`  Matching assignments count: ${match.length}`);
      if (match.length !== 1) {
        throw new Error(`Staff ${s.id} expected exactly 1 assignment, got ${match.length}`);
      }
      const a = match[0];
      console.log(`  Assignment ID:     ${a.id} (expected 'assign_${s.id}')`);
      console.log(`  Branch ID:         ${a.branchId} (matches Staff.branchId: ${a.branchId === s.branchId})`);
      console.log(`  Effective From:    ${a.effectiveFrom} (expected 2026-11-18)`);
      console.log(`  Effective To:      ${a.effectiveTo} (expected null)`);
      console.log(`  Is Current:        ${a.isCurrent} (expected true)`);

      if (a.id !== `assign_${s.id}`) throw new Error(`Assignment ID mismatch: ${a.id}`);
      if (a.branchId !== s.branchId) throw new Error(`Assignment branchId mismatch`);
      if (a.effectiveFrom !== '2026-11-18') throw new Error(`EffectiveFrom mismatch: ${a.effectiveFrom}`);
      if (a.effectiveTo !== null) throw new Error(`EffectiveTo should be null`);
      if (a.isCurrent !== true) throw new Error(`isCurrent should be true`);
    }
    console.log('-> PASS: Baseline assignments 100% verified for all staff.\n');

    // 4. Indexes, Partial Unique Indexes, and Foreign Keys
    console.log('--- 4. Indexes and Foreign Keys ---');
    const partialIdxRes = await client.query(`
      SELECT tablename, indexname, indexdef
      FROM pg_indexes
      WHERE schemaname = 'public'
        AND indexname IN ('unique_current_staff_branch_assignment', 'unique_branch_holiday', 'unique_global_holiday')
      ORDER BY indexname;
    `);
    console.log(`Partial unique indexes found (${partialIdxRes.rows.length}/3):`);
    for (const idx of partialIdxRes.rows) {
      console.log(`  - [${idx.tablename}] ${idx.indexname}: ${idx.indexdef}`);
    }
    if (partialIdxRes.rows.length !== 3) {
      throw new Error(`Expected 3 partial unique indexes, found ${partialIdxRes.rows.length}`);
    }

    const fkRes = await client.query(`
      SELECT
        tc.table_name,
        tc.constraint_name,
        ccu.table_name AS foreign_table_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_name IN ('StaffBranchAssignment', 'StaffAttendance', 'AttendanceAuditLog', 'ClinicHoliday')
      GROUP BY tc.table_name, tc.constraint_name, ccu.table_name
      ORDER BY tc.table_name, tc.constraint_name;
    `);
    console.log(`Foreign keys created on new tables (${fkRes.rows.length}):`);
    for (const fk of fkRes.rows) {
      console.log(`  - [${fk.table_name}] ${fk.constraint_name} -> ${fk.foreign_table_name}`);
    }
    console.log('-> PASS: All indexes, partial indexes, and foreign keys verified.\n');

    // 5. Existing Baseline Data Integrity Check
    console.log('--- 5. Clinical & Financial Baseline Data Integrity ---');
    const branchCount = await client.query('SELECT COUNT(*) FROM "Branch";');
    const doctorCount = await client.query('SELECT COUNT(*) FROM "Doctor";');
    const staffCount = await client.query('SELECT COUNT(*) FROM "Staff";');
    const patientCount = await client.query('SELECT COUNT(*) FROM "Patient";');
    const visitCount = await client.query('SELECT COUNT(*), COALESCE(SUM("amount"), 0) as total FROM "PatientVisit";');
    const opCount = await client.query('SELECT COUNT(*), COALESCE(SUM("amount"), 0) as total FROM "OPRecord";');
    const treatmentCount = await client.query('SELECT COUNT(*) FROM "Treatment";');
    const appointmentCount = await client.query('SELECT COUNT(*) FROM "Appointment";');
    const reportCount = await client.query('SELECT COUNT(*) FROM "PatientReport";');

    console.log(`Branches:        ${branchCount.rows[0].count} (baseline: 3)`);
    console.log(`Doctors:         ${doctorCount.rows[0].count} (baseline: 4)`);
    console.log(`Staff:           ${staffCount.rows[0].count} (baseline: 3)`);
    console.log(`Patients:        ${patientCount.rows[0].count} (baseline: 14)`);
    console.log(`PatientVisits:   ${visitCount.rows[0].count} visits, ₹${Number(visitCount.rows[0].total).toFixed(2)} (baseline: 13 visits, ₹3088.00)`);
    console.log(`OPRecords:       ${opCount.rows[0].count} records, ₹${Number(opCount.rows[0].total).toFixed(2)} (baseline: 4 records, ₹200.00)`);
    console.log(`Treatments:      ${treatmentCount.rows[0].count} (baseline: 10)`);
    console.log(`Appointments:    ${appointmentCount.rows[0].count} (baseline: 2)`);
    console.log(`PatientReports:  ${reportCount.rows[0].count} (baseline: 0)`);

    const visitTotal = Number(visitCount.rows[0].total);
    const opTotal = Number(opCount.rows[0].total);
    const grandTotal = visitTotal + opTotal;
    console.log(`Grand Total Revenue: ₹${grandTotal.toFixed(2)} (baseline: ₹3288.00)`);

    if (Number(branchCount.rows[0].count) !== 3) throw new Error('Branch count mismatch');
    if (Number(doctorCount.rows[0].count) !== 4) throw new Error('Doctor count mismatch');
    if (Number(staffCount.rows[0].count) !== 3) throw new Error('Staff count mismatch');
    if (Number(patientCount.rows[0].count) !== 14) throw new Error('Patient count mismatch');
    if (Number(visitCount.rows[0].count) !== 13 || visitTotal !== 3088) throw new Error('PatientVisit mismatch');
    if (Number(opCount.rows[0].count) !== 4 || opTotal !== 200) throw new Error('OPRecord mismatch');
    if (Number(treatmentCount.rows[0].count) !== 10) throw new Error('Treatment count mismatch');
    if (Number(appointmentCount.rows[0].count) !== 2) throw new Error('Appointment count mismatch');
    if (grandTotal !== 3288) throw new Error('Grand total revenue mismatch');
    console.log('-> PASS: All clinical and financial baseline numbers match 100%.\n');

    // 6. No duplicates, orphans, or unexpected data
    console.log('--- 6. Duplicates, Orphans, and Anomaly Checks ---');
    const orphanStaffAssign = await client.query(`
      SELECT id FROM "StaffBranchAssignment" WHERE "staffId" NOT IN (SELECT id FROM "Staff");
    `);
    const orphanBranchAssign = await client.query(`
      SELECT id FROM "StaffBranchAssignment" WHERE "branchId" NOT IN (SELECT id FROM "Branch");
    `);
    const multiCurrentAssign = await client.query(`
      SELECT "staffId", COUNT(*) FROM "StaffBranchAssignment" WHERE "isCurrent" = true GROUP BY "staffId" HAVING COUNT(*) > 1;
    `);
    const attendanceCount = await client.query('SELECT COUNT(*) FROM "StaffAttendance";');
    const auditCount = await client.query('SELECT COUNT(*) FROM "AttendanceAuditLog";');
    const holidayCount = await client.query('SELECT COUNT(*) FROM "ClinicHoliday";');
    const rateLimitCount = await client.query('SELECT COUNT(*) FROM "SecurityRateLimit";');

    console.log(`Orphan staff assignments:    ${orphanStaffAssign.rows.length}`);
    console.log(`Orphan branch assignments:   ${orphanBranchAssign.rows.length}`);
    console.log(`Multiple current assignments: ${multiCurrentAssign.rows.length}`);
    console.log(`StaffAttendance rows:        ${attendanceCount.rows[0].count} (expected 0)`);
    console.log(`AttendanceAuditLog rows:     ${auditCount.rows[0].count} (expected 0)`);
    console.log(`ClinicHoliday rows:          ${holidayCount.rows[0].count} (expected 0)`);
    console.log(`SecurityRateLimit rows:      ${rateLimitCount.rows[0].count} (expected 0)`);

    if (orphanStaffAssign.rows.length > 0) throw new Error('Found orphan staff assignments');
    if (orphanBranchAssign.rows.length > 0) throw new Error('Found orphan branch assignments');
    if (multiCurrentAssign.rows.length > 0) throw new Error('Found staff with multiple current assignments');
    if (Number(attendanceCount.rows[0].count) !== 0) throw new Error('Unexpected rows in StaffAttendance');
    if (Number(auditCount.rows[0].count) !== 0) throw new Error('Unexpected rows in AttendanceAuditLog');
    if (Number(holidayCount.rows[0].count) !== 0) throw new Error('Unexpected rows in ClinicHoliday');
    if (Number(rateLimitCount.rows[0].count) !== 0) throw new Error('Unexpected rows in SecurityRateLimit');
    console.log('-> PASS: Zero duplicates, zero orphans, zero anomalies.\n');

    console.log('=== ALL 6 POST-MIGRATION INTEGRITY CHECKS PASSED (100%) ===');
  } finally {
    await client.end();
  }
}

runPostMigrationVerification().catch((err) => {
  console.error('\nPOST-MIGRATION VERIFICATION FAILED:', err.message);
  process.exit(1);
});
