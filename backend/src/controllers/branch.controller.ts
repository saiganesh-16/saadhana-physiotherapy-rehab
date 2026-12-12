import { Request, Response } from "express"
import prisma from "../lib/prisma"
import { AuthenticatedRequest } from "../middleware/auth.middleware"

/* =========================================================
   GET ALL BRANCHES
   Public for login and booking.
   Returns active branches by default.
   Master Doctor may pass ?includeInactive=true to see all.
   ========================================================= */

export const getAllBranches = async (
  req: Request,
  res: Response,
) => {
  try {
    const { includeInactive } = req.query
    const user = (req as AuthenticatedRequest).user

    // Inactive branches can only be retrieved by Master Doctor
    const showInactive =
      includeInactive === "true" && user?.role === "MASTER_DOCTOR"

    const branches = await prisma.branch.findMany({
      where: showInactive ? undefined : { isActive: true },
      orderBy: {
        branchCode: "asc",
      },
      include: {
        _count: {
          select: {
            registeredPatients: true,
            visits: true,
            opRecords: true,
            doctors: true,
            staff: true,
          },
        },
      },
    })

    return res.status(200).json({
      success: true,
      count: branches.length,
      branches,
    })
  } catch (error) {
    console.error("Get branches error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to fetch branches",
    })
  }
}

/* =========================================================
   GET BRANCH BY ID
   Requires authentication.
   ========================================================= */

export const getBranchById = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const { id } = req.params

    if (!id || typeof id !== "string") {
      return res.status(400).json({
        success: false,
        message: "Branch ID is required",
      })
    }

    const branch = await prisma.branch.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            registeredPatients: true,
            visits: true,
            opRecords: true,
            doctors: true,
            staff: true,
          },
        },
      },
    })

    if (!branch) {
      return res.status(404).json({
        success: false,
        message: "Branch not found",
      })
    }

    // Branch Doctor / Staff Leader cannot inspect deactivated branches
    if (!branch.isActive && req.user?.role !== "MASTER_DOCTOR") {
      return res.status(404).json({
        success: false,
        message: "Branch not found",
      })
    }

    return res.status(200).json({
      success: true,
      branch,
    })
  } catch (error) {
    console.error("Get branch by ID error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to fetch branch details",
    })
  }
}

/* =========================================================
   CREATE BRANCH
   Master Doctor only.
   Validates uniqueness and initializes patient sequence.
   ========================================================= */

export const createBranch = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const {
      branchCode,
      name,
      address,
      phone,
      mapUrl,
      openingTime,
      closingTime,
      isActive,
    } = req.body

    if (!branchCode || typeof branchCode !== "string" || !branchCode.trim()) {
      return res.status(400).json({
        success: false,
        message: "Branch code is required",
      })
    }

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Branch name is required",
      })
    }

    const formattedCode = branchCode.trim().toUpperCase()
    const formattedName = name.trim()

    // Validate branchCode: 2-10 alphanumeric characters
    if (!/^[A-Z0-9]{2,10}$/.test(formattedCode)) {
      return res.status(400).json({
        success: false,
        message:
          "Branch code must be 2 to 10 alphanumeric characters (e.g. GJU, VIZ, SIM)",
      })
    }

    // Check branchCode uniqueness
    const existingCode = await prisma.branch.findUnique({
      where: { branchCode: formattedCode },
    })

    if (existingCode) {
      return res.status(409).json({
        success: false,
        message: `Branch code '${formattedCode}' is already in use`,
      })
    }

    // Check name uniqueness
    const existingName = await prisma.branch.findUnique({
      where: { name: formattedName },
    })

    if (existingName) {
      return res.status(409).json({
        success: false,
        message: `Branch name '${formattedName}' is already in use`,
      })
    }

    // Create branch and initialize sequence atomically
    const branch = await prisma.$transaction(async (tx) => {
      const newBranch = await tx.branch.create({
        data: {
          branchCode: formattedCode,
          name: formattedName,
          address: address?.trim() || null,
          phone: phone?.trim() || null,
          mapUrl: mapUrl?.trim() || null,
          openingTime: openingTime?.trim() || null,
          closingTime: closingTime?.trim() || null,
          isActive: typeof isActive === "boolean" ? isActive : true,
        },
      })

      await tx.branchPatientSequence.create({
        data: {
          branchId: newBranch.id,
          nextNumber: 1,
        },
      })

      return newBranch
    })

    return res.status(201).json({
      success: true,
      message: "Branch created successfully",
      branch,
    })
  } catch (error) {
    console.error("Create branch error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to create branch",
    })
  }
}

/* =========================================================
   UPDATE BRANCH
   Master Doctor only.
   Validates uniqueness on modified codes/names.
   ========================================================= */

export const updateBranch = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const { id } = req.params
    const {
      branchCode,
      name,
      address,
      phone,
      mapUrl,
      openingTime,
      closingTime,
    } = req.body

    if (!id || typeof id !== "string") {
      return res.status(400).json({
        success: false,
        message: "Branch ID is required",
      })
    }

    const existingBranch = await prisma.branch.findUnique({
      where: { id },
    })

    if (!existingBranch) {
      return res.status(404).json({
        success: false,
        message: "Branch not found",
      })
    }

    const dataToUpdate: any = {}

    if (name !== undefined) {
      if (!name || typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Branch name cannot be empty",
        })
      }

      const formattedName = name.trim()
      if (formattedName !== existingBranch.name) {
        const nameConflict = await prisma.branch.findUnique({
          where: { name: formattedName },
        })

        if (nameConflict && nameConflict.id !== id) {
          return res.status(409).json({
            success: false,
            message: `Branch name '${formattedName}' is already in use`,
          })
        }

        dataToUpdate.name = formattedName
      }
    }

    if (branchCode !== undefined) {
      if (!branchCode || typeof branchCode !== "string" || !branchCode.trim()) {
        return res.status(400).json({
          success: false,
          message: "Branch code cannot be empty",
        })
      }

      const formattedCode = branchCode.trim().toUpperCase()
      if (!/^[A-Z0-9]{2,10}$/.test(formattedCode)) {
        return res.status(400).json({
          success: false,
          message: "Branch code must be 2 to 10 alphanumeric characters",
        })
      }

      if (formattedCode !== existingBranch.branchCode) {
        const codeConflict = await prisma.branch.findUnique({
          where: { branchCode: formattedCode },
        })

        if (codeConflict && codeConflict.id !== id) {
          return res.status(409).json({
            success: false,
            message: `Branch code '${formattedCode}' is already in use`,
          })
        }

        dataToUpdate.branchCode = formattedCode
      }
    }

    if (address !== undefined) {
      dataToUpdate.address = address ? address.trim() : null
    }

    if (phone !== undefined) {
      dataToUpdate.phone = phone ? phone.trim() : null
    }

    if (mapUrl !== undefined) {
      dataToUpdate.mapUrl = mapUrl ? mapUrl.trim() : null
    }

    if (openingTime !== undefined) {
      dataToUpdate.openingTime = openingTime ? openingTime.trim() : null
    }

    if (closingTime !== undefined) {
      dataToUpdate.closingTime = closingTime ? closingTime.trim() : null
    }

    const updatedBranch = await prisma.branch.update({
      where: { id },
      data: dataToUpdate,
    })

    return res.status(200).json({
      success: true,
      message: "Branch updated successfully",
      branch: updatedBranch,
    })
  } catch (error) {
    console.error("Update branch error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to update branch",
    })
  }
}

/* =========================================================
   TOGGLE BRANCH STATUS (SOFT DEACTIVATION / ACTIVATION)
   Master Doctor only.
   Prevents hard deletion to protect relational history.
   ========================================================= */

export const toggleBranchStatus = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const { id } = req.params
    const { isActive } = req.body

    if (!id || typeof id !== "string") {
      return res.status(400).json({
        success: false,
        message: "Branch ID is required",
      })
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Field 'isActive' must be a boolean (true or false)",
      })
    }

    const existingBranch = await prisma.branch.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            registeredPatients: true,
            visits: true,
            opRecords: true,
          },
        },
      },
    })

    if (!existingBranch) {
      return res.status(404).json({
        success: false,
        message: "Branch not found",
      })
    }

    const updatedBranch = await prisma.branch.update({
      where: { id },
      data: { isActive },
    })

    return res.status(200).json({
      success: true,
      message: `Branch '${existingBranch.name}' has been ${
        isActive ? "activated" : "deactivated"
      } successfully`,
      branch: updatedBranch,
    })
  } catch (error) {
    console.error("Toggle branch status error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to update branch status",
    })
  }
}
