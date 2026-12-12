import express from "express"
import cors from "cors"
import helmet from "helmet"

import prisma from "./lib/prisma"

import authRoutes from "./routes/auth.routes"
import patientRoutes from "./routes/patient.routes"
import treatmentRoutes from "./routes/treatment.routes"
import opRoutes from "./routes/op.routes"
import patientReportRoutes from "./routes/patientReport.routes"
import dashboardRoutes from "./routes/dashboard.routes"
import analyticsRoutes from "./routes/analytics.routes"
import branchRoutes from "./routes/branch.routes"
import appointmentRoutes from "./routes/appointment.routes"
import visitRoutes from "./routes/visit.routes"
import revenueRoutes from "./routes/revenue.routes"
import cmsRoutes from "./routes/cms.routes"
import { CMS_UPLOADS_DIR } from "./services/cms.service"

const app = express()

app.use(helmet())

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
      "http://localhost:5175",
      "http://127.0.0.1:5173",
      "http://127.0.0.1:5174",
      "http://127.0.0.1:5175",
    ],

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
  }),
)

// Allow up to ~4MB base64 image payloads exclusively on Master-Doctor CMS upload
app.use("/api/cms/upload", express.json({ limit: "7mb" }))

app.use(express.json())
app.use(
  express.urlencoded({
    extended: true,
  }),
)

// Serve only public CMS images under /uploads/cms (never patient diagnostic reports)
app.use(
  "/uploads/cms",
  (_req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin")
    next()
  },
  express.static(CMS_UPLOADS_DIR),
)

/* =========================================================
   ROUTES
   ========================================================= */

app.use(
  "/api/branches",
  branchRoutes,
)

app.use(
  "/api/auth",
  authRoutes,
)

app.use(
  "/api/patients",
  patientRoutes,
)

app.use(
  "/api/treatments",
  treatmentRoutes,
)

app.use(
  "/api/op",
  opRoutes,
)

app.use(
  "/api/patient-reports",
  patientReportRoutes,
)

app.use(
  "/api/dashboard",
  dashboardRoutes,
)

app.use(
  "/api/analytics",
  analyticsRoutes,
)

app.use(
  "/api/appointments",
  appointmentRoutes,
)

app.use(
  "/api/visits",
  visitRoutes,
)

app.use(
  "/api/revenue",
  revenueRoutes,
)

app.use(
  "/api/cms",
  cmsRoutes,
)

/* =========================================================
   HEALTH CHECK
   ========================================================= */

app.get(
  "/api/health",
  async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`

      res.json({
        success: true,
        message:
          "Saadhana Clinic API and database are connected",
        database: "connected",
      })
    } catch (error) {
      console.error(
        "Database connection error:",
        error,
      )

      res.status(500).json({
        success: false,
        message:
          "API is running but database connection failed",
      })
    }
  },
)

export default app