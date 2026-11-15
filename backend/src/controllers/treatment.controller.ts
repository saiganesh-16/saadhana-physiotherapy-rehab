import { Request, Response } from "express"
import prisma from "../lib/prisma"

// Get all active treatments
export const getTreatments = async (
  _req: Request,
  res: Response,
) => {
  try {
    const treatments = await prisma.treatment.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
    })

    return res.status(200).json({
      success: true,
      treatments,
    })
  } catch (error) {
    console.error("Get treatments error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve treatments",
    })
  }
}

// Add a new treatment
export const createTreatment = async (
  req: Request,
  res: Response,
) => {
  try {
    const { name, defaultPrice } = req.body

    if (!name || defaultPrice === undefined) {
      return res.status(400).json({
        success: false,
        message: "Treatment name and price are required",
      })
    }

    const treatment = await prisma.treatment.create({
      data: {
        name: name.trim(),
        defaultPrice: Number(defaultPrice),
      },
    })

    return res.status(201).json({
      success: true,
      message: "Treatment created successfully",
      treatment,
    })
  } catch (error) {
    console.error("Create treatment error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to create treatment",
    })
  }
}

// Update treatment price/details
export const updateTreatment = async (
  req: Request<{ id: string }>,
  res: Response,
) => {
  try {
    const { id } = req.params
    const { name, defaultPrice, isActive } = req.body

    const existingTreatment = await prisma.treatment.findUnique({
      where: {
        id,
      },
    })

    if (!existingTreatment) {
      return res.status(404).json({
        success: false,
        message: "Treatment not found",
      })
    }

    const treatment = await prisma.treatment.update({
      where: {
        id,
      },
      data: {
        name: name !== undefined ? name.trim() : undefined,
        defaultPrice:
          defaultPrice !== undefined
            ? Number(defaultPrice)
            : undefined,
        isActive:
          isActive !== undefined
            ? Boolean(isActive)
            : undefined,
      },
    })

    return res.status(200).json({
      success: true,
      message: "Treatment updated successfully",
      treatment,
    })
  } catch (error) {
    console.error("Update treatment error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to update treatment",
    })
  }
}