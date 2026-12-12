import { Router } from "express"
import { getRevenueLedger } from "../controllers/revenue.controller"
import { requireAuth, requireRoles } from "../middleware/auth.middleware"

const router = Router()

// All routes require authentication
router.use(requireAuth)

// Gated to MASTER_DOCTOR, BRANCH_DOCTOR, STAFF_LEADER
router.get(
  "/ledger",
  requireRoles("MASTER_DOCTOR", "BRANCH_DOCTOR", "STAFF_LEADER"),
  getRevenueLedger,
)

export default router
