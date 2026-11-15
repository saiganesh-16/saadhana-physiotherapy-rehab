import { useState } from "react"
import {
  Activity,
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  Home,
  IndianRupee,
  LogOut,
  Menu,
  Settings,
  Stethoscope,
  UserCog,
  Users,
  X,
} from "lucide-react"
import { Outlet, NavLink } from "react-router-dom"

const navigation = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: Home,
  },
  {
    label: "Patients",
    path: "/dashboard/patients",
    icon: Users,
  },
  {
    label: "Daily OP",
    path: "/dashboard/daily-op",
    icon: ClipboardList,
  },
  {
    label: "Appointments",
    path: "/dashboard/appointments",
    icon: CalendarDays,
  },
  {
    label: "Treatments",
    path: "/dashboard/treatments",
    icon: Activity,
  },
  {
    label: "Staff",
    path: "/dashboard/staff",
    icon: UserCog,
  },
  {
    label: "Attendance",
    path: "/dashboard/attendance",
    icon: Users,
  },
  {
    label: "Revenue",
    path: "/dashboard/revenue",
    icon: IndianRupee,
  },
  {
    label: "Reports",
    path: "/dashboard/reports",
    icon: FileText,
  },
  {
    label: "Analytics",
    path: "/dashboard/analytics",
    icon: BarChart3,
  },
  {
    label: "Settings",
    path: "/dashboard/settings",
    icon: Settings,
  },
]

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">

      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200 bg-white transition-all duration-300 dark:border-slate-800 dark:bg-slate-900
        ${collapsed ? "lg:w-20" : "lg:w-64"}
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        w-72`}
      >

        {/* Logo */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white">
              <Stethoscope className="h-5 w-5" />
            </div>

            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  SAADHANA
                </p>
                <p className="truncate text-xs text-slate-400">
                  Clinic Management
                </p>
              </div>
            )}
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p
            className={`mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 ${
              collapsed ? "text-center" : ""
            }`}
          >
            {!collapsed ? "Clinic Management" : "•••"}
          </p>

          <div className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    } ${collapsed ? "justify-center" : ""}`
                  }
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="h-5 w-5 shrink-0" />

                  {!collapsed && (
                    <span className="truncate">
                      {item.label}
                    </span>
                  )}
                </NavLink>
              )
            })}
          </div>
        </nav>

        {/* User section */}
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <div
            className={`flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60 ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-400">
              DR
            </div>

            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800 dark:text-white">
                  Doctor
                </p>

                <p className="truncate text-xs text-slate-400">
                  Branch Doctor
                </p>
              </div>
            )}

            {!collapsed && (
              <button
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-red-500 dark:hover:bg-slate-700"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div
        className={`transition-all duration-300 ${
          collapsed ? "lg:pl-20" : "lg:pl-64"
        }`}
      >

        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">

          <div className="flex items-center gap-3">
            {/* Mobile menu */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Desktop collapse */}
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="hidden rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:block dark:hover:bg-slate-800"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <ChevronRight className="h-5 w-5" />
              ) : (
                <ChevronLeft className="h-5 w-5" />
              )}
            </button>

            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-slate-800 dark:text-white">
                Clinic Management
              </p>
              <p className="text-xs text-slate-400">
                Saadhana Physiotherapy & Laser Clinic
              </p>
            </div>
          </div>

          {/* Top-right */}
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Simhachalam
              </p>
              <p className="text-xs text-slate-400">
                Branch
              </p>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-700 text-sm font-bold text-white">
              D
            </div>
          </div>
        </header>

        {/* Page */}
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  )
}