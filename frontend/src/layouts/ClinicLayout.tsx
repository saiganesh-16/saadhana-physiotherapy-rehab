import {
  Activity,
  BarChart3,
  Building2,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  FileBarChart,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Settings,
  Stethoscope,
  Sun,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react"

import {
  useEffect,
  useState,
} from "react"

import type {
  ReactNode,
} from "react"

import {
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom"

import { useTheme } from "../hooks/ThemeContext"
import { branchesApi, clearAuthData, type Branch } from "../lib/api"

type ClinicLayoutProps = {
  children: ReactNode
}

type StoredUser = {
  id?: string
  username?: string
  role?: string
  branchId?: string | null

  branch?: {
    id?: string
    branchCode?: string
    name?: string
  } | null

  doctor?: {
    name?: string
    qualification?: string
    specialization?: string
  } | null

  staff?: {
    name?: string
  } | null
}

type NavigationItem = {
  label: string
  path: string
  icon: typeof Users
}

/*
|--------------------------------------------------------------------------
| MASTER DOCTOR NAVIGATION
|--------------------------------------------------------------------------
*/

const MASTER_DOCTOR_NAVIGATION: NavigationItem[] = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Patients",
    path: "/clinic/patients",
    icon: Users,
  },
  {
    label: "OP — New Patients",
    path: "/clinic/op",
    icon: UserRound,
  },
  {
    label: "Daily Patients",
    path: "/clinic/daily-op",
    icon: ClipboardList,
  },
  {
    label: "Appointments",
    path: "/clinic/appointments",
    icon: CalendarCheck,
  },
  {
    label: "Visits",
    path: "/clinic/visits",
    icon: Activity,
  },
  {
    label: "Treatments",
    path: "/clinic/treatments",
    icon: Stethoscope,
  },
  {
    label: "Branches",
    path: "/clinic/branches",
    icon: Building2,
  },
  {
    label: "Staff",
    path: "/clinic/staff",
    icon: Users,
  },
  {
    label: "Attendance",
    path: "/clinic/attendance",
    icon: Clock3,
  },
  {
    label: "Revenue",
    path: "/clinic/revenue",
    icon: Wallet,
  },
  {
    label: "Reports",
    path: "/clinic/reports",
    icon: FileBarChart,
  },
  {
    label: "Analytics",
    path: "/clinic/analytics",
    icon: BarChart3,
  },
  {
    label: "Settings",
    path: "/clinic/settings",
    icon: Settings,
  },
]

/*
|--------------------------------------------------------------------------
| BRANCH DOCTOR NAVIGATION
|--------------------------------------------------------------------------
*/

const BRANCH_DOCTOR_NAVIGATION: NavigationItem[] = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Patients",
    path: "/clinic/patients",
    icon: Users,
  },
  {
    label: "OP — New Patients",
    path: "/clinic/op",
    icon: UserRound,
  },
  {
    label: "Daily Patients",
    path: "/clinic/daily-op",
    icon: ClipboardList,
  },
  {
    label: "Appointments",
    path: "/clinic/appointments",
    icon: CalendarCheck,
  },
  {
    label: "Visits",
    path: "/clinic/visits",
    icon: Activity,
  },
  {
    label: "Treatments",
    path: "/clinic/treatments",
    icon: Stethoscope,
  },
  {
    label: "Staff",
    path: "/clinic/staff",
    icon: Users,
  },
  {
    label: "Attendance",
    path: "/clinic/attendance",
    icon: Clock3,
  },
  {
    label: "Revenue",
    path: "/clinic/revenue",
    icon: Wallet,
  },
  {
    label: "Reports",
    path: "/clinic/reports",
    icon: FileBarChart,
  },
  {
    label: "Analytics",
    path: "/clinic/analytics",
    icon: BarChart3,
  },
  {
    label: "Settings",
    path: "/clinic/settings",
    icon: Settings,
  },
]

/*
|--------------------------------------------------------------------------
| STAFF LEADER NAVIGATION
|--------------------------------------------------------------------------
*/

const STAFF_LEADER_NAVIGATION: NavigationItem[] = [
  {
    label: "Patients",
    path: "/clinic/patients",
    icon: Users,
  },
  {
    label: "OP — New Patients",
    path: "/clinic/op",
    icon: UserRound,
  },
  {
    label: "Daily Patients",
    path: "/clinic/daily-op",
    icon: ClipboardList,
  },
  {
    label: "Appointments",
    path: "/clinic/appointments",
    icon: CalendarCheck,
  },
  {
    label: "Visits",
    path: "/clinic/visits",
    icon: Activity,
  },
  {
    label: "Revenue",
    path: "/clinic/revenue",
    icon: Wallet,
  },
  {
    label: "Attendance",
    path: "/clinic/attendance",
    icon: Clock3,
  },
  {
    label: "Settings",
    path: "/clinic/settings",
    icon: Settings,
  },
]

function ClinicLayout({
  children,
}: ClinicLayoutProps) {
  const navigate = useNavigate()
  const location = useLocation()

  const {
    theme,
    toggleTheme,
  } = useTheme()

  const [
    sidebarCollapsed,
    setSidebarCollapsed,
  ] = useState(false)

  const [
    mobileOpen,
    setMobileOpen,
  ] = useState(false)

  const [
    user,
    setUser,
  ] = useState<StoredUser | null>(null)

  const [
    selectedBranch,
    setSelectedBranch,
  ] = useState("ALL")

  const [
    branches,
    setBranches,
  ] = useState<Branch[]>([])

  /*
  |--------------------------------------------------------------------------
  | LOAD BRANCHES DYNAMICALLY
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    let isMounted = true

    const loadBranches = async () => {
      try {
        const res = await branchesApi.getAll()
        if (isMounted && res.success && Array.isArray(res.branches)) {
          setBranches(res.branches)
        }
      } catch (err) {
        console.error("Failed to load branches in ClinicLayout:", err)
      }
    }

    loadBranches()
    return () => {
      isMounted = false
    }
  }, [])

  /*
  |--------------------------------------------------------------------------
  | LOAD USER
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    try {
      const storedUser =
        localStorage.getItem(
          "saadhana_user",
        )

      if (storedUser) {
        setUser(
          JSON.parse(storedUser),
        )
      }
    } catch (error) {
      console.error(
        "Failed to load clinic user:",
        error,
      )
    }
  }, [])

  /*
  |--------------------------------------------------------------------------
  | LOAD SIDEBAR STATE
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    const savedState =
      localStorage.getItem(
        "saadhana_sidebar_collapsed",
      )

    if (savedState === "true") {
      setSidebarCollapsed(true)
    }
  }, [])

  /*
  |--------------------------------------------------------------------------
  | SAVE SIDEBAR STATE
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    localStorage.setItem(
      "saadhana_sidebar_collapsed",
      String(sidebarCollapsed),
    )
  }, [sidebarCollapsed])

  /*
  |--------------------------------------------------------------------------
  | LOAD MASTER BRANCH SELECTION
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    const savedBranch =
      localStorage.getItem(
        "saadhana_selected_branch",
      )

    if (savedBranch) {
      setSelectedBranch(savedBranch)
    }
  }, [])

  /*
  |--------------------------------------------------------------------------
  | CLOSE MOBILE MENU WHEN ROUTE CHANGES
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  /*
  |--------------------------------------------------------------------------
  | ROLE
  |--------------------------------------------------------------------------
  */

  const role =
    user?.role || ""

  /*
  |--------------------------------------------------------------------------
  | NAVIGATION
  |--------------------------------------------------------------------------
  */

  let navigation: NavigationItem[] = []

  if (role === "MASTER_DOCTOR") {
    navigation =
      MASTER_DOCTOR_NAVIGATION
  }

  if (role === "BRANCH_DOCTOR") {
    navigation =
      BRANCH_DOCTOR_NAVIGATION
  }

  if (role === "STAFF_LEADER") {
    navigation =
      STAFF_LEADER_NAVIGATION
  }

  /*
  |--------------------------------------------------------------------------
  | DISPLAY NAME
  |--------------------------------------------------------------------------
  */

  const displayName =
    user?.doctor?.name ||
    user?.staff?.name ||
    user?.username ||
    "Clinic User"

  /*
  |--------------------------------------------------------------------------
  | ROLE LABEL
  |--------------------------------------------------------------------------
  */

  const roleLabel =
    role === "MASTER_DOCTOR"
      ? "MASTER DOCTOR"
      : role === "BRANCH_DOCTOR"
        ? "BRANCH DOCTOR"
        : role === "STAFF_LEADER"
          ? "STAFF LEADER"
          : "CLINIC USER"

  /*
  |--------------------------------------------------------------------------
  | BRANCH NAME
  |--------------------------------------------------------------------------
  */

  const selectedBranchName =
    selectedBranch === "ALL"
      ? "All Branches"
      : branches.find(
          (branch) =>
            branch.id === selectedBranch ||
            branch.branchCode.toUpperCase() === selectedBranch.toUpperCase(),
        )?.name ||
        "All Branches"

  const branchName =
    role === "MASTER_DOCTOR"
      ? selectedBranchName
      : user?.branch?.name ||
        "Clinic Branch"

  /*
  |--------------------------------------------------------------------------
  | BRANCH SELECTOR
  |--------------------------------------------------------------------------
  */

  const changeMasterBranch = (
    branchIdOrCode: string,
  ) => {
    setSelectedBranch(branchIdOrCode)

    localStorage.setItem(
      "saadhana_selected_branch",
      branchIdOrCode,
    )

    window.dispatchEvent(
      new Event("saadhana_branch_changed"),
    )
  }

  /*
  |--------------------------------------------------------------------------
  | LOGOUT
  |--------------------------------------------------------------------------
  */

  const logout = () => {
    clearAuthData()
    window.dispatchEvent(
      new Event("saadhana_branch_changed"),
    )

    navigate("/login", {
      replace: true,
    })
  }

  /*
  |--------------------------------------------------------------------------
  | NAVIGATION ITEM
  |--------------------------------------------------------------------------
  */

  const NavigationLink = ({
    item,
  }: {
    item: NavigationItem
  }) => {
    const Icon = item.icon

    return (
      <NavLink
        to={item.path}
        title={
          sidebarCollapsed
            ? item.label
            : undefined
        }
        className={({ isActive }) =>
          [
            "group relative mx-3 flex items-center rounded-xl",
            "transition-all duration-200",

            sidebarCollapsed
              ? "justify-center px-0 py-3"
              : "gap-3 px-3 py-3",

            isActive
              ? "bg-blue-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white",
          ].join(" ")
        }
      >
        <Icon
          size={19}
          className="shrink-0"
        />

        {!sidebarCollapsed && (
          <span className="truncate text-sm font-medium">
            {item.label}
          </span>
        )}

        {sidebarCollapsed && (
          <span className="pointer-events-none absolute left-[68px] z-[200] hidden whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-xl group-hover:block dark:bg-white dark:text-slate-900">
            {item.label}
          </span>
        )}
      </NavLink>
    )
  }

  /*
  |--------------------------------------------------------------------------
  | SIDEBAR
  |--------------------------------------------------------------------------
  */

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-white">

      {/* MOBILE OVERLAY */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() =>
            setMobileOpen(false)
          }
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={[
          "fixed inset-y-0 left-0 z-50 flex flex-col",
          "border-r border-slate-200 bg-white shadow-sm",
          "transition-[width,transform] duration-300",
          "dark:border-slate-800 dark:bg-slate-900",
          "w-[260px]",

          sidebarCollapsed
            ? "lg:w-[78px]"
            : "lg:w-[260px]",

          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0",
        ].join(" ")}
      >

        {/* BRAND */}
        <div
          className={[
            "flex h-[88px] shrink-0 items-center",
            "border-b border-slate-200",
            "dark:border-slate-800",

            sidebarCollapsed
              ? "justify-center px-2"
              : "gap-3 px-5",
          ].join(" ")}
        >

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Stethoscope size={25} />
          </div>

          {!sidebarCollapsed && (
            <div className="min-w-0">
              <p className="truncate text-base font-bold text-slate-900 dark:text-white">
                SAADHANA
              </p>

              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                Clinic Management
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              setMobileOpen(false)
            }
            className="ml-auto rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
          >
            <X size={19} />
          </button>

        </div>

        {/* USER CARD */}
        <div className="border-b border-slate-200 p-3 dark:border-slate-800">

          {sidebarCollapsed ? (
            <div className="flex justify-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                {displayName
                  .charAt(0)
                  .toUpperCase()}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/70">

              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {displayName}
              </p>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {roleLabel}
              </p>

              <span className="mt-3 inline-flex max-w-full rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                <span className="truncate">
                  {branchName}
                </span>
              </span>

            </div>
          )}

        </div>

        {/* NAVIGATION */}
        <nav className="min-h-0 flex-1 overflow-y-auto py-4">

          {!sidebarCollapsed && (
            <p className="px-6 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {role === "STAFF_LEADER"
                ? "Clinic Operations"
                : "Main Menu"}
            </p>
          )}

          <div className="space-y-1">

            {navigation.map(
              (item) => (
                <NavigationLink
                  key={item.path}
                  item={item}
                />
              ),
            )}

          </div>

          {/* MASTER DOCTOR BRANCHES */}
          {role === "MASTER_DOCTOR" && (
            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">

              {!sidebarCollapsed && (
                <div className="flex items-center justify-between px-6 pb-2">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Branches
                  </p>
                  <NavLink
                    to="/clinic/branches"
                    title="Manage Clinic Branch Network"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    <span>Manage</span>
                  </NavLink>
                </div>
              )}

              {/* ALL BRANCHES */}
              <button
                type="button"
                onClick={() =>
                  changeMasterBranch(
                    "ALL",
                  )
                }
                title={
                  sidebarCollapsed
                    ? "All Branches"
                    : undefined
                }
                className={[
                  "group relative mx-3 flex w-[calc(100%-24px)] items-center rounded-xl transition-all",

                  sidebarCollapsed
                    ? "justify-center px-0 py-3"
                    : "gap-3 px-3 py-3",

                  selectedBranch ===
                  "ALL"
                    ? "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800",
                ].join(" ")}
              >
                <Package
                  size={19}
                  className="shrink-0"
                />

                {!sidebarCollapsed && (
                  <span className="truncate text-sm font-medium">
                    All Branches
                  </span>
                )}

                {sidebarCollapsed && (
                  <span className="pointer-events-none absolute left-[68px] z-[200] hidden whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-xl group-hover:block dark:bg-white dark:text-slate-900">
                    All Branches
                  </span>
                )}
              </button>

              {/* INDIVIDUAL BRANCHES */}
              {branches.map(
                (branch) => {
                  const isSelected =
                    selectedBranch === branch.id ||
                    selectedBranch.toUpperCase() ===
                      branch.branchCode.toUpperCase()

                  return (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() =>
                        changeMasterBranch(
                          branch.id,
                        )
                      }
                      title={
                        sidebarCollapsed
                          ? branch.name
                          : undefined
                      }
                      className={[
                        "group relative mx-3 mt-1 flex w-[calc(100%-24px)] items-center rounded-xl transition-all",

                        sidebarCollapsed
                          ? "justify-center px-0 py-3"
                          : "gap-3 px-3 py-3",

                        isSelected
                          ? "bg-blue-600 text-white shadow-sm"
                          : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white",
                      ].join(" ")}
                    >

                      <span
                        className={[
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold",

                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300",
                        ].join(" ")}
                      >
                        {branch.branchCode}
                      </span>

                      {!sidebarCollapsed && (
                        <span className="truncate text-sm font-medium">
                          {branch.name}
                        </span>
                      )}

                      {sidebarCollapsed && (
                        <span className="pointer-events-none absolute left-[68px] z-[200] hidden whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-xl group-hover:block dark:bg-white dark:text-slate-900">
                          {branch.name}
                        </span>
                      )}

                    </button>
                  )
                },
              )}

            </div>
          )}

        </nav>

        {/* SIDEBAR BOTTOM */}
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">

          {/* THEME */}
          <button
            type="button"
            onClick={toggleTheme}
            title={
              sidebarCollapsed
                ? theme === "dark"
                  ? "Light Mode"
                  : "Dark Mode"
                : undefined
            }
            className={[
              "group relative flex w-full items-center rounded-xl py-3 text-sm font-medium",
              "text-slate-600 hover:bg-slate-100",
              "dark:text-slate-400 dark:hover:bg-slate-800",

              sidebarCollapsed
                ? "justify-center"
                : "gap-3 px-3",
            ].join(" ")}
          >
            {theme === "dark" ? (
              <Sun size={19} />
            ) : (
              <Moon size={19} />
            )}

            {!sidebarCollapsed && (
              <span>
                {theme === "dark"
                  ? "Light Mode"
                  : "Dark Mode"}
              </span>
            )}
          </button>

          {/* LOGOUT */}
          <button
            type="button"
            onClick={logout}
            title={
              sidebarCollapsed
                ? "Logout"
                : undefined
            }
            className={[
              "group relative mt-1 flex w-full items-center rounded-xl py-3 text-sm font-medium",
              "text-red-600 hover:bg-red-50",
              "dark:text-red-400 dark:hover:bg-red-950/30",

              sidebarCollapsed
                ? "justify-center"
                : "gap-3 px-3",
            ].join(" ")}
          >
            <LogOut size={19} />

            {!sidebarCollapsed && (
              <span>
                Logout
              </span>
            )}
          </button>

        </div>

      </aside>

      {/* MAIN AREA */}
      <div
        className={[
          "min-h-screen transition-[padding] duration-300",

          sidebarCollapsed
            ? "lg:pl-[78px]"
            : "lg:pl-[260px]",
        ].join(" ")}
      >

        {/* HEADER */}
        <header className="sticky top-0 z-30 h-[88px] border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">

          <div className="flex h-full items-center justify-between px-4 sm:px-6 lg:px-8">

            <div className="flex items-center gap-3">

              {/* MOBILE MENU */}
              <button
                type="button"
                onClick={() =>
                  setMobileOpen(true)
                }
                className="rounded-xl p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              >
                <Menu size={21} />
              </button>

              {/* SIDEBAR COLLAPSE */}
              <button
                type="button"
                onClick={() =>
                  setSidebarCollapsed(
                    (value) =>
                      !value,
                  )
                }
                title={
                  sidebarCollapsed
                    ? "Expand sidebar"
                    : "Collapse sidebar"
                }
                className="hidden rounded-xl p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:block"
              >
                {sidebarCollapsed ? (
                  <ChevronRight
                    size={21}
                  />
                ) : (
                  <ChevronLeft
                    size={21}
                  />
                )}
              </button>

              <div>
                <p className="text-base font-semibold text-slate-900 dark:text-white">
                  Saadhana Clinic
                </p>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {branchName}
                </p>
              </div>

            </div>

            {/* HEADER RIGHT */}
            <div className="flex items-center gap-2">

              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-xl p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {theme === "dark" ? (
                  <Sun size={19} />
                ) : (
                  <Moon size={19} />
                )}
              </button>

              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {displayName}
                </p>

                <p className="text-[10px] uppercase tracking-wide text-slate-400">
                  {roleLabel}
                </p>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                {displayName
                  .charAt(0)
                  .toUpperCase()}
              </div>

            </div>

          </div>

        </header>

        {/* PAGE CONTENT */}
        <main className="min-h-[calc(100vh-88px)] bg-slate-50 px-4 py-5 transition-colors dark:bg-slate-950 sm:px-6 lg:px-8 lg:py-7">

          <div className="mx-auto w-full max-w-[1500px]">
            {children}
          </div>

        </main>

      </div>

    </div>
  )
}

export default ClinicLayout