import { Router } from "express"

import {
  createPatientReport,
  deletePatientReport,
  getPatientReport,
  uploadPatientReport,
} from "../controllers/patientReport.controller"

const router = Router()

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