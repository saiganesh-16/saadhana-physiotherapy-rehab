import { Request, Response } from "express"
import multer from "multer"
import path from "path"
import fs from "fs"
import crypto from "crypto"

import prisma from "../lib/prisma"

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

/* =========================================================
   UPLOAD PDF
   ========================================================= */

export const createPatientReport = async (
  req: Request,
  res: Response,
) => {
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
      })

    if (!patient || !patient.isActive) {
      try {
        fs.unlinkSync(req.file.path)
      } catch {
        // Ignore cleanup errors
      }

      return res.status(404).json({
        success: false,
        message: "Patient not found",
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
      report,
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
  try {
    const reportId = String(
      req.params.reportId,
    )

    const report =
      await prisma.patientReport.findUnique({
        where: {
          id: reportId,
        },
      })

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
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
  try {
    const reportId = String(
      req.params.reportId,
    )

    const report =
      await prisma.patientReport.findUnique({
        where: {
          id: reportId,
        },
      })

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      })
    }

    if (fs.existsSync(report.filePath)) {
      fs.unlinkSync(report.filePath)
    }

    await prisma.patientReport.delete({
      where: {
        id: reportId,
      },
    })

    return res.json({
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