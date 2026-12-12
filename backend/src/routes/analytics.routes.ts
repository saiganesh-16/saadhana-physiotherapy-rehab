import { Router } from "express"

import {
  getAnalytics,
} from "../controllers/analytics.controller"

import {
  requireAuth,
} from "../middleware/auth.middleware"

const router = Router()

/*
 * Clinic analytics, financial data, and visit metrics require authentication.
 */
router.use(requireAuth)

router.get(
  "/",
  getAnalytics,
)

export default router