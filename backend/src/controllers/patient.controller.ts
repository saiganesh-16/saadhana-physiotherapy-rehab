import { Request, Response } from "express"

import prisma from "../lib/prisma"

import {
  AuthenticatedRequest,
} from "../middleware/auth.middleware"

/* =========================================================
   PATIENT NUMBER GENERATOR
   ========================================================= */

const generatePatientNumber = async (
  tx: any,
  branchId: string,
) => {
  const branch =
    await tx.branch.findUnique({
      where: {
        id: branchId,
      },
    })

  if (!branch) {
    throw new Error("Branch not found")
  }

  const prefixMap: Record<
    string,
    string
  > = {
    SIM: "SP",
    PRA: "PP",
    KOT: "KP",
  }

  const prefix =
    prefixMap[branch.branchCode]

  if (!prefix) {
    throw new Error(
      `Patient ID prefix is not configured for branch ${branch.branchCode}`,
    )
  }

  let sequence =
    await tx.branchPatientSequence.findUnique(
      {
        where: {
          branchId,
        },
      },
    )

  if (!sequence) {
    sequence =
      await tx.branchPatientSequence.create({
        data: {
          branchId,
          nextNumber: 1,
        },
      })
  }

  const patientNumber =
    `${prefix}${sequence.nextNumber}`

  await tx.branchPatientSequence.update({
    where: {
      branchId,
    },

    data: {
      nextNumber: {
        increment: 1,
      },
    },
  })

  return patientNumber
}

/* =========================================================
   BRANCH ACCESS HELPER
   ========================================================= */

const hasBranchAccess = (
  req: AuthenticatedRequest,
  branchId: string | null,
) => {
  if (!req.user) {
    return false
  }

  /*
   * Master Doctor can access all branches.
   */
  if (
    req.user.role ===
    "MASTER_DOCTOR"
  ) {
    return true
  }

  /*
   * A patient without a registered
   * branch cannot be accessed by
   * a branch-specific account for
   * branch-restricted operations.
   */
  if (!branchId) {
    return false
  }

  /*
   * Branch Doctor / Staff Leader
   * can access their own branch.
   */
  return (
    req.user.branchId ===
    branchId
  )
}

/* =========================================================
   CREATE PATIENT
   ========================================================= */

export const createPatient = async (
  req: Request,
  res: Response,
) => {
  try {
    const authReq =
      req as AuthenticatedRequest

    const {
      branchId,
      name,
      age,
      gender,
      phone,
      place,
      problem,
      doctorReferral,
    } = req.body

    if (
      !branchId ||
      !name ||
      age === undefined ||
      !gender ||
      !phone
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Branch, name, age, gender and phone are required",
      })
    }

    /*
     * A new patient's registration branch
     * must belong to the logged-in user,
     * unless the user is Master Doctor.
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
      await prisma.$transaction(
        async (tx) => {
          const branch =
            await tx.branch.findUnique({
              where: {
                id: branchId,
              },
            })

          if (
            !branch ||
            !branch.isActive
          ) {
            throw new Error(
              "Invalid or inactive branch",
            )
          }

          /*
           * Patient number is generated
           * from the ORIGINAL registration
           * branch and never changes.
           */
          const patientNumber =
            await generatePatientNumber(
              tx,
              branchId,
            )

          return await tx.patient.create({
            data: {
              patientNumber,

              name:
                name.trim(),

              age:
                Number(age),

              gender:
                gender.trim(),

              phone:
                phone.trim(),

              place:
                place?.trim() ||
                null,

              problem:
                problem?.trim() ||
                null,

              doctorReferral:
                doctorReferral?.trim() ||
                null,

              registeredBranchId:
                branchId,
            },

            include: {
              registeredBranch: true,
            },
          })
        },
      )

    return res.status(201).json({
      success: true,
      message:
        "Patient registered successfully",
      patient,
    })
  } catch (error) {
    console.error(
      "Create patient error:",
      error,
    )

    return res.status(500).json({
      success: false,
      message:
        "Failed to register patient",
    })
  }
}

/* =========================================================
   GET ALL PATIENTS
   ========================================================= */

export const getAllPatients = async (
  req: Request,
  res: Response,
) => {
  try {
    const authReq =
      req as AuthenticatedRequest

    const requestedBranchId =
      typeof req.query.branchId ===
      "string"
        ? req.query.branchId
        : undefined

    /*
     * Master Doctor can select any branch
     * or All Branches.
     *
     * Branch Doctor / Staff Leader
     * automatically stay within their
     * assigned branch.
     */
    let branchId =
      requestedBranchId

    if (
      authReq.user &&
      authReq.user.role !==
        "MASTER_DOCTOR"
    ) {
      branchId =
        authReq.user.branchId ||
        undefined
    }

    /*
     * Prevent a branch-specific user
     * from requesting another branch.
     */
    if (
      requestedBranchId &&
      !hasBranchAccess(
        authReq,
        requestedBranchId,
      )
    ) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have access to this branch",
      })
    }

    const patients =
      await prisma.patient.findMany({
        where: {
          isActive: true,

          ...(branchId
            ? {
                registeredBranchId:
                  branchId,
              }
            : {}),
        },

        orderBy: {
          registeredAt:
            "desc",
        },

        include: {
          registeredBranch: true,

          _count: {
            select: {
              visits: true,
              reports: true,
            },
          },
        },
      })

    return res.status(200).json({
      success: true,
      count:
        patients.length,
      patients,
    })
  } catch (error) {
    console.error(
      "Get all patients error:",
      error,
    )

    return res.status(500).json({
      success: false,
      message:
        "Failed to fetch patients",
    })
  }
}

/* =========================================================
   GET PATIENT BY NUMBER
   ========================================================= */

export const getPatientByNumber = async (
  req: Request,
  res: Response,
) => {
  try {
    const patientNumber =
      String(
        req.params.patientNumber,
      )

    /*
     * IMPORTANT:
     *
     * A patient can visit any branch.
     *
     * Therefore searching by permanent
     * Patient ID must NOT be restricted
     * by registeredBranchId.
     *
     * Example:
     *
     * SP1 registered at Simhachalam
     * can later be searched at:
     * - Simhachalam
     * - Prahaladapuram
     * - Kothapalem
     *
     * The ID remains SP1.
     */
    const patient =
      await prisma.patient.findUnique({
        where: {
          patientNumber,
        },

        include: {
          registeredBranch: true,

          visits: {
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
          },

          opRecords: {
            orderBy: {
              opDate: "desc",
            },

            include: {
              branch: true,
            },
          },

          reports: {
            orderBy: {
              createdAt:
                "desc",
            },
          },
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
     * No registration-branch restriction
     * here.
     *
     * Authentication is already required
     * by patient.routes.ts.
     *
     * Branch-specific permissions will be
     * enforced when branch-sensitive
     * operations such as creating visits
     * are performed.
     */

    return res.status(200).json({
      success: true,
      patient,
    })
  } catch (error) {
    console.error(
      "Get patient error:",
      error,
    )

    return res.status(500).json({
      success: false,
      message:
        "Failed to fetch patient",
    })
  }
}

/* =========================================================
   UPDATE PATIENT
   ========================================================= */

export const updatePatient = async (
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

    const {
      name,
      age,
      gender,
      phone,
      place,
      problem,
      doctorReferral,
    } = req.body

    const existingPatient =
      await prisma.patient.findUnique({
        where: {
          patientNumber,
        },
      })

    if (
      !existingPatient ||
      !existingPatient.isActive
    ) {
      return res.status(404).json({
        success: false,
        message:
          "Patient not found",
      })
    }

    /*
     * Updating the patient's permanent
     * registration profile is restricted
     * to the registration branch,
     * unless the user is Master Doctor.
     *
     * Cross-branch access for visits
     * does NOT change this rule.
     */
    if (
      !hasBranchAccess(
        authReq,
        existingPatient.registeredBranchId,
      )
    ) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have access to this patient's registration branch",
      })
    }

    const patient =
      await prisma.patient.update({
        where: {
          patientNumber,
        },

        data: {
          ...(name !==
            undefined && {
            name:
              name.trim(),
          }),

          ...(age !==
            undefined && {
            age:
              Number(age),
          }),

          ...(gender !==
            undefined && {
            gender:
              gender.trim(),
          }),

          ...(phone !==
            undefined && {
            phone:
              phone.trim(),
          }),

          ...(place !==
            undefined && {
            place:
              place?.trim() ||
              null,
          }),

          ...(problem !==
            undefined && {
            problem:
              problem?.trim() ||
              null,
          }),

          ...(doctorReferral !==
            undefined && {
            doctorReferral:
              doctorReferral?.trim() ||
              null,
          }),
        },

        include: {
          registeredBranch:
            true,
        },
      })

    return res.status(200).json({
      success: true,
      message:
        "Patient updated successfully",
      patient,
    })
  } catch (error) {
    console.error(
      "Update patient error:",
      error,
    )

    return res.status(500).json({
      success: false,
      message:
        "Failed to update patient",
    })
  }
}

/* =========================================================
   ARCHIVE PATIENT
   ========================================================= */

export const deletePatient = async (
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

    const existingPatient =
      await prisma.patient.findUnique({
        where: {
          patientNumber,
        },
      })

    if (
      !existingPatient ||
      !existingPatient.isActive
    ) {
      return res.status(404).json({
        success: false,
        message:
          "Patient not found",
      })
    }

    /*
     * Archiving a patient is restricted
     * to the registration branch,
     * unless the user is Master Doctor.
     */
    if (
      !hasBranchAccess(
        authReq,
        existingPatient.registeredBranchId,
      )
    ) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have access to this patient's registration branch",
      })
    }

    const patient =
      await prisma.patient.update({
        where: {
          patientNumber,
        },

        data: {
          isActive:
            false,
        },
      })

    return res.status(200).json({
      success: true,
      message:
        "Patient archived successfully",
      patient,
    })
  } catch (error) {
    console.error(
      "Delete patient error:",
      error,
    )

    return res.status(500).json({
      success: false,
      message:
        "Failed to archive patient",
    })
  }
}