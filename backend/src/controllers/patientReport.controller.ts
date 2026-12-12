import { Request, Response } from "express"
import multer from "multer"
import path from "path"
import fs from "fs"
import crypto from "crypto"

import prisma from "../lib/prisma"
import { AuthenticatedRequest } from "../middleware/auth.middleware"

const uploadDirectory = path.join(
  process.cwd(),
  "uploads",
  "patient-reports",
)

fs.mkdirSync(uploadDirectory, {
  recursive: true,
})

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDirectory)
  },

  filename: (_req, file, callback) => {
    const extension =
      path.extname(file.originalname) || ".pdf"

    const uniqueName =
      `${crypto.randomUUID()}${extension}`

    callback(null, uniqueName)
  },
})

export const uploadPatientReport = multer({
  storage,

  limits: {
    fileSize: 10 * 1024 * 1024,
  },

  fileFilter: (_req, file, callback) => {
    const extension =
      path.extname(file.originalname).toLowerCase()

    if (
      file.mimetype !== "application/pdf" ||
      extension !== ".pdf"
    ) {
      callback(
        new Error("Only PDF files are allowed"),
      )

      return
    }

    callback(null, true)
  },
})

/**
 * Reusable branch authorization check:
 * - MASTER_DOCTOR: Authorized across all branches.
 * - BRANCH_DOCTOR & STAFF_LEADER: Authorized only for their assigned branch.
 * - Missing user context or missing branch ID: Fails closed (false).
 */
export const hasBranchAccess = (
  req: AuthenticatedRequest,
  branchId: string | null | undefined,
): boolean => {
  if (!req.user) {
    return false
  }

  if (req.user.role === "MASTER_DOCTOR") {
    return true
  }

  if (!branchId || !req.user.branchId) {
    return false
  }

  return req.user.branchId === branchId
}

/* =========================================================
   UPLOAD PDF
   ========================================================= */

export const createPatientReport = async (
  req: Request,
  res: Response,
) => {
  const authReq = req as AuthenticatedRequest
  try {
    const patientNumber = String(
      req.params.patientNumber,
    )

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a PDF file",
      })
    }

    const patient =
      await prisma.patient.findUnique({
        where: {
          patientNumber,
        },
        select: {
          id: true,
          patientNumber: true,
          registeredBranchId: true,
          isActive: true,
        },
      })

    if (!patient || !patient.isActive) {
      if (req.file?.path) {
        try {
          fs.unlinkSync(req.file.path)
        } catch {
          // Ignore cleanup errors
        }
      }

      return res.status(404).json({
        success: false,
        message: "Patient not found",
      })
    }

    // Verify user authorization for patient's registered branch
    if (!hasBranchAccess(authReq, patient.registeredBranchId)) {
      if (req.file?.path) {
        try {
          fs.unlinkSync(req.file.path)
        } catch {
          // Ignore cleanup errors
        }
      }

      return res.status(403).json({
        success: false,
        message:
          "You do not have permission to upload reports for patients of another branch",
      })
    }

    const report =
      await prisma.patientReport.create({
        data: {
          patientId: patient.id,

          originalName:
            req.file.originalname,

          storedName:
            req.file.filename,

          mimeType:
            req.file.mimetype,

          fileSize:
            req.file.size,

          filePath:
            req.file.path,
        },
      })

    return res.status(201).json({
      success: true,
      message:
        "Patient report uploaded successfully",
      report: {
        id: report.id,
        patientId: report.patientId,
        originalName: report.originalName,
        mimeType: report.mimeType,
        fileSize: report.fileSize,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
      },
    })
  } catch (error) {
    if (req.file?.path) {
      try {
        fs.unlinkSync(req.file.path)
      } catch {
        // Ignore cleanup errors
      }
    }

    console.error(
      "Create patient report error:",
      error,
    )

    return res.status(500).json({
      success: false,
      message:
        "Failed to upload patient report",
    })
  }
}

/* =========================================================
   GET REPORT
   ========================================================= */

export const getPatientReport = async (
  req: Request,
  res: Response,
) => {
  const authReq = req as AuthenticatedRequest
  try {
    const reportId = String(
      req.params.reportId,
    )

    const report =
      await prisma.patientReport.findUnique({
        where: {
          id: reportId,
        },
        include: {
          patient: {
            select: {
              id: true,
              patientNumber: true,
              registeredBranchId: true,
              isActive: true,
            },
          },
        },
      })

    if (!report || !report.patient || !report.patient.isActive) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      })
    }

    // Verify user authorization for patient's registered branch
    if (!hasBranchAccess(authReq, report.patient.registeredBranchId)) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have permission to access patient reports for this branch",
      })
    }

    if (!fs.existsSync(report.filePath)) {
      return res.status(404).json({
        success: false,
        message: "Report file is missing",
      })
    }

    res.setHeader(
      "Content-Type",
      report.mimeType,
    )

    res.setHeader(
      "Content-Disposition",
      `inline; filename="${encodeURIComponent(
        report.originalName,
      )}"`,
    )

    return res.sendFile(
      path.resolve(report.filePath),
    )
  } catch (error) {
    console.error(
      "Get patient report error:",
      error,
    )

    return res.status(500).json({
      success: false,
      message:
        "Failed to open patient report",
    })
  }
}

/* =========================================================
   DELETE REPORT
   ========================================================= */

export const deletePatientReport = async (
  req: Request,
  res: Response,
) => {
  const authReq = req as AuthenticatedRequest
  try {
    const reportId = String(
      req.params.reportId,
    )

    const report =
      await prisma.patientReport.findUnique({
        where: {
          id: reportId,
        },
        include: {
          patient: {
            select: {
              id: true,
              patientNumber: true,
              registeredBranchId: true,
              isActive: true,
            },
          },
        },
      })

    if (!report || !report.patient || !report.patient.isActive) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      })
    }

    // Verify user authorization for patient's registered branch
    if (!hasBranchAccess(authReq, report.patient.registeredBranchId)) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have permission to delete patient reports for this branch",
      })
    }

    // Safely delete physical file from storage before database record removal
    if (fs.existsSync(report.filePath)) {
      try {
        fs.unlinkSync(report.filePath)
      } catch (fsError: any) {
        // If file was already gone (ENOENT), log warning and proceed to clean up database record
        if (fsError && fsError.code === "ENOENT") {
          console.warn(
            `Report file was already missing on disk for report ${reportId}`,
          )
        } else {
          // If another filesystem error occurs (e.g. EPERM), preserve database record and return 500
          console.error(
            "Failed to delete physical report file from storage:",
            fsError,
          )

          return res.status(500).json({
            success: false,
            message:
              "Failed to remove physical report file from storage",
          })
        }
      }
    }

    await prisma.patientReport.delete({
      where: {
        id: reportId,
      },
    })

    return res.status(200).json({
      success: true,
      message:
        "Report deleted successfully",
    })
  } catch (error) {
    console.error(
      "Delete patient report error:",
      error,
    )

    return res.status(500).json({
      success: false,
      message:
        "Failed to delete report",
    })
  }
}
