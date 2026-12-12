import { Request, Response } from "express"
import prisma from "../lib/prisma"
import { AuthenticatedRequest } from "../middleware/auth.middleware"

const INDIA_OFFSET = "+05:30"
const CLINIC_TIMEZONE = "Asia/Kolkata"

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

const istDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: CLINIC_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

function startOfDay(dateString: string) {
  return new Date(
    `${dateString}T00:00:00${INDIA_OFFSET}`,
  )
}

function nextDay(date: Date) {
  return new Date(date.getTime() + 24 * 60 * 60 * 1000)
}

function formatDate(date: Date): string {
  const parts = istDateFormatter.formatToParts(date)
  const year = parts.find((p) => p.type === "year")?.value
  const month = parts.find((p) => p.type === "month")?.value
  const day = parts.find((p) => p.type === "day")?.value

  return `${year}-${month}-${day}`
}

export const getAnalytics = async (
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

    let from = formatDate(new Date())
    let to = from

    if (req.query.from !== undefined) {
      const rawFrom = String(req.query.from).trim()
      if (!isValidCalendarDate(rawFrom)) {
        return res.status(400).json({
          success: false,
          message: "Valid 'from' date in YYYY-MM-DD format is required",
        })
      }
      from = rawFrom
    }

    if (req.query.to !== undefined) {
      const rawTo = String(req.query.to).trim()
      if (!isValidCalendarDate(rawTo)) {
        return res.status(400).json({
          success: false,
          message: "Valid 'to' date in YYYY-MM-DD format is required",
        })
      }
      to = rawTo
    } else {
      to = from
    }

    if (from > to) {
      return res.status(400).json({
        success: false,
        message: "'from' date cannot be after 'to' date",
      })
    }

    const rawBranchParam = req.query.branchId
      ? String(req.query.branchId).trim()
      : ""

    let selectedBranchId: string | undefined =
      rawBranchParam && rawBranchParam.toUpperCase() !== "ALL"
        ? rawBranchParam
        : undefined

    if (authReq.user.role !== "MASTER_DOCTOR") {
      if (!authReq.user.branchId) {
        return res.status(403).json({
          success: false,
          message: "Your account is not assigned to a branch",
        })
      }

      if (rawBranchParam && rawBranchParam !== authReq.user.branchId) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to this branch",
        })
      }

      selectedBranchId = authReq.user.branchId
    }

    const baseBranchWhere = selectedBranchId
      ? { branchId: selectedBranchId }
      : {}

    const [earliestVisitAgg, earliestOpAgg] = await Promise.all([
      prisma.patientVisit.aggregate({
        where: baseBranchWhere,
        _min: { visitDate: true },
      }),
      prisma.oPRecord.aggregate({
        where: baseBranchWhere,
        _min: { opDate: true },
      }),
    ])

    const minTimestamps: number[] = []
    if (earliestVisitAgg._min.visitDate) {
      minTimestamps.push(earliestVisitAgg._min.visitDate.getTime())
    }
    if (earliestOpAgg._min.opDate) {
      minTimestamps.push(earliestOpAgg._min.opDate.getTime())
    }

    const earliestDate =
      minTimestamps.length > 0
        ? formatDate(new Date(Math.min(...minTimestamps)))
        : null
    const earliestMonth = earliestDate ? earliestDate.slice(0, 7) : null

    const currentDate = formatDate(new Date())
    const currentMonth = currentDate.slice(0, 7)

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

    const allPatientIds = new Set([
      ...visits.map((visit) => visit.patientId),
      ...opRecords.map((op) => op.patientId),
    ])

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
          treatmentRevenue: number
          opRevenue: number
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
        treatmentRevenue: 0,
        opRevenue: 0,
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

      const vAmt = Number(
        visit.amount || 0,
      )

      day.visits += 1
      day.patients.add(
        visit.patientId,
      )
      day.treatmentRevenue += vAmt
      day.revenue += vAmt
    }

    for (const op of opRecords) {
      const key =
        formatDate(
          new Date(op.opDate),
        )

      const day =
        dailyMap.get(key)

      if (day) {
        const opAmt = Number(
          op.amount || 0,
        )
        day.op += 1
        day.patients.add(op.patientId)
        day.opRevenue += opAmt
        day.revenue += opAmt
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
        treatmentRevenue: day.treatmentRevenue,
        opRevenue: day.opRevenue,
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
          opCount: number
          treatmentRevenue: number
          opRevenue: number
          revenue: number
        }
      >()

    for (const visit of visits) {
      const branchKey =
        visit.branchId

      let current =
        branchMap.get(branchKey)

      if (!current) {
        current = {
          branchId: branchKey,
          branchName:
            visit.branch.name,
          visits: 0,
          opCount: 0,
          treatmentRevenue: 0,
          opRevenue: 0,
          revenue: 0,
        }
        branchMap.set(branchKey, current)
      }

      const vAmt = Number(
        visit.amount || 0,
      )
      current.visits += 1
      current.treatmentRevenue += vAmt
      current.revenue += vAmt
    }

    for (const op of opRecords) {
      const branchKey =
        op.branchId

      let current =
        branchMap.get(branchKey)

      if (!current) {
        current = {
          branchId: branchKey,
          branchName:
            op.branch.name,
          visits: 0,
          opCount: 0,
          treatmentRevenue: 0,
          opRevenue: 0,
          revenue: 0,
        }
        branchMap.set(branchKey, current)
      }

      const opAmt = Number(
        op.amount || 0,
      )
      current.opCount += 1
      current.opRevenue += opAmt
      current.revenue += opAmt
    }

    return res.json({
      success: true,

      range: {
        from,
        to,
      },

      earliestDate,
      earliestMonth,
      currentDate,
      currentMonth,

      branchId: selectedBranchId || null,

      summary: {
        totalPatients:
          allPatientIds.size,

        totalVisits:
          visits.length,

        totalOP:
          opRecords.length,

        treatmentRevenue,

        opRevenue,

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