/*
  Warnings:

  - Made the column `branchId` on table `PatientVisit` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "PatientVisit" ALTER COLUMN "branchId" SET NOT NULL;
