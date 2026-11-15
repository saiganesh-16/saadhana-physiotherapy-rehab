import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "./src/generated/prisma/client"

const connectionString = process.env.DATABASE_URL!

const adapter = new PrismaPg({
  connectionString,
})

const prisma = new PrismaClient({
  adapter,
})

async function main() {
  const branch = await prisma.branch.findUnique({
    where: {
      branchCode: "SIM",
    },
  })

  if (!branch) {
    throw new Error("Simhachalam branch not found")
  }

  const patient = await prisma.patient.findUnique({
    where: {
      patientNumber: "P1",
    },
  })

  if (!patient) {
    throw new Error("P1 patient not found")
  }

  const result = await prisma.$executeRaw`
    UPDATE "PatientVisit"
    SET "branchId" = ${branch.id}
    WHERE "patientId" = ${patient.id}
  `

  console.log(`Updated ${result} patient visit(s)`)
  console.log(`Branch: ${branch.name}`)
  console.log(`Patient: ${patient.patientNumber}`)
}

main()
  .catch((error) => {
    console.error("Assignment error:", error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })