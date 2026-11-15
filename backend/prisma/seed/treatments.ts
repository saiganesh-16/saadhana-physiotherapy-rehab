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

const treatments = [
  {
    name: "PEMF",
    defaultPrice: 0,
  },
  {
    name: "TENS",
    defaultPrice: 0,
  },
  {
    name: "IFT",
    defaultPrice: 0,
  },
  {
    name: "Ultrasound",
    defaultPrice: 0,
  },
  {
    name: "Longwave Diathermy",
    defaultPrice: 0,
  },
  {
    name: "Therapeutic Massager",
    defaultPrice: 0,
  },
  {
    name: "Stretch / Traction Bed",
    defaultPrice: 0,
  },
  {
    name: "Exercise Equipment",
    defaultPrice: 0,
  },
  {
    name: "Needle Therapy",
    defaultPrice: 0,
  },
  {
    name: "Other",
    defaultPrice: 0,
  },
]

async function main() {
  for (const treatment of treatments) {
    await prisma.treatment.upsert({
      where: {
        name: treatment.name,
      },
      update: {},
      create: {
        name: treatment.name,
        defaultPrice: treatment.defaultPrice,
      },
    })
  }

  console.log("Treatment catalog created successfully")
}

main()
  .catch((error) => {
    console.error("Treatment seed error:", error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })