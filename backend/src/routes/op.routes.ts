import { Router } from "express"

import {
  createOPRecord,
  getOPByDate,
} from "../controllers/op.controller"

import {
  requireAuth,
} from "../middleware/auth.middleware"

const router = Router()

/*
 * All OP records are private medical records.
 * Authentication is required for all OP operations.
 */
router.use(requireAuth)

router.post(
  "/",
  createOPRecord,
)

router.get(
  "/by-date",
  getOPByDate,
)

export default router