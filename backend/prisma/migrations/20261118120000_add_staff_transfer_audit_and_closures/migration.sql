BEGIN;

-- CreateEnum
CREATE TYPE "TransferAuditAction" AS ENUM ('SCHEDULED', 'ACTIVATED', 'CANCELLED', 'RESCHEDULED');

-- CreateEnum
CREATE TYPE "TransferActorType" AS ENUM ('USER', 'SYSTEM');

-- AlterTable
ALTER TABLE "Branch" ADD COLUMN "weeklyClosureDays" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[];

-- AlterTable
ALTER TABLE "StaffBranchAssignment" ADD COLUMN "isCancelled" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "StaffTransferAuditLog" (
    "id" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "fromBranchId" TEXT NOT NULL,
    "toBranchId" TEXT NOT NULL,
    "scheduledEffectiveDate" DATE NOT NULL,
    "previousEffectiveDate" DATE,
    "action" "TransferAuditAction" NOT NULL,
    "actorType" "TransferActorType" NOT NULL DEFAULT 'USER',
    "reason" TEXT NOT NULL,
    "performedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffTransferAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StaffBranchAssignment_isCancelled_idx" ON "StaffBranchAssignment"("isCancelled");

-- CreateIndex
CREATE INDEX "StaffTransferAuditLog_staffId_idx" ON "StaffTransferAuditLog"("staffId");

-- CreateIndex
CREATE INDEX "StaffTransferAuditLog_assignmentId_idx" ON "StaffTransferAuditLog"("assignmentId");

-- CreateIndex
CREATE INDEX "StaffTransferAuditLog_createdAt_idx" ON "StaffTransferAuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "StaffTransferAuditLog_action_idx" ON "StaffTransferAuditLog"("action");

-- CreateIndex
CREATE INDEX "StaffTransferAuditLog_actorType_idx" ON "StaffTransferAuditLog"("actorType");

-- AddForeignKey
ALTER TABLE "StaffTransferAuditLog" ADD CONSTRAINT "StaffTransferAuditLog_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffTransferAuditLog" ADD CONSTRAINT "StaffTransferAuditLog_fromBranchId_fkey" FOREIGN KEY ("fromBranchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffTransferAuditLog" ADD CONSTRAINT "StaffTransferAuditLog_toBranchId_fkey" FOREIGN KEY ("toBranchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffTransferAuditLog" ADD CONSTRAINT "StaffTransferAuditLog_performedById_fkey" FOREIGN KEY ("performedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey (Composite FK)
ALTER TABLE "StaffTransferAuditLog" ADD CONSTRAINT "StaffTransferAuditLog_assignmentId_staffId_toBranchId_fkey" FOREIGN KEY ("assignmentId", "staffId", "toBranchId") REFERENCES "StaffBranchAssignment"("id", "staffId", "branchId") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
