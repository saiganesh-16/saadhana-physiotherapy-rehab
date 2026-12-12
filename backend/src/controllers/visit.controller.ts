import { Response } from "express"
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

/* =========================================================
   GET GLOBAL VISITS HISTORY
   Endpoint: GET /api/visits
   Access: MASTER_DOCTOR (all branches / filtered),
           BRANCH_DOCTOR & STAFF_LEADER (assigned branch only)
   ========================================================= */

export const getGlobalVisits = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const user = req.user
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    const {
      page: rawPage,
      limit: rawLimit,
      from: rawFrom,
      to: rawTo,
      branchId: rawBranchId,
      search: rawSearch,
    } = req.query

    // 1. Pagination Validation & Sanitation
    let page = 1
    if (rawPage !== undefined) {
      const parsedPage = parseInt(String(rawPage), 10)
      if (isNaN(parsedPage) || parsedPage < 1) {
        return res.status(400).json({
          success: false,
          message: "Page must be a positive integer",
        })
      }
      page = parsedPage
    }

    let limit = 20
    if (rawLimit !== undefined) {
      const parsedLimit = parseInt(String(rawLimit), 10)
      if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
        return res.status(400).json({
          success: false,
          message: "Limit must be a positive integer between 1 and 100",
        })
      }
      limit = parsedLimit
    }

    // 2. Date Range Validation
    let fromDate: string | undefined = undefined
    let toDate: string | undefined = undefined

    if (rawFrom !== undefined && String(rawFrom).trim()) {
      const trimmedFrom = String(rawFrom).trim()
      if (!isValidCalendarDate(trimmedFrom)) {
        return res.status(400).json({
          success: false,
          message: "Valid 'from' date in YYYY-MM-DD format is required",
        })
      }
      fromDate = trimmedFrom
    }

    if (rawTo !== undefined && String(rawTo).trim()) {
      const trimmedTo = String(rawTo).trim()
      if (!isValidCalendarDate(trimmedTo)) {
        return res.status(400).json({
          success: false,
          message: "Valid 'to' date in YYYY-MM-DD format is required",
        })
      }
      toDate = trimmedTo
    }

    if (fromDate && toDate && fromDate > toDate) {
      return res.status(400).json({
        success: false,
        message: "'from' date cannot be after 'to' date",
      })
    }

    // 3. Strict Branch Scoping
    let targetBranchId: string | undefined = undefined

    if (user.role === "MASTER_DOCTOR") {
      if (
        rawBranchId &&
        typeof rawBranchId === "string" &&
        rawBranchId.trim() &&
        rawBranchId.trim() !== "ALL"
      ) {
        targetBranchId = rawBranchId.trim()
      }
    } else {
      // Branch Doctor and Staff Leader
      if (!user.branchId) {
        return res.status(403).json({
          success: false,
          message: "Your account is not assigned to a clinic branch",
        })
      }

      if (
        rawBranchId &&
        typeof rawBranchId === "string" &&
        rawBranchId.trim() &&
        rawBranchId.trim() !== "ALL" &&
        rawBranchId.trim() !== user.branchId
      ) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to view visits for this branch",
        })
      }

      targetBranchId = user.branchId
    }

    // 4. Build Filter Query
    const where: any = {}

    if (targetBranchId) {
      where.branchId = targetBranchId
    }

    if (fromDate || toDate) {
      where.visitDate = {}
      if (fromDate) {
        where.visitDate.gte = new Date(`${fromDate}T00:00:00.000`)
      }
      if (toDate) {
        where.visitDate.lte = new Date(`${toDate}T23:59:59.999`)
      }
    }

    if (rawSearch && typeof rawSearch === "string" && rawSearch.trim()) {
      const q = rawSearch.trim()
      where.OR = [
        { patient: { name: { contains: q, mode: "insensitive" } } },
        { patient: { patientNumber: { contains: q, mode: "insensitive" } } },
        { patient: { phone: { contains: q } } },
        { treatments: { contains: q, mode: "insensitive" } },
      ]
    }

    // 5. Total Aggregations Across Complete Filtered Result Set (Independent of Pagination)
    const [totalVisits, sumAgg] = await Promise.all([
      prisma.patientVisit.count({ where }),
      prisma.patientVisit.aggregate({
        where,
        _sum: { amount: true },
      }),
    ])

    const totalRecordedAmount = sumAgg._sum.amount
      ? Number(sumAgg._sum.amount)
      : 0
    const totalPages = Math.max(1, Math.ceil(totalVisits / limit))
    const skip = (page - 1) * limit

    // 6. Fetch Paginated Slice
    const visits = await prisma.patientVisit.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        visitDate: "desc",
      },
      include: {
        patient: {
          select: {
            id: true,
            patientNumber: true,
            name: true,
            phone: true,
            age: true,
            gender: true,
            place: true,
          },
        },
        branch: {
          select: {
            id: true,
            name: true,
            branchCode: true,
          },
        },
        visitTreatments: {
          select: {
            id: true,
            unitPrice: true,
            treatment: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    })

    // 7. Enrich Slice with Unit Price Discrepancy Audit
    const enrichedVisits = visits.map((v) => {
      const sumUnitPrice = v.visitTreatments.reduce(
        (sum, vt) => sum + Number(vt.unitPrice || 0),
        0,
      )
      const recordedAmount = Number(v.amount || 0)
      const hasDiscrepancy =
        v.visitTreatments.length > 0 &&
        Math.abs(recordedAmount - sumUnitPrice) > 0.01

      return {
        id: v.id,
        visitDate: v.visitDate,
        createdAt: v.createdAt,
        updatedAt: v.updatedAt,
        treatments: v.treatments,
        amount: recordedAmount,
        notes: v.notes,
        patient: v.patient,
        branch: v.branch,
        visitTreatments: v.visitTreatments.map((vt) => ({
          id: vt.id,
          unitPrice: Number(vt.unitPrice),
          treatmentName: vt.treatment?.name || "",
        })),
        priceAudit: {
          expectedFromTreatments: Number(sumUnitPrice.toFixed(2)),
          recordedAmount: Number(recordedAmount.toFixed(2)),
          hasDiscrepancy,
          discrepancyAmount: hasDiscrepancy
            ? Number((recordedAmount - sumUnitPrice).toFixed(2))
            : 0,
        },
      }
    })

    const averageAmountPerVisit =
      totalVisits > 0
        ? Number((totalRecordedAmount / totalVisits).toFixed(2))
        : 0

    return res.status(200).json({
      success: true,
      summary: {
        totalVisits,
        totalRecordedAmount,
        averageAmountPerVisit,
        financialLabel: "Recorded Billing Amount",
      },
      pagination: {
        page,
        limit,
        totalVisits,
        totalPages,
      },
      visits: enrichedVisits,
    })
  } catch (error) {
    console.error("Get global visits error:", error)
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve visits history",
    })
  }
}
