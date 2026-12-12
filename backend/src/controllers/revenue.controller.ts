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

export interface LedgerTransaction {
  id: string
  sourceId: string
  type: "TREATMENT_PROCEDURE" | "OP_CONSULTATION"
  categoryLabel: "Treatment Procedure" | "OP Consultation"
  transactionDate: Date
  recordedAmount: number
  patient: {
    id: string
    patientNumber: string
    name: string
    phone: string
    age: number
    gender: string
    place?: string | null
  }
  branch: {
    id: string
    name: string
    branchCode: string
  }
  details: {
    treatments?: string
    notes?: string | null
    problem?: string | null
    doctorReferral?: string | null
  }
}

/* =========================================================
   GET RECORDED BILLING REVENUE LEDGER
   Endpoint: GET /api/revenue/ledger
   Access: MASTER_DOCTOR (all branches / filtered),
           BRANCH_DOCTOR & STAFF_LEADER (assigned branch only)
   ========================================================= */

export const getRevenueLedger = async (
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
      category: rawCategory,
      search: rawSearch,
    } = req.query

    // 1. Pagination Validation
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

    // 2. Category Validation
    const validCategories = ["ALL", "TREATMENT", "OP"]
    let category = "ALL"
    if (rawCategory !== undefined && String(rawCategory).trim()) {
      const upperCat = String(rawCategory).trim().toUpperCase()
      if (!validCategories.includes(upperCat)) {
        return res.status(400).json({
          success: false,
          message: "Category must be one of: ALL, TREATMENT, OP",
        })
      }
      category = upperCat
    }

    // 3. Date Range Validation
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

    // 4. Strict Branch Scoping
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
          message: "You do not have access to view revenue for this branch",
        })
      }

      targetBranchId = user.branchId
    }

    // 5. Construct Where Clauses for Visits and OP
    const visitWhere: any = {}
    const opWhere: any = {}

    if (targetBranchId) {
      visitWhere.branchId = targetBranchId
      opWhere.branchId = targetBranchId
    }

    if (fromDate || toDate) {
      visitWhere.visitDate = {}
      opWhere.opDate = {}

      if (fromDate) {
        visitWhere.visitDate.gte = new Date(`${fromDate}T00:00:00.000`)
        opWhere.opDate.gte = new Date(`${fromDate}T00:00:00.000`)
      }
      if (toDate) {
        visitWhere.visitDate.lte = new Date(`${toDate}T23:59:59.999`)
        opWhere.opDate.lte = new Date(`${toDate}T23:59:59.999`)
      }
    }

    if (rawSearch && typeof rawSearch === "string" && rawSearch.trim()) {
      const q = rawSearch.trim()
      visitWhere.OR = [
        { patient: { name: { contains: q, mode: "insensitive" } } },
        { patient: { patientNumber: { contains: q, mode: "insensitive" } } },
        { patient: { phone: { contains: q } } },
        { treatments: { contains: q, mode: "insensitive" } },
      ]
      opWhere.OR = [
        { patient: { name: { contains: q, mode: "insensitive" } } },
        { patient: { patientNumber: { contains: q, mode: "insensitive" } } },
        { patient: { phone: { contains: q } } },
        { problem: { contains: q, mode: "insensitive" } },
      ]
    }

    // 6. Global Summaries Across Filtered Result Set (Independent of Pagination)
    let totalTreatmentRevenue = 0
    let treatmentCount = 0
    let totalOPRevenue = 0
    let opCount = 0

    const queryTreatments = category === "ALL" || category === "TREATMENT"
    const queryOP = category === "ALL" || category === "OP"

    const promises: Promise<any>[] = []

    if (queryTreatments) {
      promises.push(
        prisma.patientVisit.aggregate({
          where: visitWhere,
          _sum: { amount: true },
          _count: { id: true },
        }),
      )
    } else {
      promises.push(Promise.resolve(null))
    }

    if (queryOP) {
      promises.push(
        prisma.oPRecord.aggregate({
          where: opWhere,
          _sum: { amount: true },
          _count: { id: true },
        }),
      )
    } else {
      promises.push(Promise.resolve(null))
    }

    const [visitAgg, opAgg] = await Promise.all(promises)

    if (visitAgg) {
      totalTreatmentRevenue = visitAgg._sum.amount ? Number(visitAgg._sum.amount) : 0
      treatmentCount = visitAgg._count.id || 0
    }

    if (opAgg) {
      totalOPRevenue = opAgg._sum.amount ? Number(opAgg._sum.amount) : 0
      opCount = opAgg._count.id || 0
    }

    const totalRecordedBillingRevenue = Number(
      (totalTreatmentRevenue + totalOPRevenue).toFixed(2),
    )
    const totalTransactions = treatmentCount + opCount
    const totalPages = Math.max(1, Math.ceil(totalTransactions / limit))
    const averageRecordedTicketSize =
      totalTransactions > 0
        ? Number((totalRecordedBillingRevenue / totalTransactions).toFixed(2))
        : 0

    // 7. Fetch Paginated Chronological Transactions
    const skip = (page - 1) * limit
    let paginatedTransactions: LedgerTransaction[] = []

    if (category === "TREATMENT") {
      const visits = await prisma.patientVisit.findMany({
        where: visitWhere,
        skip,
        take: limit,
        orderBy: [
          { visitDate: "desc" },
          { id: "desc" },
        ],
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
        },
      })

      paginatedTransactions = visits.map((v) => ({
        id: `VISIT-${v.id}`,
        sourceId: v.id,
        type: "TREATMENT_PROCEDURE" as const,
        categoryLabel: "Treatment Procedure" as const,
        transactionDate: v.visitDate,
        recordedAmount: Number(v.amount || 0),
        patient: v.patient,
        branch: v.branch,
        details: {
          treatments: v.treatments,
          notes: v.notes,
        },
      }))
    } else if (category === "OP") {
      const opRecords = await prisma.oPRecord.findMany({
        where: opWhere,
        skip,
        take: limit,
        orderBy: [
          { opDate: "desc" },
          { id: "desc" },
        ],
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
        },
      })

      paginatedTransactions = opRecords.map((o) => ({
        id: `OP-${o.id}`,
        sourceId: o.id,
        type: "OP_CONSULTATION" as const,
        categoryLabel: "OP Consultation" as const,
        transactionDate: o.opDate,
        recordedAmount: Number(o.amount || 0),
        patient: o.patient,
        branch: o.branch,
        details: {
          problem: o.problem,
          doctorReferral: o.doctorReferral,
          notes: o.notes,
        },
      }))
    } else {
      // category === "ALL"
      // Fetch up to (skip + limit) from each source, merge, sort, and slice [skip, skip + limit]
      const fetchDepth = skip + limit

      const [visits, opRecords] = await Promise.all([
        prisma.patientVisit.findMany({
          where: visitWhere,
          take: fetchDepth,
          orderBy: [
            { visitDate: "desc" },
            { id: "desc" },
          ],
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
          },
        }),
        prisma.oPRecord.findMany({
          where: opWhere,
          take: fetchDepth,
          orderBy: [
            { opDate: "desc" },
            { id: "desc" },
          ],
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
          },
        }),
      ])

      const mappedVisits: LedgerTransaction[] = visits.map((v) => ({
        id: `VISIT-${v.id}`,
        sourceId: v.id,
        type: "TREATMENT_PROCEDURE" as const,
        categoryLabel: "Treatment Procedure" as const,
        transactionDate: v.visitDate,
        recordedAmount: Number(v.amount || 0),
        patient: v.patient,
        branch: v.branch,
        details: {
          treatments: v.treatments,
          notes: v.notes,
        },
      }))

      const mappedOP: LedgerTransaction[] = opRecords.map((o) => ({
        id: `OP-${o.id}`,
        sourceId: o.id,
        type: "OP_CONSULTATION" as const,
        categoryLabel: "OP Consultation" as const,
        transactionDate: o.opDate,
        recordedAmount: Number(o.amount || 0),
        patient: o.patient,
        branch: o.branch,
        details: {
          problem: o.problem,
          doctorReferral: o.doctorReferral,
          notes: o.notes,
        },
      }))

      const combined = [...mappedVisits, ...mappedOP].sort((a, b) => {
        const timeA = new Date(a.transactionDate).getTime()
        const timeB = new Date(b.transactionDate).getTime()
        if (timeB !== timeA) {
          return timeB - timeA
        }
        return b.id.localeCompare(a.id)
      })

      paginatedTransactions = combined.slice(skip, skip + limit)
    }

    return res.status(200).json({
      success: true,
      summary: {
        totalRecordedBillingRevenue,
        totalTreatmentRevenue,
        totalOPRevenue,
        totalTransactions,
        treatmentTransactionCount: treatmentCount,
        opTransactionCount: opCount,
        averageRecordedTicketSize,
        financialLabel: "Recorded Billing Revenue (Not Verified Cash Collected)",
      },
      pagination: {
        page,
        limit,
        totalTransactions,
        totalPages,
      },
      transactions: paginatedTransactions,
    })
  } catch (error) {
    console.error("Get revenue ledger error:", error)
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve recorded billing ledger",
    })
  }
}
