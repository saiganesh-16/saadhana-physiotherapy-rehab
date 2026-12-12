import { Router } from "express"
import { getGlobalVisits } from "../controllers/visit.controller"
import { requireAuth, requireRoles } from "../middleware/auth.middleware"

const router = Router()

// All routes require authentication
router.use(requireAuth)

// Gated to MASTER_DOCTOR, BRANCH_DOCTOR, STAFF_LEADER
router.get(
  "/",
  requireRoles("MASTER_DOCTOR", "BRANCH_DOCTOR", "STAFF_LEADER"),
  getGlobalVisits,
)

export default router
