import { Request, Response } from "express"
import { ZodError } from "zod"
import { AuthenticatedRequest } from "../middleware/auth.middleware"
import {
  getAdminCmsData,
  getPublicCmsData,
  saveCmsUploadedImage,
  updateCmsData,
} from "../services/cms.service"

export const getPublicCms = async (_req: Request, res: Response) => {
  try {
    const result = await getPublicCmsData()
    return res.status(200).json({
      success: true,
      clinicDate: result.clinicDate,
      cms: result.cms,
    })
  } catch (error) {
    console.error("Get public CMS error:", error)
    return res.status(500).json({
      success: false,
      message: "Failed to load public website content",
    })
  }
}

export const getAdminCms = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    const result = await getAdminCmsData()
    return res.status(200).json({
      success: true,
      clinicDate: result.clinicDate,
      cms: result.cms,
      auditLogs: result.auditLogs,
    })
  } catch (error) {
    console.error("Get admin CMS error:", error)
    return res.status(500).json({
      success: false,
      message: "Failed to load CMS administration content",
    })
  }
}

export const putCmsContent = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    const { cms, auditEntry } = await updateCmsData(req.body, {
      userId: req.user.userId,
      role: req.user.role,
    })

    return res.status(200).json({
      success: true,
      message: "Public website CMS content updated successfully",
      cms,
      auditEntry,
    })
  } catch (error) {
    if (error instanceof ZodError) {
      const firstIssue = error.issues[0]
      const issuePath = firstIssue?.path?.join(".") || "payload"
      return res.status(400).json({
        success: false,
        message: `Invalid CMS content (${issuePath}): ${firstIssue?.message || "validation failed"}`,
        issues: error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      })
    }

    console.error("Update CMS error:", error)
    return res.status(500).json({
      success: false,
      message: "Failed to update public website CMS content",
    })
  }
}

export const postCmsUploadImage = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    const uploaded = await saveCmsUploadedImage(req.body)
    return res.status(201).json({
      success: true,
      url: uploaded.url,
      filename: uploaded.filename,
      sizeBytes: uploaded.sizeBytes,
      mimeType: uploaded.mimeType,
    })
  } catch (error: any) {
    if (error instanceof ZodError) {
      const firstIssue = error.issues[0]
      return res.status(400).json({
        success: false,
        message: firstIssue?.message || "Invalid image upload payload",
      })
    }

    const msg = typeof error?.message === "string" ? error.message : ""
    if (
      msg.startsWith("INVALID_IMAGE_") ||
      msg.startsWith("IMAGE_TOO_LARGE")
    ) {
      return res.status(400).json({
        success: false,
        message: msg.replace(/^[A-Z_]+:\s*/, ""),
      })
    }

    console.error("Upload CMS image error:", error)
    return res.status(500).json({
      success: false,
      message: "Failed to upload CMS image",
    })
  }
}
