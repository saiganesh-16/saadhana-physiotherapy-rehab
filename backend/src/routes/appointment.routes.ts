import { Router } from "express"
import {
  bookAppointment,
  getAppointments,
  getAppointmentById,
  updateAppointmentStatus,
  updateAppointmentNotes,
} from "../controllers/appointment.controller"
import { requireAuth, requireRoles } from "../middleware/auth.middleware"

const router = Router()

/* =========================================================
   PUBLIC APPOINTMENT ROUTES
   ========================================================= */

// 1. Public online appointment booking (no auth required)
router.post("/book", bookAppointment)

/* =========================================================
   AUTHENTICATED CLINIC APPOINTMENT ROUTES
   ========================================================= */

// Apply authentication to all administrative appointment routes
router.use(requireAuth)

// 2. Authenticated clinic appointment listing (supports branchId, status, date, from/to, search)
router.get(
  "/",
  requireRoles("MASTER_DOCTOR", "BRANCH_DOCTOR", "STAFF_LEADER"),
  getAppointments,
)

// 3. Authenticated single appointment details
router.get(
  "/:id",
  requireRoles("MASTER_DOCTOR", "BRANCH_DOCTOR", "STAFF_LEADER"),
  getAppointmentById,
)

// 4. Update appointment status (PENDING, CONFIRMED, RESCHEDULE, CANCELLED)
router.patch(
  "/:id/status",
  requireRoles("MASTER_DOCTOR", "BRANCH_DOCTOR", "STAFF_LEADER"),
  updateAppointmentStatus,
)

// 5. Update appointment staff notes
router.patch(
  "/:id/notes",
  requireRoles("MASTER_DOCTOR", "BRANCH_DOCTOR", "STAFF_LEADER"),
  updateAppointmentNotes,
)

export default router
