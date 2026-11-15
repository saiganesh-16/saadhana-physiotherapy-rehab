import { Request, Response } from "express"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import prisma from "../lib/prisma"

export const login = async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Username and password are required",
      })
    }

    const user = await prisma.user.findUnique({
      where: {
        username: username.trim().toLowerCase(),
      },
      include: {
        branch: true,
        doctor: true,
        staff: true,
      },
    })

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password",
      })
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.passwordHash,
    )

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password",
      })
    }

    const secret = process.env.JWT_SECRET

    if (!secret) {
      return res.status(500).json({
        success: false,
        message: "JWT secret is not configured",
      })
    }

    const token = jwt.sign(
      {
        userId: user.id,
        role: user.role,
        branchId: user.branchId,
      },
      secret,
      {
        expiresIn: "1d",
      },
    )

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        branchId: user.branchId,
        branch: user.branch,
        doctor: user.doctor,
        staff: user.staff,
      },
    })
  } catch (error) {
    console.error("Login error:", error)

    return res.status(500).json({
      success: false,
      message: "Login failed",
    })
  }
}