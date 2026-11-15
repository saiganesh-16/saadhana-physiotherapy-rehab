-- CreateTable
CREATE TABLE "Treatment" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "defaultPrice" DECIMAL(10,2) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Treatment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PatientVisitTreatment" (
    "id" TEXT NOT NULL,
    "visitId" TEXT NOT NULL,
    "treatmentId" TEXT NOT NULL,
    "unitPrice" DECIMAL(10,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PatientVisitTreatment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Treatment_name_key" ON "Treatment"("name");

-- CreateIndex
CREATE INDEX "PatientVisitTreatment_visitId_idx" ON "PatientVisitTreatment"("visitId");

-- CreateIndex
CREATE INDEX "PatientVisitTreatment_treatmentId_idx" ON "PatientVisitTreatment"("treatmentId");

-- CreateIndex
CREATE UNIQUE INDEX "PatientVisitTreatment_visitId_treatmentId_key" ON "PatientVisitTreatment"("visitId", "treatmentId");

-- AddForeignKey
ALTER TABLE "PatientVisitTreatment" ADD CONSTRAINT "PatientVisitTreatment_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "PatientVisit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PatientVisitTreatment" ADD CONSTRAINT "PatientVisitTreatment_treatmentId_fkey" FOREIGN KEY ("treatmentId") REFERENCES "Treatment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
