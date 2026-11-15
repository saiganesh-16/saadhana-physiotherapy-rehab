import {
  NextFunction,
  Request,
  Response,
} from "express"
import jwt from "jsonwebtoken"

export type UserRole =
  | "MASTER_DOCTOR"
  | "BRANCH_DOCTOR"
  | "STAFF_LEADER"

export interface AuthenticatedUser {
  userId: string
  role: UserRole
  branchId: string | null
}

export interface AuthenticatedRequest
  extends Request {
  user?: AuthenticatedUser
}

/* =========================================================
   AUTHENTICATION
   ========================================================= */

export const requireAuth = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authorization =
      req.headers.authorization

    if (!authorization) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    const [scheme, token] =
      authorization.split(" ")

    if (
      scheme !== "Bearer" ||
      !token
    ) {
      return res.status(401).json({
        success: false,
        message:
          "Invalid authorization format",
      })
    }

    const secret =
      process.env.JWT_SECRET

    if (!secret) {
      return res.status(500).json({
        success: false,
        message:
          "JWT secret is not configured",
      })
    }

    const decoded =
      jwt.verify(token, secret)

    if (
      typeof decoded === "string" ||
      !decoded
    ) {
      return res.status(401).json({
        success: false,
        message:
          "Invalid authentication token",
      })
    }

    const payload =
      decoded as jwt.JwtPayload

    if (
      typeof payload.userId !== "string" ||
      typeof payload.role !== "string"
    ) {
      return res.status(401).json({
        success: false,
        message:
          "Invalid authentication token payload",
      })
    }

    const validRoles: UserRole[] = [
      "MASTER_DOCTOR",
      "BRANCH_DOCTOR",
      "STAFF_LEADER",
    ]

    if (
      !validRoles.includes(
        payload.role as UserRole,
      )
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid user role",
      })
    }

    req.user = {
      userId: payload.userId,
      role: payload.role as UserRole,
      branchId:
        typeof payload.branchId === "string"
          ? payload.branchId
          : null,
    }

    next()
  } catch (error) {
    console.error(
      "Authentication error:",
      error,
    )

    return res.status(401).json({
      success: false,
      message:
        "Invalid or expired authentication token",
    })
  }
}

/* =========================================================
   ROLE AUTHORIZATION
   ========================================================= */

export const requireRoles = (
  ...allowedRoles: UserRole[]
) => {
  return (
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

    if (
      !allowedRoles.includes(
        req.user.role,
      )
    ) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have permission to access this resource",
      })
    }

    next()
  }
}