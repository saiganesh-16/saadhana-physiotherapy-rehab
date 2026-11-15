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

const app = express()

app.use(helmet())
app.use("/api/branches", branchRoutes)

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
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
  }),
)

app.use(express.json())
app.use(
  express.urlencoded({
    extended: true,
  }),
)

/* =========================================================
   ROUTES
   ========================================================= */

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