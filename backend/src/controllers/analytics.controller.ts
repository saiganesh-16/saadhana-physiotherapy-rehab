import { Request, Response } from "express"
import prisma from "../lib/prisma"

const INDIA_OFFSET = "+05:30"

function startOfDay(dateString: string) {
  return new Date(
    `${dateString}T00:00:00${INDIA_OFFSET}`,
  )
}

function nextDay(date: Date) {
  const result = new Date(date)
  result.setDate(result.getDate() + 1)
  return result
}

function formatDate(date: Date) {
  return date
    .toISOString()
    .slice(0, 10)
}

export const getAnalytics = async (
  req: Request,
  res: Response,
) => {
  try {
    const from = String(
      req.query.from ||
        new Date()
          .toISOString()
          .slice(0, 10),
    )

    const to = String(
      req.query.to || from,
    )

    const branchId = req.query.branchId
      ? String(req.query.branchId)
      : undefined

    const start = startOfDay(from)

    const end = nextDay(
      startOfDay(to),
    )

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
          visitTreatments: {
            include: {
              treatment: true,
            },
          },
        },

        orderBy: {
          visitDate: "asc",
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
          opDate: "asc",
        },
      })

    const totalRevenue =
      visits.reduce(
        (sum, visit) =>
          sum + Number(visit.amount || 0),
        0,
      )

    const uniquePatients =
      new Set(
        visits.map(
          (visit) => visit.patientId,
        ),
      )

    /*
     * Treatment statistics
     */
    const treatmentMap =
      new Map<
        string,
        {
          name: string
          count: number
        }
      >()

    for (const visit of visits) {
      if (
        visit.visitTreatments.length > 0
      ) {
        for (const item of visit.visitTreatments) {
          const name =
            item.treatment.name

          const current =
            treatmentMap.get(name)

          if (current) {
            current.count += 1
          } else {
            treatmentMap.set(name, {
              name,
              count: 1,
            })
          }
        }
      } else if (visit.treatments) {
        const names =
          visit.treatments
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)

        for (const name of names) {
          const current =
            treatmentMap.get(name)

          if (current) {
            current.count += 1
          } else {
            treatmentMap.set(name, {
              name,
              count: 1,
            })
          }
        }
      }
    }

    const treatmentStats =
      Array.from(
        treatmentMap.values(),
      ).sort(
        (a, b) =>
          b.count - a.count,
      )

    /*
     * Daily statistics
     */
    const dailyMap =
      new Map<
        string,
        {
          date: string
          visits: number
          patients: Set<string>
          revenue: number
          op: number
        }
      >()

    let cursor = new Date(start)

    while (cursor < end) {
      const key = formatDate(cursor)

      dailyMap.set(key, {
        date: key,
        visits: 0,
        patients: new Set(),
        revenue: 0,
        op: 0,
      })

      cursor = nextDay(cursor)
    }

    for (const visit of visits) {
      const key =
        formatDate(
          new Date(visit.visitDate),
        )

      const day =
        dailyMap.get(key)

      if (!day) {
        continue
      }

      day.visits += 1
      day.patients.add(
        visit.patientId,
      )
      day.revenue += Number(
        visit.amount || 0,
      )
    }

    for (const op of opRecords) {
      const key =
        formatDate(
          new Date(op.opDate),
        )

      const day =
        dailyMap.get(key)

      if (day) {
        day.op += 1
      }
    }

    const dailyStats =
      Array.from(
        dailyMap.values(),
      ).map((day) => ({
        date: day.date,
        visits: day.visits,
        patients:
          day.patients.size,
        revenue: day.revenue,
        op: day.op,
      }))

    /*
     * Branch statistics
     */
    const branchMap =
      new Map<
        string,
        {
          branchId: string
          branchName: string
          visits: number
          revenue: number
        }
      >()

    for (const visit of visits) {
      const branchKey =
        visit.branchId

      const current =
        branchMap.get(branchKey)

      if (current) {
        current.visits += 1
        current.revenue += Number(
          visit.amount || 0,
        )
      } else {
        branchMap.set(branchKey, {
          branchId: branchKey,
          branchName:
            visit.branch.name,
          visits: 1,
          revenue: Number(
            visit.amount || 0,
          ),
        })
      }
    }

    return res.json({
      success: true,

      range: {
        from,
        to,
      },

      summary: {
        totalPatients:
          uniquePatients.size,

        totalVisits:
          visits.length,

        totalOP:
          opRecords.length,

        totalRevenue,

        averageRevenuePerVisit:
          visits.length > 0
            ? totalRevenue /
              visits.length
            : 0,
      },

      dailyStats,

      treatmentStats,

      branchStats:
        Array.from(
          branchMap.values(),
        ),

      visits,
      opRecords,
    })
  } catch (error) {
    console.error(
      "Analytics error:",
      error,
    )

    return res.status(500).json({
      success: false,
      message:
        "Failed to load analytics",
    })
  }
}