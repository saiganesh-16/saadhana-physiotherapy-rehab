import "dotenv/config"
import bcrypt from "bcrypt"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../../src/generated/prisma/client"

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
})

const prisma = new PrismaClient({
  adapter,
})

const accounts = [
  {
    username: "masterdoctor@gmail.com",
    password: "Master@123",
    role: "MASTER_DOCTOR" as const,
    branchCode: null,
  },
  {
    username: "doctor1@gmail.com",
    password: "Doctor1@123",
    role: "BRANCH_DOCTOR" as const,
    branchCode: "SIM",
  },
  {
    username: "doctor2@gmail.com",
    password: "Doctor2@123",
    role: "BRANCH_DOCTOR" as const,
    branchCode: "PRA",
  },
  {
    username: "doctor3@gmail.com",
    password: "Doctor3@123",
    role: "BRANCH_DOCTOR" as const,
    branchCode: "KOT",
  },
  {
    username: "staffleader1@gmail.com",
    password: "StaffLeader1@123",
    role: "STAFF_LEADER" as const,
    branchCode: "SIM",
  },
  {
    username: "staffleader2@gmail.com",
    password: "StaffLeader2@123",
    role: "STAFF_LEADER" as const,
    branchCode: "PRA",
  },
  {
    username: "staffleader3@gmail.com",
    password: "StaffLeader3@123",
    role: "STAFF_LEADER" as const,
    branchCode: "KOT",
  },
]

async function main() {
  for (const account of accounts) {
    const branch = account.branchCode
      ? await prisma.branch.findUnique({
          where: {
            branchCode: account.branchCode,
          },
        })
      : null

    if (account.branchCode && !branch) {
      throw new Error(
        `Branch ${account.branchCode} was not found`,
      )
    }

    const passwordHash = await bcrypt.hash(
      account.password,
      12,
    )

    if (account.role === "MASTER_DOCTOR") {
      const doctor = await prisma.doctor.upsert({
        where: {
          doctorNumber: "D-MASTER",
        },
        update: {
          name: "Master Doctor",
          isMaster: true,
          isActive: true,
        },
        create: {
          doctorNumber: "D-MASTER",
          name: "Master Doctor",
          qualification: "B.P.T",
          specialization: "Clinic Management",
          isMaster: true,
          isActive: true,
        },
      })

      await prisma.user.upsert({
        where: {
          username: account.username,
        },
        update: {
          passwordHash,
          role: account.role,
          branchId: null,
          doctorId: doctor.id,
          isActive: true,
        },
        create: {
          username: account.username,
          passwordHash,
          role: account.role,
          doctorId: doctor.id,
          isActive: true,
        },
      })
    }

    if (account.role === "BRANCH_DOCTOR") {
      const doctorNumber =
        account.branchCode === "SIM"
          ? "D1"
          : account.branchCode === "PRA"
            ? "D2"
            : "D3"

      const doctor = await prisma.doctor.upsert({
        where: {
          doctorNumber,
        },
        update: {
          name: `Branch Doctor ${doctorNumber.slice(1)}`,
          branchId: branch!.id,
          isActive: true,
        },
        create: {
          doctorNumber,
          name: `Branch Doctor ${doctorNumber.slice(1)}`,
          qualification: "B.P.T",
          specialization: "Physiotherapy",
          branchId: branch!.id,
          isActive: true,
        },
      })

      await prisma.user.upsert({
        where: {
          username: account.username,
        },
        update: {
          passwordHash,
          role: account.role,
          branchId: branch!.id,
          doctorId: doctor.id,
          isActive: true,
        },
        create: {
          username: account.username,
          passwordHash,
          role: account.role,
          branchId: branch!.id,
          doctorId: doctor.id,
          isActive: true,
        },
      })
    }

    if (account.role === "STAFF_LEADER") {
      const staffNumber =
        account.branchCode === "SIM"
          ? "S1"
          : account.branchCode === "PRA"
            ? "S2"
            : "S3"

      const staff = await prisma.staff.upsert({
        where: {
          staffNumber,
        },
        update: {
          name: `Staff Leader ${staffNumber.slice(1)}`,
          branchId: branch!.id,
          isActive: true,
        },
        create: {
          staffNumber,
          name: `Staff Leader ${staffNumber.slice(1)}`,
          age: 30,
          gender: "Not Specified",
          experience: "Demo",
          branchId: branch!.id,
          isActive: true,
        },
      })

      await prisma.user.upsert({
        where: {
          username: account.username,
        },
        update: {
          passwordHash,
          role: account.role,
          branchId: branch!.id,
          staffId: staff.id,
          isActive: true,
        },
        create: {
          username: account.username,
          passwordHash,
          role: account.role,
          branchId: branch!.id,
          staffId: staff.id,
          isActive: true,
        },
      })
    }

    console.log(`Created/updated: ${account.username}`)
  }
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })