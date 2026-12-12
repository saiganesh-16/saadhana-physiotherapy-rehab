import { Request, Response } from "express"
import prisma from "../lib/prisma"
import { AuthenticatedRequest } from "../middleware/auth.middleware"

function isValidCalendarDate(dateString: string): boolean {
  if (typeof dateString !== "string") return false
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString.trim())
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12) return false
  if (day < 1 || day > 31) return false
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

function normalizePatientNumber(value: unknown): string {
  if (typeof value !== "string") return ""
  return value.trim().toUpperCase()
}

function getDateRange(dateString: string) {
  const start = new Date(`${dateString}T00:00:00`)
  const end = new Date(`${dateString}T23:59:59.999`)

  return { start, end }
}

export const createOPRecord = async (
  req: Request,
  res: Response,
) => {
  try {
    const authReq = req as AuthenticatedRequest

    if (!authReq.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    const {
      patientNumber,
      branchId,
      opDate,
      problem,
      doctorReferral,
      notes,
      amount,
    } = req.body

    const normalizedPatientNumber = normalizePatientNumber(patientNumber)

    if (!normalizedPatientNumber || !branchId || !opDate) {
      return res.status(400).json({
        success: false,
        message:
          "Patient number, branch and OP date are required",
      })
    }

    if (typeof opDate !== "string" || !isValidCalendarDate(opDate)) {
      return res.status(400).json({
        success: false,
        message: "Valid OP date in YYYY-MM-DD format is required",
      })
    }

    let targetBranchId = branchId

    if (authReq.user.role !== "MASTER_DOCTOR") {
      if (!authReq.user.branchId) {
        return res.status(403).json({
          success: false,
          message: "Your account is not assigned to a branch",
        })
      }

      if (branchId !== authReq.user.branchId) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to this branch",
        })
      }

      targetBranchId = authReq.user.branchId
    }

    let parsedAmount = 0
    if (amount !== undefined && amount !== null && amount !== "") {
      parsedAmount = Number(amount)
      if (
        !Number.isFinite(parsedAmount) ||
        parsedAmount < 0 ||
        parsedAmount > 10000000
      ) {
        return res.status(400).json({
          success: false,
          message: "Amount must be a valid non-negative number",
        })
      }
    }

    const patient = await prisma.patient.findUnique({
      where: {
        patientNumber: normalizedPatientNumber,
      },
    })

    if (!patient || !patient.isActive) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      })
    }

    const branch = await prisma.branch.findUnique({
      where: {
        id: targetBranchId,
      },
    })

    if (!branch || !branch.isActive) {
      return res.status(404).json({
        success: false,
        message: "Branch not found",
      })
    }

    const existingOP = await prisma.oPRecord.findUnique({
      where: {
        patientId: patient.id,
      },
    })

    if (existingOP) {
      return res.status(409).json({
        success: false,
        message:
          "This patient already has an OP record",
      })
    }

    const selectedDate = new Date(`${opDate}T12:00:00`)

    if (Number.isNaN(selectedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid OP date",
      })
    }

    const opRecord = await prisma.oPRecord.create({
      data: {
        patientId: patient.id,
        branchId: targetBranchId,
        opDate: selectedDate,
        problem: problem?.trim() || null,
        doctorReferral: doctorReferral?.trim() || null,
        notes: notes?.trim() || null,
        amount: parsedAmount,
      },

      include: {
        patient: true,
        branch: true,
      },
    })

    return res.status(201).json({
      success: true,
      message: "OP record created successfully",
      opRecord,
    })
  } catch (error) {
    console.error("Create OP record error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to create OP record",
    })
  }
}

export const getOPByDate = async (
  req: Request,
  res: Response,
) => {
  try {
    const authReq = req as AuthenticatedRequest

    if (!authReq.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    const { date, branchId } = req.query

    if (!date || typeof date !== "string" || !isValidCalendarDate(date)) {
      return res.status(400).json({
        success: false,
        message: "Valid date in YYYY-MM-DD format is required",
      })
    }

    let selectedBranchId: string | undefined =
      typeof branchId === "string" ? branchId : undefined

    if (authReq.user.role !== "MASTER_DOCTOR") {
      if (!authReq.user.branchId) {
        return res.status(403).json({
          success: false,
          message: "Your account is not assigned to a branch",
        })
      }

      if (typeof branchId === "string" && branchId !== authReq.user.branchId) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to this branch",
        })
      }

      selectedBranchId = authReq.user.branchId
    }

    const { start, end } = getDateRange(date)

    const where: any = {
      opDate: {
        gte: start,
        lte: end,
      },
    }

    if (selectedBranchId) {
      where.branchId = selectedBranchId
    }

    const records = await prisma.oPRecord.findMany({
      where,

      orderBy: [
        {
          opDate: "asc",
        },
        {
          createdAt: "asc",
        },
      ],

      include: {
        patient: true,
        branch: true,
      },
    })

    const totalRevenue = records.reduce(
      (sum, record) => sum + Number(record.amount || 0),
      0,
    )

    return res.json({
      success: true,
      date,
      branchId: selectedBranchId || null,
      count: records.length,
      totalRevenue,
      records,
    })
  } catch (error) {
    console.error("Get OP records error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to fetch OP records",
    })
  }
}