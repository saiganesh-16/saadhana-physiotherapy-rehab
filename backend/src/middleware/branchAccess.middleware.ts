import {
  NextFunction,
  Response,
} from "express"

import {
  AuthenticatedRequest,
  UserRole,
} from "./auth.middleware"

/* =========================================================
   REQUIRE BRANCH ACCESS
   ========================================================= */

export const requireBranchAccess = (
  branchId: string | undefined,
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    })
  }

  /*
   * Master Doctor can access every branch.
   */
  if (
    req.user.role ===
    "MASTER_DOCTOR"
  ) {
    return next()
  }

  /*
   * Branch Doctor and Staff Leader
   * must have a branch assigned.
   */
  const branchRoles: UserRole[] = [
    "BRANCH_DOCTOR",
    "STAFF_LEADER",
  ]

  if (
    branchRoles.includes(
      req.user.role,
    ) &&
    !req.user.branchId
  ) {
    return res.status(403).json({
      success: false,
      message:
        "Your account is not assigned to a branch",
    })
  }

  /*
   * A branch-specific user can only
   * access their own branch.
   */
  if (
    req.user.branchId !==
    branchId
  ) {
    return res.status(403).json({
      success: false,
      message:
        "You do not have access to this branch",
    })
  }

  next()
}