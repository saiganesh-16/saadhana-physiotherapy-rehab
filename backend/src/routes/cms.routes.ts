import { Router } from "express"
import {
  getAdminCms,
  getPublicCms,
  postCmsUploadImage,
  putCmsContent,
} from "../controllers/cms.controller"
import { requireAuth, requireRoles } from "../middleware/auth.middleware"

const router = Router()

// Public website content (no auth required)
router.get("/public", getPublicCms)

// Admin CMS view (Master Doctor only)
router.get(
  "/admin",
  requireAuth,
  requireRoles("MASTER_DOCTOR"),
  getAdminCms,
)

// Upload CMS image (Master Doctor only)
router.post(
  "/upload",
  requireAuth,
  requireRoles("MASTER_DOCTOR"),
  postCmsUploadImage,
)

// Update CMS content (Master Doctor only)
router.put(
  "/",
  requireAuth,
  requireRoles("MASTER_DOCTOR"),
  putCmsContent,
)

export default router
