import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../../src/generated/prisma/client"

const connectionString = process.env.DATABASE_URL!

const adapter = new PrismaPg({
  connectionString,
})

const prisma = new PrismaClient({
  adapter,
})

const branches = [
  {
    branchCode: "SIM",
    name: "Simhachalam",
    address:
      "Simhachalam Main Road, Beside Government Hospital, Simhachalam, Visakhapatnam - 530028",
    phone: "9908919220",
    mapUrl: "https://maps.app.goo.gl/dksFfHWRPR3wShWR9",
  },
  {
    branchCode: "PRA",
    name: "Prahaladhapuram",
    address:
      "Opposite Simhadri Women & Child Hospital, Simhachalam Road, Prahaladhapuram, Visakhapatnam",
    phone: null,
    mapUrl: "https://maps.app.goo.gl/DDVdUNPt6NaHK9hv9",
  },
  {
    branchCode: "KOT",
    name: "Kothapalem",
    address: null,
    phone: null,
    mapUrl: "https://maps.app.goo.gl/6aYn8L4dA6trrmGS6",
  },
]

async function main() {
  for (const branch of branches) {
    await prisma.branch.upsert({
      where: {
        branchCode: branch.branchCode,
      },
      update: {
        name: branch.name,
        address: branch.address,
        phone: branch.phone,
        mapUrl: branch.mapUrl,
      },
      create: branch,
    })
  }

  console.log("Branch records created successfully")
}

main()
  .catch((error) => {
    console.error("Branch seed error:", error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })