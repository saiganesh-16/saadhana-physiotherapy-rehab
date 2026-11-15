import { Request, Response } from "express"
import prisma from "../lib/prisma"

import {
  AuthenticatedRequest,
} from "../middleware/auth.middleware"

/* =========================================================
   DATE RANGE
   ========================================================= */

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

    if (
      !patientNumber ||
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
          patientNumber,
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
     * A branch-specific user can only
     * work with a patient from a branch
     * they are authorized to access.
     *
     * Master Doctor can work with patients
     * from any registration branch.
     */
    if (
      !hasBranchAccess(
        authReq,
        patient.registeredBranchId ||
          branchId,
      )
    ) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have access to this patient's registration branch",
      })
    }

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
      Number.isNaN(
        parsedAmount,
      ) ||
      parsedAmount < 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid amount",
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
            notes || null,

          visitTreatments: {
            create:
              treatmentRecords.map(
                (treatment) => ({
                  treatmentId:
                    treatment.id,

                  unitPrice: 0,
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

    const patientNumber =
      String(
        req.params.patientNumber,
      )

    const patient =
      await prisma.patient.findUnique({
        where: {
          patientNumber,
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
     * Branch-specific users can only
     * view patients registered under
     * their branch.
     */
    if (
      !hasBranchAccess(
        authReq,
        patient.registeredBranchId ||
          "",
      )
    ) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have access to this patient's registration branch",
      })
    }

    const visits =
      await prisma.patientVisit.findMany({
        where: {
          patientId:
            patient.id,
        },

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
          "string"
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Date is required",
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