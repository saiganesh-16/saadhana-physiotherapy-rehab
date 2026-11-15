-- AlterTable
ALTER TABLE "OPRecord" ADD COLUMN     "amount" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Patient" ADD COLUMN     "registeredBranchId" TEXT;

-- CreateTable
CREATE TABLE "BranchPatientSequence" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "nextNumber" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BranchPatientSequence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BranchPatientSequence_branchId_key" ON "BranchPatientSequence"("branchId");

-- AddForeignKey
ALTER TABLE "Patient" ADD CONSTRAINT "Patient_registeredBranchId_fkey" FOREIGN KEY ("registeredBranchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BranchPatientSequence" ADD CONSTRAINT "BranchPatientSequence_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
