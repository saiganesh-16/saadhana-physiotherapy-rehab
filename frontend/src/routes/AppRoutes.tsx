import { Suspense, lazy } from "react"
import {
  Routes,
  Route,
  Link,
  Navigate,
} from "react-router-dom"

import {
  Activity,
  BarChart3,
  Clock3,
  Construction,
  LayoutDashboard,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react"

import PublicWebsite from "../PublicWebsite"
import ProtectedRoute from "./ProtectedRoute"

// Lazy-load internal clinic portal & auth bundles so public visitors never download dashboard/Recharts chunks
const Login = lazy(() => import("../pages/auth/Login"))
const ClinicLayout = lazy(() => import("../layouts/ClinicLayout"))
const Dashboard = lazy(() => import("../pages/dashboard/Dashboard"))
const Patients = lazy(() => import("../pages/clinic/Patients"))
const DailyOP = lazy(() => import("../pages/clinic/DailyOP"))
const OP = lazy(() => import("../pages/clinic/OP"))
const Analytics = lazy(() => import("../pages/clinic/Analytics"))
const Appointments = lazy(() => import("../pages/clinic/Appointments"))
const Treatments = lazy(() => import("../pages/clinic/Treatments"))
const Reports = lazy(() => import("../pages/clinic/Reports"))
const Branches = lazy(() => import("../pages/clinic/Branches"))
const Visits = lazy(() => import("../pages/clinic/Visits"))
const Revenue = lazy(() => import("../pages/clinic/Revenue"))

function PortalLoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent dark:border-sky-400" />
        <span>Loading clinic portal...</span>
      </div>
    </div>
  )
}

function ModulePlaceholder({
  title,
  description,
  icon: Icon,
}: {
  title: string
  description?: string
  icon: LucideIcon
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          Module Overview
        </p>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {title}
        </h1>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
          <Icon size={32} />
        </div>

        <div className="mx-auto mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
          <Construction size={14} />
          <span>Scheduled for Next Phase Release</span>
        </div>

        <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
          {title} Module Under Development
        </h2>

        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {description ||
            `The ${title} module is currently being finalized. Core clinical workflows for Patient Management, OP Registration, Daily Treatment Tracking, and Analytics are fully operational.`}
        </p>

        <div className="mt-8 border-t border-slate-100 pt-8 dark:border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Quick Navigation to Active Modules
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"
            >
              <LayoutDashboard size={15} />
              Dashboard
            </Link>

            <Link
              to="/clinic/patients"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Users size={15} />
              Patients
            </Link>

            <Link
              to="/clinic/daily-op"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Activity size={15} />
              Daily Patients
            </Link>

            <Link
              to="/clinic/analytics"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <BarChart3 size={15} />
              Analytics
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

function AppRoutes() {
  return (
    <Suspense fallback={<PortalLoadingFallback />}>
      <Routes>

        {/* =========================================
            PUBLIC WEBSITE
            ========================================= */}

        <Route
          path="/"
          element={<PublicWebsite />}
        />

        {/* =========================================
            LOGIN
            ========================================= */}

        <Route
          path="/login"
          element={<Login />}
        />

        {/* =========================================
            DASHBOARD
            ========================================= */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute
              allowedRoles={[
                "MASTER_DOCTOR",
                "BRANCH_DOCTOR",
                "STAFF_LEADER",
              ]}
            >
              <ClinicLayout>
                <Dashboard />
              </ClinicLayout>
            </ProtectedRoute>
          }
        />

        {/* =========================================
            PATIENTS
            ========================================= */}

        <Route
          path="/clinic/patients"
          element={
            <ProtectedRoute
              allowedRoles={[
                "MASTER_DOCTOR",
                "BRANCH_DOCTOR",
                "STAFF_LEADER",
              ]}
            >
              <ClinicLayout>
                <Patients />
              </ClinicLayout>
            </ProtectedRoute>
          }
        />

        {/* =========================================
            NEW OP PATIENTS
            ========================================= */}

        <Route
          path="/clinic/op"
          element={
            <ProtectedRoute
              allowedRoles={[
                "MASTER_DOCTOR",
                "BRANCH_DOCTOR",
                "STAFF_LEADER",
              ]}
            >
              <ClinicLayout>
                <OP />
              </ClinicLayout>
            </ProtectedRoute>
          }
        />

        {/* =========================================
            DAILY PATIENTS
            ========================================= */}

        <Route
          path="/clinic/daily-op"
          element={
            <ProtectedRoute
              allowedRoles={[
                "MASTER_DOCTOR",
                "BRANCH_DOCTOR",
                "STAFF_LEADER",
              ]}
            >
              <ClinicLayout>
                <DailyOP />
              </ClinicLayout>
            </ProtectedRoute>
          }
        />

        {/* =========================================
            ANALYTICS
            ========================================= */}

        <Route
          path="/clinic/analytics"
          element={
            <ProtectedRoute
              allowedRoles={[
                "MASTER_DOCTOR",
                "BRANCH_DOCTOR",
                "STAFF_LEADER",
              ]}
            >
              <ClinicLayout>
                <Analytics />
              </ClinicLayout>
            </ProtectedRoute>
          }
        />

        {/* =========================================
            FUTURE CLINIC ROUTES
            ========================================= */}

        <Route
          path="/clinic/appointments"
          element={
            <ProtectedRoute
              allowedRoles={[
                "MASTER_DOCTOR",
                "BRANCH_DOCTOR",
                "STAFF_LEADER",
              ]}
            >
              <ClinicLayout>
                <Appointments />
              </ClinicLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/clinic/visits"
          element={
            <ProtectedRoute
              allowedRoles={[
                "MASTER_DOCTOR",
                "BRANCH_DOCTOR",
                "STAFF_LEADER",
              ]}
            >
              <ClinicLayout>
                <Visits />
              </ClinicLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/clinic/treatments"
          element={
            <ProtectedRoute
              allowedRoles={[
                "MASTER_DOCTOR",
                "BRANCH_DOCTOR",
                "STAFF_LEADER",
              ]}
            >
              <ClinicLayout>
                <Treatments />
              </ClinicLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/clinic/staff"
          element={
            <ProtectedRoute
              allowedRoles={[
                "MASTER_DOCTOR",
                "BRANCH_DOCTOR",
                "STAFF_LEADER",
              ]}
            >
              <ClinicLayout>
                <ModulePlaceholder
                  title="Staff Management"
                  icon={Users}
                  description="Manage clinic staff profiles, shift assignments, and operational rosters."
                />
              </ClinicLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/clinic/attendance"
          element={
            <ProtectedRoute
              allowedRoles={[
                "MASTER_DOCTOR",
                "BRANCH_DOCTOR",
                "STAFF_LEADER",
              ]}
            >
              <ClinicLayout>
                <ModulePlaceholder
                  title="Staff Attendance"
                  icon={Clock3}
                  description="Track daily staff check-ins, duty attendance, and leave requests."
                />
              </ClinicLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/clinic/revenue"
          element={
            <ProtectedRoute
              allowedRoles={[
                "MASTER_DOCTOR",
                "BRANCH_DOCTOR",
                "STAFF_LEADER",
              ]}
            >
              <ClinicLayout>
                <Revenue />
              </ClinicLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/clinic/reports"
          element={
            <ProtectedRoute
              allowedRoles={[
                "MASTER_DOCTOR",
                "BRANCH_DOCTOR",
                "STAFF_LEADER",
              ]}
            >
              <ClinicLayout>
                <Reports />
              </ClinicLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/clinic/settings"
          element={
            <ProtectedRoute
              allowedRoles={[
                "MASTER_DOCTOR",
                "BRANCH_DOCTOR",
                "STAFF_LEADER",
              ]}
            >
              <ClinicLayout>
                <ModulePlaceholder
                  title="Clinic Settings"
                  icon={Settings}
                  description="Configure clinic preferences, operating hours, and system notifications."
                />
              </ClinicLayout>
            </ProtectedRoute>
          }
        />

        {/* =========================================
            MASTER DOCTOR ONLY
            ========================================= */}

        <Route
          path="/clinic/branches"
          element={
            <ProtectedRoute
              allowedRoles={[
                "MASTER_DOCTOR",
              ]}
            >
              <ClinicLayout>
                <Branches />
              </ClinicLayout>
            </ProtectedRoute>
          }
        />

        {/* =========================================
            CLINIC FALLBACK (Keeps user in clinic app)
            ========================================= */}

        <Route
          path="/clinic/*"
          element={
            <ProtectedRoute>
              <Navigate to="/dashboard" replace />
            </ProtectedRoute>
          }
        />

        {/* =========================================
            UNKNOWN URL
            ========================================= */}

        <Route
          path="*"
          element={<PublicWebsite />}
        />

      </Routes>
    </Suspense>
  )
}

export default AppRoutes