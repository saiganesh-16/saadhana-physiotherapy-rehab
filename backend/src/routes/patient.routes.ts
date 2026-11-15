import { Router } from "express"

import {
  createPatient,
  getAllPatients,
  getPatientByNumber,
  updatePatient,
  deletePatient,
} from "../controllers/patient.controller"

import {
  createPatientVisit,
  getPatientVisits,
  getDailyPatientsByDate,
} from "../controllers/patientVisit.controller"

import {
  requireAuth,
} from "../middleware/auth.middleware"

const router = Router()

/*
 * All patient information is private.
 * Every patient route requires authentication.
 */
router.use(requireAuth)

/* =========================================================
   PATIENTS
   ========================================================= */

router.post(
  "/",
  createPatient,
)

router.get(
  "/",
  getAllPatients,
)

/* =========================================================
   DAILY PATIENT VISITS
   ========================================================= */

router.get(
  "/daily/by-date",
  getDailyPatientsByDate,
)

/* =========================================================
   INDIVIDUAL PATIENT
   ========================================================= */

router.get(
  "/:patientNumber",
  getPatientByNumber,
)

router.put(
  "/:patientNumber",
  updatePatient,
)

router.delete(
  "/:patientNumber",
  deletePatient,
)

/* =========================================================
   PATIENT VISITS
   ========================================================= */

router.post(
  "/:patientNumber/visits",
  createPatientVisit,
)

router.get(
  "/:patientNumber/visits",
  getPatientVisits,
)

export default router