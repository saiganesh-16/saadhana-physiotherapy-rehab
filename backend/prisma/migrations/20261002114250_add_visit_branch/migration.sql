-- AlterTable
ALTER TABLE "PatientVisit" ADD COLUMN     "branchId" TEXT;

-- CreateIndex
CREATE INDEX "PatientVisit_branchId_idx" ON "PatientVisit"("branchId");

-- AddForeignKey
ALTER TABLE "PatientVisit" ADD CONSTRAINT "PatientVisit_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
