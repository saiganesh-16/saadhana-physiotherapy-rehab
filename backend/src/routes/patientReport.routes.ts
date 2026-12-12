import { Router } from "express"

import {
  createPatientReport,
  deletePatientReport,
  getPatientReport,
  uploadPatientReport,
} from "../controllers/patientReport.controller"

import {
  requireAuth,
} from "../middleware/auth.middleware"

const router = Router()

/*
 * Patient diagnostic reports are confidential medical documents.
 * Authentication is enforced before Multer file processing or file streaming.
 */
router.use(requireAuth)

router.post(
  "/:patientNumber",
  uploadPatientReport.single("report"),
  createPatientReport,
)

router.get(
  "/file/:reportId",
  getPatientReport,
)

router.delete(
  "/:reportId",
  deletePatientReport,
)

export default router