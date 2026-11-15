import {
  Routes,
  Route,
} from "react-router-dom"

import PublicWebsite from "../PublicWebsite"
import Login from "../pages/auth/Login"

import Dashboard from "../pages/dashboard/Dashboard"
import Patients from "../pages/clinic/Patients"
import DailyOP from "../pages/clinic/DailyOP"
import OP from "../pages/clinic/OP"
import Analytics from "../pages/clinic/Analytics"

import ClinicLayout from "../layouts/ClinicLayout"

import ProtectedRoute from "./ProtectedRoute"

function AppRoutes() {
  return (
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
              <div className="p-6 text-slate-900 dark:text-white">
                Appointments
              </div>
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
              <div className="p-6 text-slate-900 dark:text-white">
                Visits
              </div>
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
              <div className="p-6 text-slate-900 dark:text-white">
                Treatments
              </div>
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
              <div className="p-6 text-slate-900 dark:text-white">
                Staff
              </div>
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
              <div className="p-6 text-slate-900 dark:text-white">
                Attendance
              </div>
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
              <div className="p-6 text-slate-900 dark:text-white">
                Revenue
              </div>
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
              <div className="p-6 text-slate-900 dark:text-white">
                Reports
              </div>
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
              <div className="p-6 text-slate-900 dark:text-white">
                Settings
              </div>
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
              <div className="p-6 text-slate-900 dark:text-white">
                Branch Management
              </div>
            </ClinicLayout>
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
  )
}

export default AppRoutes