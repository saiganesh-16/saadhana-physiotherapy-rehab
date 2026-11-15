import { Request, Response } from "express"
import prisma from "../lib/prisma"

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
    const {
      patientNumber,
      branchId,
      opDate,
      problem,
      doctorReferral,
      notes,
    } = req.body

    if (!patientNumber || !branchId || !opDate) {
      return res.status(400).json({
        success: false,
        message:
          "Patient number, branch and OP date are required",
      })
    }

    const patient = await prisma.patient.findUnique({
      where: {
        patientNumber,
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
        id: branchId,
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
        branchId,
        opDate: selectedDate,
        problem: problem || null,
        doctorReferral: doctorReferral || null,
        notes: notes || null,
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
    const { date, branchId } = req.query

    if (!date || typeof date !== "string") {
      return res.status(400).json({
        success: false,
        message: "Date is required",
      })
    }

    const { start, end } = getDateRange(date)

    const where: any = {
      opDate: {
        gte: start,
        lte: end,
      },
    }

    if (branchId && typeof branchId === "string") {
      where.branchId = branchId
    }

    const records = await prisma.oPRecord.findMany({
      where,

      orderBy: {
        opDate: "asc",
      },

      include: {
        patient: true,
        branch: true,
      },
    })

    return res.json({
      success: true,
      date,
      count: records.length,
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