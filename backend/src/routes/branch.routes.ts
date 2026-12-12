import { NextFunction, Response, Router } from "express"
import jwt from "jsonwebtoken"

import {
  getAllBranches,
  getBranchById,
  createBranch,
  updateBranch,
  toggleBranchStatus,
} from "../controllers/branch.controller"

import {
  AuthenticatedRequest,
  UserRole,
  requireAuth,
  requireRoles,
} from "../middleware/auth.middleware"

/* =========================================================
   OPTIONAL AUTH MIDDLEWARE
   Allows public requests to succeed without a token while
   populating req.user if a valid token is provided.
   Used by GET / to let Master Doctor query ?includeInactive=true.
   ========================================================= */

const optionalAuth = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization

    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1]
      const secret = process.env.JWT_SECRET

      if (secret && token) {
        const payload = jwt.verify(token, secret) as any

        if (payload?.userId && payload?.role) {
          req.user = {
            userId: payload.userId,
            role: payload.role as UserRole,
            branchId:
              typeof payload.branchId === "string"
                ? payload.branchId
                : null,
          }
        }
      }
    }
  } catch {
    // Silently proceed for unauthenticated/expired public requests
  }

  next()
}

const router = Router()

/* =========================================================
   BRANCH ROUTES
   ========================================================= */

// 1. Public branch list (returns only active branches by default)
router.get("/", optionalAuth, getAllBranches)

// 2. Authenticated branch details
router.get("/:id", requireAuth, getBranchById)

// 3. Create branch (Master Doctor only)
router.post(
  "/",
  requireAuth,
  requireRoles("MASTER_DOCTOR"),
  createBranch,
)

// 4. Update branch details (Master Doctor only)
router.put(
  "/:id",
  requireAuth,
  requireRoles("MASTER_DOCTOR"),
  updateBranch,
)

// 5. Toggle branch status (soft deactivation/activation - Master Doctor only)
router.patch(
  "/:id/status",
  requireAuth,
  requireRoles("MASTER_DOCTOR"),
  toggleBranchStatus,
)

export default router
