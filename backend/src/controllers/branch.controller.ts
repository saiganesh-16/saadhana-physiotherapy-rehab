import { Request, Response } from "express"
import prisma from "../lib/prisma"

export const getAllBranches = async (
  _req: Request,
  res: Response,
) => {
  try {
    const branches =
      await prisma.branch.findMany({
        where: {
          isActive: true,
        },

        orderBy: {
          branchCode: "asc",
        },
      })

    return res.status(200).json({
      success: true,
      count: branches.length,
      branches,
    })
  } catch (error) {
    console.error(
      "Get branches error:",
      error,
    )

    return res.status(500).json({
      success: false,
      message:
        "Failed to fetch branches",
    })
  }
}