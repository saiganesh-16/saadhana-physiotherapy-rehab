-- CreateEnum
CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'ABSENT', 'HALF_DAY', 'ON_LEAVE');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "emailVerificationExpiresAt" TIMESTAMP(3),
ADD COLUMN     "emailVerificationTokenHash" TEXT,
ADD COLUMN     "emailVerifiedAt" TIMESTAMP(3),
ADD COLUMN     "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "passwordChangedAt" TIMESTAMP(3),
ADD COLUMN     "passwordResetExpiresAt" TIMESTAMP(3),
ADD COLUMN     "passwordResetTokenHash" TEXT,
ADD COLUMN     "tokenVersion" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "Staff" ADD COLUMN     "designation" TEXT DEFAULT 'Physiotherapy Staff';

-- CreateTable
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

-- CreateTable
CREATE TABLE "StaffAttendance" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "status" "AttendanceStatus" NOT NULL,
    "checkInTime" TEXT,
    "checkOutTime" TEXT,
    "notes" TEXT,
    "markedById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffAttendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceAuditLog" (
    "id" TEXT NOT NULL,
    "attendanceId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "changedById" TEXT,
    "previousState" JSONB NOT NULL,
    "newState" JSONB NOT NULL,
    "changedFields" TEXT[],
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttendanceAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClinicHoliday" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "branchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClinicHoliday_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SecurityRateLimit" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SecurityRateLimit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StaffBranchAssignment_staffId_isCurrent_idx" ON "StaffBranchAssignment"("staffId", "isCurrent");

-- CreateIndex
CREATE INDEX "StaffBranchAssignment_branchId_idx" ON "StaffBranchAssignment"("branchId");

-- CreateIndex
CREATE INDEX "StaffBranchAssignment_effectiveFrom_effectiveTo_idx" ON "StaffBranchAssignment"("effectiveFrom", "effectiveTo");

-- CreateIndex
CREATE UNIQUE INDEX "StaffBranchAssignment_id_staffId_branchId_key" ON "StaffBranchAssignment"("id", "staffId", "branchId");

-- CreateIndex (Partial Unique Index: Exactly one current assignment per staff)
CREATE UNIQUE INDEX "unique_current_staff_branch_assignment" ON "StaffBranchAssignment" ("staffId") WHERE "isCurrent" = true;

-- CreateIndex
CREATE INDEX "StaffAttendance_branchId_date_idx" ON "StaffAttendance"("branchId", "date");

-- CreateIndex
CREATE INDEX "StaffAttendance_date_idx" ON "StaffAttendance"("date");

-- CreateIndex
CREATE INDEX "StaffAttendance_staffId_idx" ON "StaffAttendance"("staffId");

-- CreateIndex
CREATE INDEX "StaffAttendance_assignmentId_idx" ON "StaffAttendance"("assignmentId");

-- CreateIndex
CREATE UNIQUE INDEX "StaffAttendance_staffId_date_key" ON "StaffAttendance"("staffId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "StaffAttendance_id_staffId_key" ON "StaffAttendance"("id", "staffId");

-- CreateIndex
CREATE INDEX "AttendanceAuditLog_attendanceId_idx" ON "AttendanceAuditLog"("attendanceId");

-- CreateIndex
CREATE INDEX "AttendanceAuditLog_staffId_idx" ON "AttendanceAuditLog"("staffId");

-- CreateIndex
CREATE INDEX "AttendanceAuditLog_createdAt_idx" ON "AttendanceAuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "ClinicHoliday_date_idx" ON "ClinicHoliday"("date");

-- CreateIndex
CREATE INDEX "ClinicHoliday_branchId_idx" ON "ClinicHoliday"("branchId");

-- CreateIndex (Dual Partial Unique Indexes: Branch vs Global Holidays)
CREATE UNIQUE INDEX "unique_branch_holiday" ON "ClinicHoliday" ("date", "branchId") WHERE "branchId" IS NOT NULL;
CREATE UNIQUE INDEX "unique_global_holiday" ON "ClinicHoliday" ("date") WHERE "branchId" IS NULL;

-- CreateIndex
CREATE UNIQUE INDEX "SecurityRateLimit_key_key" ON "SecurityRateLimit"("key");

-- CreateIndex
CREATE INDEX "SecurityRateLimit_expiresAt_idx" ON "SecurityRateLimit"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "User_passwordResetTokenHash_key" ON "User"("passwordResetTokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "User_emailVerificationTokenHash_key" ON "User"("emailVerificationTokenHash");

-- CreateIndex
CREATE INDEX "Staff_branchId_idx" ON "Staff"("branchId");

-- CreateIndex
CREATE INDEX "Staff_isActive_idx" ON "Staff"("isActive");

-- AddForeignKey
ALTER TABLE "StaffBranchAssignment" ADD CONSTRAINT "StaffBranchAssignment_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffBranchAssignment" ADD CONSTRAINT "StaffBranchAssignment_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffBranchAssignment" ADD CONSTRAINT "StaffBranchAssignment_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey (Composite Foreign Key)
ALTER TABLE "StaffAttendance" ADD CONSTRAINT "StaffAttendance_assignmentId_staffId_branchId_fkey" FOREIGN KEY ("assignmentId", "staffId", "branchId") REFERENCES "StaffBranchAssignment"("id", "staffId", "branchId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffAttendance" ADD CONSTRAINT "StaffAttendance_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffAttendance" ADD CONSTRAINT "StaffAttendance_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffAttendance" ADD CONSTRAINT "StaffAttendance_markedById_fkey" FOREIGN KEY ("markedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffAttendance" ADD CONSTRAINT "StaffAttendance_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceAuditLog" ADD CONSTRAINT "AttendanceAuditLog_attendanceId_staffId_fkey" FOREIGN KEY ("attendanceId", "staffId") REFERENCES "StaffAttendance"("id", "staffId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceAuditLog" ADD CONSTRAINT "AttendanceAuditLog_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceAuditLog" ADD CONSTRAINT "AttendanceAuditLog_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClinicHoliday" ADD CONSTRAINT "ClinicHoliday_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Baseline Data Backfill (Documented Cutover Date: 2026-11-18)
DO $$
DECLARE
  v_staff_count INTEGER;
  v_inserted_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_staff_count FROM "Staff";

  WITH inserted_rows AS (
    INSERT INTO "StaffBranchAssignment" (
      "id", 
      "staffId", 
      "branchId", 
      "effectiveFrom", 
      "effectiveTo", 
      "isCurrent", 
      "notes", 
      "createdAt", 
      "updatedAt"
    )
    SELECT
      'assign_' || s."id",
      s."id",
      s."branchId",
      '2026-11-18'::date,
      NULL,
      true,
      'System baseline assignment established at Step 15B migration cutover',
      NOW(),
      NOW()
    FROM "Staff" s
    RETURNING "id"
  )
  SELECT COUNT(*) INTO v_inserted_count FROM inserted_rows;

  IF v_inserted_count <> v_staff_count THEN
    RAISE EXCEPTION 'Migration aborted: Baseline assignment count mismatch. Expected % assignments for % staff members, but inserted %.', 
      v_staff_count, v_staff_count, v_inserted_count;
  END IF;

  RAISE NOTICE 'Baseline StaffBranchAssignment backfill verified: successfully inserted % assignments for % staff members.',
    v_inserted_count, v_staff_count;
END $$;
