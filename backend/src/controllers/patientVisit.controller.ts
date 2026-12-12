import { Request, Response } from "express"
import prisma from "../lib/prisma"

import {
  AuthenticatedRequest,
} from "../middleware/auth.middleware"

/* =========================================================
   DATE RANGE & VALIDATION
   ========================================================= */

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

function getDateRange(
  dateString: string,
) {
  const start = new Date(
    `${dateString}T00:00:00`,
  )

  const end = new Date(
    `${dateString}T23:59:59.999`,
  )

  return {
    start,
    end,
  }
}

/* =========================================================
   BRANCH ACCESS
   ========================================================= */

const hasBranchAccess = (
  req: AuthenticatedRequest,
  branchId: string,
) => {
  if (!req.user) {
    return false
  }

  /*
   * Master Doctor can access
   * every branch.
   */
  if (
    req.user.role ===
    "MASTER_DOCTOR"
  ) {
    return true
  }

  /*
   * Branch Doctor and Staff Leader
   * can access only their own branch.
   */
  return (
    req.user.branchId ===
    branchId
  )
}

/* =========================================================
   CREATE PATIENT VISIT
   ========================================================= */

export const createPatientVisit = async (
  req: Request,
  res: Response,
) => {
  try {
    const authReq =
      req as AuthenticatedRequest

    const {
      patientNumber,
      branchId,
      visitDate,
      treatments,
      amount,
      notes,
    } = req.body

    const normalizedPatientNumber = normalizePatientNumber(patientNumber)

    if (
      !normalizedPatientNumber ||
      !branchId ||
      !visitDate ||
      !Array.isArray(treatments) ||
      treatments.length === 0 ||
      amount === undefined ||
      amount === null ||
      amount === ""
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Patient number, branch, visit date, treatments and amount are required",
      })
    }

    if (typeof visitDate !== "string" || !isValidCalendarDate(visitDate)) {
      return res.status(400).json({
        success: false,
        message: "Valid visit date in YYYY-MM-DD format is required",
      })
    }

    /*
     * The logged-in user must have
     * access to the selected branch.
     */
    if (
      !hasBranchAccess(
        authReq,
        branchId,
      )
    ) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have access to this branch",
      })
    }

    const patient =
      await prisma.patient.findUnique({
        where: {
          patientNumber: normalizedPatientNumber,
        },
      })

    if (
      !patient ||
      !patient.isActive
    ) {
      return res.status(404).json({
        success: false,
        message:
          "Patient not found",
      })
    }

    /*
     * Cross-branch visits:
     * A patient can receive care at any branch regardless of their
     * permanent registration branch.
     *
     * Authorization is verified against the physical visit branch (branchId),
     * which was already validated above.
     */

    const branch =
      await prisma.branch.findUnique({
        where: {
          id: branchId,
        },
      })

    if (
      !branch ||
      !branch.isActive
    ) {
      return res.status(404).json({
        success: false,
        message:
          "Branch not found",
      })
    }

    const treatmentRecords =
      await prisma.treatment.findMany({
        where: {
          id: {
            in: treatments,
          },

          isActive: true,
        },
      })

    if (
      treatmentRecords.length !==
      treatments.length
    ) {
      return res.status(400).json({
        success: false,
        message:
          "One or more selected treatments are invalid",
      })
    }

    const parsedAmount =
      Number(amount)

    if (
      !Number.isFinite(parsedAmount) ||
      parsedAmount < 0 ||
      parsedAmount > 10000000
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Amount must be a valid non-negative number",
      })
    }

    const selectedDate =
      new Date(
        `${visitDate}T12:00:00`,
      )

    if (
      Number.isNaN(
        selectedDate.getTime(),
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid visit date",
      })
    }

    const visit =
      await prisma.patientVisit.create({
        data: {
          patientId:
            patient.id,

          branchId,

          visitDate:
            selectedDate,

          treatments:
            treatmentRecords
              .map(
                (t) => t.name,
              )
              .join(", "),

          amount:
            parsedAmount,

          notes:
            typeof notes === "string" ? notes.trim() || null : null,

          visitTreatments: {
            create:
              treatmentRecords.map(
                (treatment) => ({
                  treatmentId:
                    treatment.id,

                  unitPrice: treatment.defaultPrice,
                }),
              ),
          },
        },

        include: {
          patient: true,

          branch: true,

          visitTreatments: {
            include: {
              treatment: true,
            },
          },
        },
      })

    return res.status(201).json({
      success: true,
      message:
        "Patient visit recorded successfully",
      visit,
    })
  } catch (error) {
    console.error(
      "Create patient visit error:",
      error,
    )

    return res.status(500).json({
      success: false,
      message:
        "Failed to record patient visit",
    })
  }
}

/* =========================================================
   GET PATIENT VISITS
   ========================================================= */

export const getPatientVisits = async (
  req: Request,
  res: Response,
) => {
  try {
    const authReq =
      req as AuthenticatedRequest

    const normalizedPatientNumber =
      normalizePatientNumber(
        req.params.patientNumber,
      )

    if (!normalizedPatientNumber) {
      return res.status(400).json({
        success: false,
        message:
          "Patient number is required",
      })
    }

    const patient =
      await prisma.patient.findUnique({
        where: {
          patientNumber:
            normalizedPatientNumber,
        },
      })

    if (!patient) {
      return res.status(404).json({
        success: false,
        message:
          "Patient not found",
      })
    }

    /*
     * Secure visit-history access:
     * - Master Doctor can view all visits across all branches, or filter by ?branchId.
     * - Branch Doctor / Staff Leader can view visits for their assigned branch.
     */
    const visitWhere: any = {
      patientId: patient.id,
    }

    if (
      authReq.user &&
      authReq.user.role !== "MASTER_DOCTOR"
    ) {
      if (!authReq.user.branchId) {
        return res.status(403).json({
          success: false,
          message: "Your account is not assigned to a branch",
        })
      }
      visitWhere.branchId = authReq.user.branchId
    } else if (
      typeof req.query.branchId === "string" &&
      req.query.branchId
    ) {
      visitWhere.branchId = req.query.branchId
    }

    const visits =
      await prisma.patientVisit.findMany({
        where: visitWhere,

        orderBy: {
          visitDate:
            "desc",
        },

        include: {
          branch: true,

          visitTreatments: {
            include: {
              treatment: true,
            },
          },
        },
      })

    return res.json({
      success: true,
      patient,
      visits,
    })
  } catch (error) {
    console.error(
      "Get patient visits error:",
      error,
    )

    return res.status(500).json({
      success: false,
      message:
        "Failed to fetch patient visits",
    })
  }
}

/* =========================================================
   GET DAILY PATIENTS BY DATE
   ========================================================= */

export const getDailyPatientsByDate =
  async (
    req: Request,
    res: Response,
  ) => {
    try {
      const authReq =
        req as AuthenticatedRequest

      const {
        date,
        branchId,
      } = req.query

      if (
        !date ||
        typeof date !==
          "string" ||
        !isValidCalendarDate(date)
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Valid date in YYYY-MM-DD format is required",
        })
      }

      /*
       * Master Doctor may request
       * a specific branch.
       *
       * Branch Doctor / Staff Leader
       * automatically use their own branch.
       */
      let selectedBranchId =
        typeof branchId ===
        "string"
          ? branchId
          : undefined

      if (
        authReq.user &&
        authReq.user.role !==
          "MASTER_DOCTOR"
      ) {
        selectedBranchId =
          authReq.user.branchId ||
          undefined
      }

      if (
        typeof branchId ===
          "string" &&
        !hasBranchAccess(
          authReq,
          branchId,
        )
      ) {
        return res.status(403).json({
          success: false,
          message:
            "You do not have access to this branch",
        })
      }

      const {
        start,
        end,
      } =
        getDateRange(
          date,
        )

      const where: any = {
        visitDate: {
          gte: start,
          lte: end,
        },
      }

      if (
        selectedBranchId
      ) {
        where.branchId =
          selectedBranchId
      }

      const visits =
        await prisma.patientVisit.findMany({
          where,

          orderBy: {
            visitDate:
              "asc",
          },

          include: {
            patient: true,

            branch: true,

            visitTreatments: {
              include: {
                treatment: true,
              },
            },
          },
        })

      const totalRevenue =
        visits.reduce(
          (
            total,
            visit,
          ) =>
            total +
            Number(
              visit.amount,
            ),
          0,
        )

      return res.json({
        success: true,
        date,
        branchId:
          selectedBranchId ||
          null,
        count:
          visits.length,
        totalRevenue,
        visits,
      })
    } catch (error) {
      console.error(
        "Get daily patients error:",
        error,
      )

      return res.status(500).json({
        success: false,
        message:
          "Failed to fetch daily patients",
      })
    }
  }