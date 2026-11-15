import { Request, Response } from "express"
import prisma from "../lib/prisma"

const INDIA_OFFSET = "+05:30"

function getDateRange(dateString: string) {
  const start = new Date(
    `${dateString}T00:00:00${INDIA_OFFSET}`,
  )

  const end = new Date(start)

  end.setDate(end.getDate() + 1)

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
    const date =
      String(
        req.query.date ||
          new Date()
            .toISOString()
            .slice(0, 10),
      )

    const branchId = req.query.branchId
      ? String(req.query.branchId)
      : undefined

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

    if (branchId) {
      visitWhere.branchId = branchId
      opWhere.branchId = branchId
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

    const totalRevenue =
      visits.reduce(
        (sum, visit) =>
          sum + Number(visit.amount || 0),
        0,
      )

    const uniquePatientIds =
      new Set(
        visits.map(
          (visit) => visit.patientId,
        ),
      )

    return res.json({
      success: true,

      date,

      summary: {
        totalPatients:
          uniquePatientIds.size,

        totalVisits: visits.length,

        newOP: opRecords.length,

        returningPatients:
          Math.max(
            uniquePatientIds.size -
              opRecords.length,
            0,
          ),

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