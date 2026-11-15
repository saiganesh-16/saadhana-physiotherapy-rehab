-- CreateTable
CREATE TABLE "OPRecord" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "opDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "problem" TEXT,
    "doctorReferral" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OPRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OPRecord_opDate_idx" ON "OPRecord"("opDate");

-- CreateIndex
CREATE INDEX "OPRecord_branchId_idx" ON "OPRecord"("branchId");

-- CreateIndex
CREATE UNIQUE INDEX "OPRecord_patientId_key" ON "OPRecord"("patientId");

-- AddForeignKey
ALTER TABLE "OPRecord" ADD CONSTRAINT "OPRecord_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OPRecord" ADD CONSTRAINT "OPRecord_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
