import { Request, Response } from "express"
import prisma from "../lib/prisma"
import { AuthenticatedRequest } from "../middleware/auth.middleware"

/* =========================================================
   VALIDATION HELPERS
   ========================================================= */

export function isValidCalendarDate(dateString: string): boolean {
  if (typeof dateString !== "string") return false
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString.trim())
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12) return false
  if (day < 1 || day > 31) return false
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

function getDateRange(dateString: string) {
  const start = new Date(`${dateString}T00:00:00`)
  const end = new Date(`${dateString}T23:59:59.999`)
  return { start, end }
}

export function validatePhone(phone: unknown): string | null {
  if (typeof phone !== "string") return null
  const trimmed = phone.trim()
  if (!/^[+]?[\d\s\-()]{10,20}$/.test(trimmed)) {
    return null
  }
  const digits = trimmed.replace(/\D/g, "")
  if (digits.length < 10 || digits.length > 15) {
    return null
  }
  return trimmed
}

export function getTodayDateString(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/* =========================================================
   APPOINTMENT NUMBER GENERATOR
   Format: APT-<BRANCH_CODE>-YYYYMMDD-XXXX
   ========================================================= */

async function generateAppointmentNumber(
  tx: any,
  branchCode: string,
  targetDate: Date,
): Promise<string> {
  const code = branchCode.toUpperCase().trim()
  const year = targetDate.getFullYear()
  const month = String(targetDate.getMonth() + 1).padStart(2, "0")
  const day = String(targetDate.getDate()).padStart(2, "0")
  const dateStr = `${year}${month}${day}`
  const prefix = `APT-${code}-${dateStr}-`

  const latest = await tx.appointment.findFirst({
    where: {
      appointmentNumber: {
        startsWith: prefix,
      },
    },
    orderBy: {
      appointmentNumber: "desc",
    },
    select: { appointmentNumber: true },
  })

  let nextSeq = 1
  if (latest?.appointmentNumber) {
    const parts = latest.appointmentNumber.split("-")
    const lastPart = parts[parts.length - 1]
    const parsed = parseInt(lastPart, 10)
    if (!isNaN(parsed)) {
      nextSeq = parsed + 1
    }
  }

  const paddedSeq = String(nextSeq).padStart(4, "0")
  return `${prefix}${paddedSeq}`
}

/* =========================================================
   1. PUBLIC APPOINTMENT BOOKING
   POST /api/appointments/book
   ========================================================= */

export const bookAppointment = async (
  req: Request,
  res: Response,
) => {
  try {
    const {
      patientName,
      age,
      gender,
      phone,
      branchId,
      branch,
      preferredDate,
      preferredTime,
      doctorReferral,
      reason,
      problem,
    } = req.body

    // 1. Validate Patient Name (2-100 characters)
    const trimmedName = typeof patientName === "string" ? patientName.trim() : ""
    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Patient name must be between 2 and 100 characters",
      })
    }

    // 2. Validate Age (0-125)
    let parsedAge: number | null = null
    if (age !== undefined && age !== null && age !== "") {
      const numAge = Number(age)
      if (!Number.isInteger(numAge) || numAge < 0 || numAge > 125) {
        return res.status(400).json({
          success: false,
          message: "Age must be an integer between 0 and 125",
        })
      }
      parsedAge = numAge
    } else {
      return res.status(400).json({
        success: false,
        message: "Age is required",
      })
    }

    // 3. Validate Gender
    const trimmedGender = typeof gender === "string" ? gender.trim() : ""
    if (!trimmedGender || trimmedGender.length < 2 || trimmedGender.length > 30) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid gender option",
      })
    }

    // 4. Validate Phone Number (10-15 digits)
    const validatedPhone = validatePhone(phone)
    if (!validatedPhone) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid 10-15 digit phone number",
      })
    }

    // 5. Validate Branch Input Presence
    const branchQuery = typeof branchId === "string" && branchId.trim()
      ? branchId.trim()
      : typeof branch === "string" && branch.trim()
      ? branch.trim()
      : ""

    if (!branchQuery) {
      return res.status(400).json({
        success: false,
        message: "Clinic branch is required",
      })
    }

    // 6. Validate Preferred Date (YYYY-MM-DD, cannot be in past)
    if (typeof preferredDate !== "string" || !isValidCalendarDate(preferredDate)) {
      return res.status(400).json({
        success: false,
        message: "Valid preferred appointment date in YYYY-MM-DD format is required",
      })
    }

    const todayStr = getTodayDateString()
    if (preferredDate < todayStr) {
      return res.status(400).json({
        success: false,
        message: "Preferred appointment date cannot be in the past",
      })
    }

    // 7. Validate Preferred Time Slot
    const trimmedTime = typeof preferredTime === "string" ? preferredTime.trim() : ""
    if (!trimmedTime || trimmedTime.length < 2 || trimmedTime.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Preferred time slot is required (e.g. Morning, Afternoon, Evening)",
      })
    }

    // 8. Sanitize Optional Referral & Reason/Problem
    const rawReferral = typeof doctorReferral === "string" ? doctorReferral.trim() : null
    const sanitizedReferral = rawReferral && rawReferral.length > 0
      ? rawReferral.slice(0, 150)
      : null

    const rawReason = typeof reason === "string" && reason.trim()
      ? reason.trim()
      : typeof problem === "string" && problem.trim()
      ? problem.trim()
      : null
    const sanitizedReason = rawReason && rawReason.length > 0
      ? rawReason.slice(0, 500)
      : null

    // 9. Lookup and Verify Active Branch in Database
    const clinicBranch = await prisma.branch.findFirst({
      where: {
        OR: [
          { id: branchQuery },
          { branchCode: { equals: branchQuery, mode: "insensitive" } },
        ],
        isActive: true,
      },
    })

    if (!clinicBranch) {
      return res.status(400).json({
        success: false,
        message: "Selected clinic branch is invalid or currently inactive",
      })
    }

    const appointmentDateObj = new Date(`${preferredDate}T12:00:00`)

    // 9. Create Appointment Atomically
    let createdAppointment: any = null
    let attempts = 0
    const maxAttempts = 3

    while (attempts < maxAttempts) {
      attempts++
      try {
        createdAppointment = await prisma.$transaction(async (tx) => {
          let appointmentNumber = await generateAppointmentNumber(
            tx,
            clinicBranch.branchCode,
            new Date(),
          )

          if (attempts > 1) {
            const randomSuffix = Math.random().toString(36).substring(2, 5).toUpperCase()
            appointmentNumber = `${appointmentNumber}-${randomSuffix}`
          }

          return await tx.appointment.create({
            data: {
              appointmentNumber,
              patientName: trimmedName,
              age: parsedAge,
              gender: trimmedGender,
              phone: validatedPhone,
              branchId: clinicBranch.id,
              preferredDate: appointmentDateObj,
              preferredTime: trimmedTime,
              doctorReferral: sanitizedReferral,
              reason: sanitizedReason,
              status: "PENDING",
              staffNotes: null, // Public users cannot set staff notes
            },
          })
        })

        break
      } catch (err: any) {
        if (err?.code === "P2002" && attempts < maxAttempts) {
          // Unique constraint collision on appointmentNumber, retry
          continue
        }
        throw err
      }
    }

    if (!createdAppointment) {
      return res.status(500).json({
        success: false,
        message: "Failed to book appointment. Please try again.",
      })
    }

    return res.status(201).json({
      success: true,
      message: "Appointment request submitted successfully. Our clinic team will contact you to confirm.",
      appointment: {
        id: createdAppointment.id,
        appointmentNumber: createdAppointment.appointmentNumber,
        patientName: createdAppointment.patientName,
        preferredDate,
        preferredTime: createdAppointment.preferredTime,
        status: createdAppointment.status,
        branchName: clinicBranch.name,
        branchCode: clinicBranch.branchCode,
      },
    })
  } catch (error) {
    console.error("Book appointment error:", error)
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while booking the appointment",
    })
  }
}

/* =========================================================
   2. AUTHENTICATED APPOINTMENT LISTING
   GET /api/appointments
   ========================================================= */

export const getAppointments = async (
  req: Request,
  res: Response,
) => {
  try {
    const authReq = req as AuthenticatedRequest
    const user = authReq.user

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    const {
      branchId,
      status,
      date,
      from,
      to,
      search,
    } = req.query

    // Branch Scoping: Master Doctor can query any/all branches; Branch Doctor / Staff Leader are locked to their assigned branch
    let targetBranchId: string | undefined = undefined

    if (user.role === "MASTER_DOCTOR") {
      if (typeof branchId === "string" && branchId.trim() && branchId.trim() !== "ALL") {
        targetBranchId = branchId.trim()
      }
    } else {
      if (!user.branchId) {
        return res.status(403).json({
          success: false,
          message: "Your account is not assigned to a branch",
        })
      }

      if (
        typeof branchId === "string" &&
        branchId.trim() &&
        branchId.trim() !== "ALL" &&
        branchId.trim() !== user.branchId
      ) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to appointments for this branch",
        })
      }

      targetBranchId = user.branchId
    }

    const where: any = {}

    if (targetBranchId) {
      where.branchId = targetBranchId
    }

    // Status Filter (PENDING, CONFIRMED, RESCHEDULE, CANCELLED)
    if (typeof status === "string" && status.trim()) {
      let rawStatus = status.trim().toUpperCase()
      if (rawStatus === "RESCHEDULED") {
        rawStatus = "RESCHEDULE"
      }

      const validStatuses = ["PENDING", "CONFIRMED", "RESCHEDULE", "CANCELLED"]
      if (!validStatuses.includes(rawStatus)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status filter '${rawStatus}'. Permitted values: PENDING, CONFIRMED, RESCHEDULE, CANCELLED`,
        })
      }

      where.status = rawStatus
    }

    // Single Date Filter (preferredDate)
    if (typeof date === "string" && date.trim()) {
      const d = date.trim()
      if (!isValidCalendarDate(d)) {
        return res.status(400).json({
          success: false,
          message: "Valid date in YYYY-MM-DD format is required",
        })
      }
      const { start, end } = getDateRange(d)
      where.preferredDate = { gte: start, lte: end }
    } else if (from || to) {
      const fromStr = typeof from === "string" ? from.trim() : undefined
      const toStr = typeof to === "string" ? to.trim() : undefined

      if (fromStr && !isValidCalendarDate(fromStr)) {
        return res.status(400).json({
          success: false,
          message: "Valid 'from' date in YYYY-MM-DD format is required",
        })
      }
      if (toStr && !isValidCalendarDate(toStr)) {
        return res.status(400).json({
          success: false,
          message: "Valid 'to' date in YYYY-MM-DD format is required",
        })
      }
      if (fromStr && toStr && fromStr > toStr) {
        return res.status(400).json({
          success: false,
          message: "'from' date cannot be after 'to' date",
        })
      }

      where.preferredDate = {}
      if (fromStr) {
        where.preferredDate.gte = new Date(`${fromStr}T00:00:00`)
      }
      if (toStr) {
        where.preferredDate.lte = new Date(`${toStr}T23:59:59.999`)
      }
    }

    // Search Query (Patient Name, Phone, Appointment Number)
    if (typeof search === "string" && search.trim()) {
      const query = search.trim()
      where.OR = [
        { patientName: { contains: query, mode: "insensitive" } },
        { phone: { contains: query, mode: "insensitive" } },
        { appointmentNumber: { contains: query, mode: "insensitive" } },
      ]
    }

    const appointments = await prisma.appointment.findMany({
      where,
      orderBy: [
        { preferredDate: "asc" },
        { createdAt: "desc" },
      ],
      include: {
        branch: {
          select: {
            id: true,
            name: true,
            branchCode: true,
          },
        },
      },
    })

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    })
  } catch (error) {
    console.error("Get appointments error:", error)
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve appointments",
    })
  }
}

/* =========================================================
   3. AUTHENTICATED GET APPOINTMENT BY ID
   GET /api/appointments/:id
   ========================================================= */

export const getAppointmentById = async (
  req: Request,
  res: Response,
) => {
  try {
    const authReq = req as AuthenticatedRequest
    const user = authReq.user

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    const { id } = req.params
    if (!id || typeof id !== "string") {
      return res.status(400).json({
        success: false,
        message: "Appointment ID is required",
      })
    }

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        branch: {
          select: {
            id: true,
            name: true,
            branchCode: true,
          },
        },
      },
    })

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      })
    }

    // Branch Authorization: Master Doctor can view any; others only their assigned branch
    if (user.role !== "MASTER_DOCTOR") {
      if (!user.branchId || appointment.branchId !== user.branchId) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to appointments for this branch",
        })
      }
    }

    return res.status(200).json({
      success: true,
      appointment,
    })
  } catch (error) {
    console.error("Get appointment by ID error:", error)
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve appointment details",
    })
  }
}

/* =========================================================
   4. UPDATE APPOINTMENT STATUS
   PATCH /api/appointments/:id/status
   ========================================================= */

export const updateAppointmentStatus = async (
  req: Request,
  res: Response,
) => {
  try {
    const authReq = req as AuthenticatedRequest
    const user = authReq.user

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    const { id } = req.params
    if (!id || typeof id !== "string") {
      return res.status(400).json({
        success: false,
        message: "Appointment ID is required",
      })
    }

    const { status } = req.body
    if (!status || typeof status !== "string") {
      return res.status(400).json({
        success: false,
        message: "Status is required",
      })
    }

    let targetStatus = status.trim().toUpperCase()
    if (targetStatus === "RESCHEDULED") {
      targetStatus = "RESCHEDULE"
    }

    const validStatuses = ["PENDING", "CONFIRMED", "RESCHEDULE", "CANCELLED"]
    if (!validStatuses.includes(targetStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status '${targetStatus}'. Permitted values: PENDING, CONFIRMED, RESCHEDULE, CANCELLED`,
      })
    }

    // Check appointment existence
    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        branch: {
          select: {
            id: true,
            name: true,
            branchCode: true,
          },
        },
      },
    })

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      })
    }

    // Branch Authorization: Master Doctor or user assigned to same branch
    if (user.role !== "MASTER_DOCTOR") {
      if (!user.branchId || appointment.branchId !== user.branchId) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to update appointments for this branch",
        })
      }
    }

    // If status is identical, return early
    if (appointment.status === targetStatus) {
      return res.status(200).json({
        success: true,
        message: `Appointment status is already ${targetStatus}`,
        appointment,
      })
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: {
        status: targetStatus as any,
      },
      include: {
        branch: {
          select: {
            id: true,
            name: true,
            branchCode: true,
          },
        },
      },
    })

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to ${targetStatus}`,
      appointment: updated,
    })
  } catch (error) {
    console.error("Update appointment status error:", error)
    return res.status(500).json({
      success: false,
      message: "Failed to update appointment status",
    })
  }
}

/* =========================================================
   5. UPDATE APPOINTMENT STAFF NOTES
   PATCH /api/appointments/:id/notes
   ========================================================= */

export const updateAppointmentNotes = async (
  req: Request,
  res: Response,
) => {
  try {
    const authReq = req as AuthenticatedRequest
    const user = authReq.user

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      })
    }

    const { id } = req.params
    if (!id || typeof id !== "string") {
      return res.status(400).json({
        success: false,
        message: "Appointment ID is required",
      })
    }

    const { staffNotes } = req.body

    let sanitizedNotes: string | null = null
    if (staffNotes !== undefined && staffNotes !== null) {
      if (typeof staffNotes !== "string") {
        return res.status(400).json({
          success: false,
          message: "Staff notes must be a string",
        })
      }
      const trimmed = staffNotes.trim()
      if (trimmed.length > 1000) {
        return res.status(400).json({
          success: false,
          message: "Staff notes cannot exceed 1000 characters",
        })
      }
      sanitizedNotes = trimmed.length > 0 ? trimmed : null
    }

    // Check appointment existence
    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        branch: {
          select: {
            id: true,
            name: true,
            branchCode: true,
          },
        },
      },
    })

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      })
    }

    // Branch Authorization: Master Doctor or user assigned to same branch
    if (user.role !== "MASTER_DOCTOR") {
      if (!user.branchId || appointment.branchId !== user.branchId) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to update appointments for this branch",
        })
      }
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: {
        staffNotes: sanitizedNotes,
      },
      include: {
        branch: {
          select: {
            id: true,
            name: true,
            branchCode: true,
          },
        },
      },
    })

    return res.status(200).json({
      success: true,
      message: "Appointment notes updated successfully",
      appointment: updated,
    })
  } catch (error) {
    console.error("Update appointment notes error:", error)
    return res.status(500).json({
      success: false,
      message: "Failed to update appointment notes",
    })
  }
}
