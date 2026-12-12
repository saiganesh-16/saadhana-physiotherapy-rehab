import { Request, Response } from "express"

import prisma from "../lib/prisma"

import {
  AuthenticatedRequest,
} from "../middleware/auth.middleware"

/* =========================================================
   DYNAMIC PATIENT PREFIX & NUMBER GENERATOR
   - Preserves exact legacy formats:
     SIM -> SP1, SP2...
     PRA -> PP1, PP2...
     KOT -> KP1, KP2...
   - Dynamically resolves unique prefixes for newly added branches:
     1. Candidate: ${branchCode[0]}P (e.g. GJU -> GP)
     2. Candidate: ${branchCode.slice(0, 2)} (e.g. SRI -> SR)
     3. Candidate: ${branchCode}P (e.g. SRI -> SRIP)
     4. Candidate: ${branchCode}
   - Atomically updates BranchPatientSequence and ensures no duplicates.
   ========================================================= */

const getBranchPatientPrefix = async (
  tx: any,
  branch: { id: string; branchCode: string },
): Promise<string> => {
  const LEGACY_PREFIXES: Record<string, string> = {
    SIM: "SP",
    PRA: "PP",
    KOT: "KP",
  }

  const code = branch.branchCode.toUpperCase().trim()

  // Always use legacy prefix if defined for backwards compatibility
  if (LEGACY_PREFIXES[code]) {
    return LEGACY_PREFIXES[code]
  }

  // Fetch all other branches to guarantee cross-branch prefix uniqueness
  const otherBranches = await tx.branch.findMany({
    where: { id: { not: branch.id } },
    select: { branchCode: true },
  })

  const reservedPrefixes = new Set<string>(["SP", "PP", "KP"])

  for (const b of otherBranches) {
    const bCode = b.branchCode.toUpperCase().trim()
    if (LEGACY_PREFIXES[bCode]) {
      reservedPrefixes.add(LEGACY_PREFIXES[bCode])
    } else {
      reservedPrefixes.add(`${bCode[0]}P`)
      if (bCode.length >= 2) reservedPrefixes.add(bCode.slice(0, 2))
      reservedPrefixes.add(bCode)
    }
  }

  // Candidate 1: First letter + 'P' (e.g. GJU -> GP)
  const candidate1 = `${code[0]}P`
  if (!reservedPrefixes.has(candidate1)) {
    return candidate1
  }

  // Candidate 2: First two letters of branch code (e.g. VIZ -> VI)
  if (code.length >= 2) {
    const candidate2 = code.slice(0, 2)
    if (!reservedPrefixes.has(candidate2)) {
      return candidate2
    }
  }

  // Candidate 3: Branch code + 'P' (e.g. SRI -> SRIP)
  const candidate3 = `${code}P`
  if (!reservedPrefixes.has(candidate3)) {
    return candidate3
  }

  // Fallback: Full branch code
  return code
}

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

  const prefix = await getBranchPatientPrefix(tx, branch)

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

  let nextNumber = sequence.nextNumber
  let patientNumber = `${prefix}${nextNumber}`

  // Guard against any existing collisions in the patient table
  let existing = await tx.patient.findUnique({
    where: {
      patientNumber,
    },
  })

  while (existing) {
    nextNumber += 1
    patientNumber = `${prefix}${nextNumber}`
    existing = await tx.patient.findUnique({
      where: {
        patientNumber,
      },
    })
  }

  await tx.branchPatientSequence.update({
    where: {
      branchId,
    },

    data: {
      nextNumber: nextNumber + 1,
    },
  })

  return patientNumber
}

/* =========================================================
   INPUT VALIDATION & NORMALIZATION HELPERS
   ========================================================= */

const normalizePatientNumber = (input: any): string => {
  if (!input || typeof input !== "string") {
    return ""
  }
  return input.trim().toUpperCase()
}

/**
 * Validates age as an integer between 0 and 125.
 */
const isValidAge = (age: any): boolean => {
  if (age === undefined || age === null || age === "") return false
  const num = Number(age)
  return Number.isInteger(num) && num >= 0 && num <= 125
}

/**
 * Validates phone numbers carefully:
 * - Allows common formats: standard 10-digit mobile, numbers with country codes (+91, 91),
 *   landlines with STD code (0891...), and optional formatting spaces/dashes.
 * - Requires between 10 and 15 actual digits (E.164 standard).
 * - Disallows invalid characters (letters, random symbols).
 * - Does not alter the stored phone format.
 */
const isValidPhone = (phone: any): boolean => {
  if (!phone || typeof phone !== "string") return false
  const trimmed = phone.trim()
  if (!/^[+]?[\d\s\-()]{10,20}$/.test(trimmed)) {
    return false
  }
  const cleanDigits = trimmed.replace(/\D/g, "")
  return cleanDigits.length >= 10 && cleanDigits.length <= 15
}

/**
 * Validates name length and non-empty content.
 */
const isValidName = (name: any): boolean => {
  return (
    typeof name === "string" &&
    name.trim().length >= 2 &&
    name.trim().length <= 100
  )
}

/**
 * Validates gender.
 */
const isValidGender = (gender: any): boolean => {
  if (!gender || typeof gender !== "string") return false
  const g = gender.trim().toLowerCase()
  return g === "male" || g === "female" || g === "other"
}

const normalizeGender = (gender: string): string => {
  const g = gender.trim().toLowerCase()
  if (g === "male") return "Male"
  if (g === "female") return "Female"
  return "Other"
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
      age === null ||
      age === "" ||
      !gender ||
      !phone
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Branch, name, age, gender and phone are required",
      })
    }

    if (!isValidName(name)) {
      return res.status(400).json({
        success: false,
        message:
          "Patient name must be between 2 and 100 characters",
      })
    }

    if (!isValidAge(age)) {
      return res.status(400).json({
        success: false,
        message:
          "Age must be an integer between 0 and 125",
      })
    }

    if (!isValidGender(gender)) {
      return res.status(400).json({
        success: false,
        message:
          "Gender must be Male, Female, or Other",
      })
    }

    if (!isValidPhone(phone)) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide a valid 10-15 digit phone number",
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
                normalizeGender(gender),

              phone:
                phone.trim(),

              place:
                place && typeof place === "string"
                  ? place.trim() || null
                  : null,

              problem:
                problem && typeof problem === "string"
                  ? problem.trim() || null
                  : null,

              doctorReferral:
                doctorReferral && typeof doctorReferral === "string"
                  ? doctorReferral.trim() || null
                  : null,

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

    if (
      error instanceof Error &&
      (error.message.includes("Invalid or inactive branch") ||
        error.message.includes("Branch not found"))
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      })
    }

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

    const rawSearch =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : ""

    const searchFilter = rawSearch
      ? {
          OR: [
            {
              patientNumber: {
                contains: rawSearch,
                mode: "insensitive" as const,
              },
            },
            {
              name: {
                contains: rawSearch,
                mode: "insensitive" as const,
              },
            },
            {
              phone: {
                contains: rawSearch,
              },
            },
            {
              place: {
                contains: rawSearch,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}

    const whereClause = {
      isActive: true,
      ...(branchId
        ? {
            registeredBranchId: branchId,
          }
        : {}),
      ...searchFilter,
    }

    const pageParam = req.query.page
    const limitParam = req.query.limit

    const isPaginated =
      pageParam !== undefined &&
      limitParam !== undefined &&
      pageParam !== "" &&
      limitParam !== ""

    if (isPaginated) {
      const page = Math.max(1, parseInt(String(pageParam), 10) || 1)
      const limit = Math.max(
        1,
        Math.min(100, parseInt(String(limitParam), 10) || 20),
      )
      const skip = (page - 1) * limit

      const [total, patients] = await Promise.all([
        prisma.patient.count({
          where: whereClause,
        }),
        prisma.patient.findMany({
          where: whereClause,
          skip,
          take: limit,
          orderBy: {
            registeredAt: "desc",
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
        }),
      ])

      const totalPages = Math.ceil(total / limit)

      return res.status(200).json({
        success: true,
        count: patients.length,
        total,
        page,
        limit,
        totalPages,
        patients,
      })
    }

    const patients =
      await prisma.patient.findMany({
        where: whereClause,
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
      normalizePatientNumber(
        req.params.patientNumber,
      )

    if (!patientNumber) {
      return res.status(400).json({
        success: false,
        message:
          "Valid patient number is required",
      })
    }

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
      normalizePatientNumber(
        req.params.patientNumber,
      )

    if (!patientNumber) {
      return res.status(400).json({
        success: false,
        message:
          "Valid patient number is required",
      })
    }

    const {
      name,
      age,
      gender,
      phone,
      place,
      problem,
      doctorReferral,
    } = req.body

    if (name !== undefined && !isValidName(name)) {
      return res.status(400).json({
        success: false,
        message:
          "Patient name must be between 2 and 100 characters",
      })
    }

    if (age !== undefined && !isValidAge(age)) {
      return res.status(400).json({
        success: false,
        message:
          "Age must be an integer between 0 and 125",
      })
    }

    if (gender !== undefined && !isValidGender(gender)) {
      return res.status(400).json({
        success: false,
        message:
          "Gender must be Male, Female, or Other",
      })
    }

    if (phone !== undefined && !isValidPhone(phone)) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide a valid 10-15 digit phone number",
      })
    }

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
              normalizeGender(gender),
          }),

          ...(phone !==
            undefined && {
            phone:
              phone.trim(),
          }),

          ...(place !==
            undefined && {
            place:
              place && typeof place === "string"
                ? place.trim() || null
                : null,
          }),

          ...(problem !==
            undefined && {
            problem:
              problem && typeof problem === "string"
                ? problem.trim() || null
                : null,
          }),

          ...(doctorReferral !==
            undefined && {
            doctorReferral:
              doctorReferral && typeof doctorReferral === "string"
                ? doctorReferral.trim() || null
                : null,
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
      normalizePatientNumber(
        req.params.patientNumber,
      )

    if (!patientNumber) {
      return res.status(400).json({
        success: false,
        message:
          "Valid patient number is required",
      })
    }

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