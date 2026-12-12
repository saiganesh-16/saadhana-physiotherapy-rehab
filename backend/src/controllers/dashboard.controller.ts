import { Request, Response } from "express"
import prisma from "../lib/prisma"
import { AuthenticatedRequest } from "../middleware/auth.middleware"

const INDIA_OFFSET = "+05:30"
const CLINIC_TIMEZONE = "Asia/Kolkata"

const istDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: CLINIC_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

function formatClinicDateString(date: Date): string {
  const parts = istDateFormatter.formatToParts(date)
  const year = parts.find((p) => p.type === "year")?.value
  const month = parts.find((p) => p.type === "month")?.value
  const day = parts.find((p) => p.type === "day")?.value
  return `${year}-${month}-${day}`
}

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

function getDateRange(dateString: string) {
  const start = new Date(
    `${dateString}T00:00:00${INDIA_OFFSET}`,
  )

  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000)

  return {
    start,
    end,
  }
}

export const getDashboardSummary = async (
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

    let date = formatClinicDateString(new Date())

    if (req.query.date !== undefined) {
      const rawDate = String(req.query.date).trim()
      if (!isValidCalendarDate(rawDate)) {
        return res.status(400).json({
          success: false,
          message: "Valid date in YYYY-MM-DD format is required",
        })
      }
      date = rawDate
    }

    let selectedBranchId: string | undefined = req.query.branchId
      ? String(req.query.branchId)
      : undefined

    if (authReq.user.role !== "MASTER_DOCTOR") {
      if (!authReq.user.branchId) {
        return res.status(403).json({
          success: false,
          message: "Your account is not assigned to a branch",
        })
      }

      if (selectedBranchId && selectedBranchId !== authReq.user.branchId) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to this branch",
        })
      }

      selectedBranchId = authReq.user.branchId
    }

    const {
      start,
      end,
    } = getDateRange(date)

    const visitWhere: any = {
      visitDate: {
        gte: start,
        lt: end,
      },
    }

    const opWhere: any = {
      opDate: {
        gte: start,
        lt: end,
      },
    }

    if (selectedBranchId) {
      visitWhere.branchId = selectedBranchId
      opWhere.branchId = selectedBranchId
    }

    const visits =
      await prisma.patientVisit.findMany({
        where: visitWhere,

        include: {
          patient: true,
          branch: true,
        },

        orderBy: {
          visitDate: "desc",
        },
      })

    const opRecords =
      await prisma.oPRecord.findMany({
        where: opWhere,

        include: {
          patient: true,
          branch: true,
        },

        orderBy: {
          opDate: "desc",
        },
      })

    const treatmentRevenue =
      visits.reduce(
        (sum, visit) =>
          sum + Number(visit.amount || 0),
        0,
      )

    const opRevenue =
      opRecords.reduce(
        (sum, op) =>
          sum + Number(op.amount || 0),
        0,
      )

    const totalRevenue = treatmentRevenue + opRevenue

    const visitPatientIds = new Set(
      visits.map((visit) => visit.patientId),
    )
    const opPatientIds = new Set(
      opRecords.map((op) => op.patientId),
    )

    const allPatientIds = new Set([
      ...visitPatientIds,
      ...opPatientIds,
    ])

    const totalPatients = allPatientIds.size

    let returningCount = 0
    for (const patientId of visitPatientIds) {
      if (!opPatientIds.has(patientId)) {
        returningCount++
      }
    }
    const returningPatients = returningCount

    return res.json({
      success: true,

      date,

      branchId: selectedBranchId || null,

      summary: {
        totalPatients,

        totalVisits: visits.length,

        newOP: opRecords.length,

        returningPatients,

        treatmentRevenue,

        opRevenue,

        totalRevenue,
      },

      visits,
      opRecords,
    })
  } catch (error) {
    console.error(
      "Dashboard summary error:",
      error,
    )

    return res.status(500).json({
      success: false,
      message:
        "Failed to load dashboard data",
    })
  }
}