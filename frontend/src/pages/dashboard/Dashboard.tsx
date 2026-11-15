import {
  Activity,
  ArrowRight,
  CalendarDays,
  ClipboardList,
  IndianRupee,
  RefreshCw,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react"

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react"

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { useNavigate } from "react-router-dom"

const API = "http://localhost:5000"

type DashboardVisit = {
  id: string
  patientId: string
  visitDate: string
  treatments: string
  amount: number
  patient: {
    patientNumber: string
    name: string
  }
  branch?: {
    id: string
    name: string
    branchCode: string
  }
}

type DashboardData = {
  summary: {
    totalPatients: number
    totalVisits: number
    newOP: number
    returningPatients: number
    totalRevenue: number
  }

  visits: DashboardVisit[]
}

type DailyData = {
  date: string
  count: number
  totalRevenue: number
  visits: DashboardVisit[]
}

type TrendPoint = {
  date: string
  label: string
  patients: number
  revenue: number
}

type TreatmentPoint = {
  name: string
  count: number
}

type StoredUser = {
  username?: string
  role?: string
  branchId?: string | null
  branch?: {
    id?: string
    name?: string
    branchCode?: string
  } | null
}

const BRANCH_IDS: Record<string, string> = {
  SIM: "cmuqw534m0000x0tlzjz82eji",
  PRA: "cmuqw535x0001x0tlu41m0r16",
  KOT: "cmuqw535z0002x0tlntofxd7e",
}

function getStoredUser(): StoredUser | null {
  try {
    const stored =
      localStorage.getItem(
        "saadhana_user",
      )

    if (!stored) {
      return null
    }

    return JSON.parse(stored)
  } catch {
    return null
  }
}

function getTodayString() {
  const now = new Date()

  return [
    now.getFullYear(),
    String(
      now.getMonth() + 1,
    ).padStart(2, "0"),
    String(
      now.getDate(),
    ).padStart(2, "0"),
  ].join("-")
}

function getPreviousDate(
  dateString: string,
  daysAgo: number,
) {
  const date = new Date(
    `${dateString}T12:00:00`,
  )

  date.setDate(
    date.getDate() - daysAgo,
  )

  return [
    date.getFullYear(),
    String(
      date.getMonth() + 1,
    ).padStart(2, "0"),
    String(
      date.getDate(),
    ).padStart(2, "0"),
  ].join("-")
}

function formatChartDate(
  dateString: string,
) {
  const date = new Date(
    `${dateString}T12:00:00`,
  )

  return date.toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
    },
  )
}

function getSelectedBranchId(
  user: StoredUser | null,
) {
  if (!user) {
    return ""
  }

  if (
    user.role !==
    "MASTER_DOCTOR"
  ) {
    return user.branchId || ""
  }

  const selected =
    localStorage.getItem(
      "saadhana_selected_branch",
    )

  if (
    !selected ||
    selected === "ALL"
  ) {
    return ""
  }

  if (BRANCH_IDS[selected]) {
    return BRANCH_IDS[selected]
  }

  return selected
}

function getRoleName(
  user: StoredUser | null,
) {
  if (
    user?.role ===
    "MASTER_DOCTOR"
  ) {
    return "Master Doctor"
  }

  if (
    user?.role ===
    "BRANCH_DOCTOR"
  ) {
    return "Branch Doctor"
  }

  if (
    user?.role ===
    "STAFF_LEADER"
  ) {
    return "Staff Leader"
  }

  return "Clinic Team"
}

function getBranchName(
  user: StoredUser | null,
) {
  if (
    user?.role ===
    "MASTER_DOCTOR"
  ) {
    const selected =
      localStorage.getItem(
        "saadhana_selected_branch",
      )

    if (
      !selected ||
      selected === "ALL"
    ) {
      return "All Branches"
    }

    if (selected === "SIM") {
      return "Simhachalam"
    }

    if (selected === "PRA") {
      return "Prahaladapuram"
    }

    if (selected === "KOT") {
      return "Kothapalem"
    }

    return "Selected Branch"
  }

  return (
    user?.branch?.name ||
    "Clinic"
  )
}

function Dashboard() {
  const navigate =
    useNavigate()

  const user = useMemo(
    () => getStoredUser(),
    [],
  )

  const token =
    localStorage.getItem(
      "saadhana_token",
    )

  const [data, setData] =
    useState<DashboardData | null>(
      null,
    )

  const [trend, setTrend] =
    useState<TrendPoint[]>([])

  const [treatments, setTreatments] =
    useState<TreatmentPoint[]>([])

  const [loading, setLoading] =
    useState(true)

  const [chartsLoading, setChartsLoading] =
    useState(true)

  const [error, setError] =
    useState("")

  const [lastUpdated, setLastUpdated] =
    useState<Date | null>(null)

  const branchId =
    getSelectedBranchId(user)

  const branchName =
    getBranchName(user)

  const roleName =
    getRoleName(user)

  const loadDashboard =
    useCallback(
      async () => {
        if (!token) {
          navigate("/login")
          return
        }

        try {
          setLoading(true)
          setError("")

          const today =
            getTodayString()

          const query =
            new URLSearchParams()

          query.set(
            "date",
            today,
          )

          if (branchId) {
            query.set(
              "branchId",
              branchId,
            )
          }

          const response =
            await fetch(
              `${API}/api/dashboard/summary?${query.toString()}`,
              {
                headers: {
                  Authorization:
                    `Bearer ${token}`,
                },
              },
            )

          const result =
            await response.json()

          if (!response.ok) {
            throw new Error(
              result.message ||
                "Failed to load dashboard",
            )
          }

          setData(result)

          setLastUpdated(
            new Date(),
          )
        } catch (error) {
          console.error(error)

          setError(
            error instanceof Error
              ? error.message
              : "Failed to load dashboard",
          )
        } finally {
          setLoading(false)
        }
      },
      [
        branchId,
        navigate,
        token,
      ],
    )

  const loadCharts =
    useCallback(
      async () => {
        if (!token) {
          return
        }

        try {
          setChartsLoading(true)

          const today =
            getTodayString()

          const dates =
            Array.from(
              {
                length: 7,
              },
              (_, index) =>
                getPreviousDate(
                  today,
                  6 - index,
                ),
            )

          const requests =
            dates.map(
              async (date) => {
                const query =
                  new URLSearchParams()

                query.set(
                  "date",
                  date,
                )

                if (branchId) {
                  query.set(
                    "branchId",
                    branchId,
                  )
                }

                const response =
                  await fetch(
                    `${API}/api/patients/daily/by-date?${query.toString()}`,
                    {
                      headers: {
                        Authorization:
                          `Bearer ${token}`,
                      },
                    },
                  )

                if (!response.ok) {
                  throw new Error(
                    `Failed to load data for ${date}`,
                  )
                }

                return (
                  await response.json()
                ) as DailyData
              },
            )

          const results =
            await Promise.all(
              requests,
            )

          const trendData =
            results.map(
              (item) => ({
                date: item.date,
                label:
                  formatChartDate(
                    item.date,
                  ),
                patients:
                  item.count,
                revenue:
                  Number(
                    item.totalRevenue ||
                      0,
                  ),
              }),
            )

          setTrend(trendData)

          /*
           * Treatment statistics are calculated
           * from real visits returned by the
           * backend for the selected 7-day period.
           */
          const treatmentMap =
            new Map<
              string,
              number
            >()

          results.forEach(
            (day) => {
              day.visits.forEach(
                (visit) => {
                  const names =
                    visit.treatments
                      .split(",")
                      .map(
                        (item) =>
                          item.trim(),
                      )
                      .filter(
                        Boolean,
                      )

                  names.forEach(
                    (name) => {
                      treatmentMap.set(
                        name,
                        (treatmentMap.get(
                          name,
                        ) || 0) + 1,
                      )
                    },
                  )
                },
              )
            },
          )

          const treatmentData =
            Array.from(
              treatmentMap.entries(),
            )
              .map(
                ([name, count]) => ({
                  name,
                  count,
                }),
              )
              .sort(
                (a, b) =>
                  b.count - a.count,
              )
              .slice(0, 8)

          setTreatments(
            treatmentData,
          )
        } catch (error) {
          console.error(
            "Dashboard chart error:",
            error,
          )

          /*
           * Do not manufacture chart values.
           * If the historical endpoint is unavailable,
           * the charts simply remain empty.
           */
          setTrend([])
          setTreatments([])
        } finally {
          setChartsLoading(false)
        }
      },
      [
        branchId,
        token,
      ],
    )

  useEffect(() => {
    loadDashboard()
    loadCharts()
  }, [
    loadDashboard,
    loadCharts,
  ])

  const refreshDashboard =
    async () => {
      await Promise.all([
        loadDashboard(),
        loadCharts(),
      ])
    }

  const summary =
    data?.summary

  const visits =
    data?.visits || []

  const todayRevenue =
    Number(
      summary?.totalRevenue || 0,
    )

  const totalTrendPatients =
    trend.reduce(
      (total, item) =>
        total + item.patients,
      0,
    )

  const totalTrendRevenue =
    trend.reduce(
      (total, item) =>
        total + item.revenue,
      0,
    )

  return (
    <div className="space-y-6 pb-10">

      {/* ===================================================== */}
      {/* PAGE HEADER */}
      {/* ===================================================== */}

      <section>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">

          <div>
            <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">
              CLINIC MANAGEMENT DASHBOARD
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Welcome back
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
              Real-time clinic activity,
              patient visits, revenue and
              operational information.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">

            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Current Access
              </p>

              <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {branchName}
              </p>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {roleName}
              </p>
            </div>

            <button
              type="button"
              onClick={refreshDashboard}
              disabled={
                loading ||
                chartsLoading
              }
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <RefreshCw
                size={16}
                className={
                  loading ||
                  chartsLoading
                    ? "animate-spin"
                    : ""
                }
              />

              Refresh
            </button>

          </div>

        </div>
      </section>

      {/* ===================================================== */}
      {/* ERROR */}
      {/* ===================================================== */}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {/* ===================================================== */}
      {/* SUMMARY CARDS */}
      {/* ===================================================== */}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">

        <MetricCard
          title="Today's Patients"
          value={
            loading
              ? "—"
              : String(
                  summary?.totalPatients ||
                    0,
                )
          }
          description="Patients seen today"
          icon={Users}
          iconClass="bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400"
        />

        <MetricCard
          title="Today's Visits"
          value={
            loading
              ? "—"
              : String(
                  summary?.totalVisits ||
                    0,
                )
          }
          description="Recorded treatment visits"
          icon={Activity}
          iconClass="bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400"
        />

        <MetricCard
          title="Today's OP"
          value={
            loading
              ? "—"
              : String(
                  summary?.newOP ||
                    0,
                )
          }
          description="New patient registrations"
          icon={UserPlus}
          iconClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
        />

        <MetricCard
          title="Returning"
          value={
            loading
              ? "—"
              : String(
                  summary?.returningPatients ||
                    0,
                )
          }
          description="Returning patients"
          icon={CalendarDays}
          iconClass="bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
        />

        <MetricCard
          title="Today's Revenue"
          value={
            loading
              ? "—"
              : `₹${todayRevenue.toFixed(2)}`
          }
          description="OP + visit revenue"
          icon={IndianRupee}
          iconClass="bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400"
        />

      </section>

      {/* ===================================================== */}
      {/* 7 DAY ANALYTICS */}
      {/* ===================================================== */}

      <section className="grid gap-6 xl:grid-cols-2">

        {/* PATIENT ACTIVITY */}

        <DashboardCard
          title="Patient Activity"
          description="Actual recorded patient visits over the last 7 days."
          icon={TrendingUp}
          action={
            <span className="text-xs font-medium text-slate-400">
              7 days
            </span>
          }
        >

          {chartsLoading ? (
            <ChartLoading />
          ) : trend.length === 0 ? (
            <ChartEmpty
              message="No historical visit data available."
            />
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <AreaChart
                  data={trend}
                  margin={{
                    top: 10,
                    right: 10,
                    left: -20,
                    bottom: 0,
                  }}
                >
                  <defs>
                    <linearGradient
                      id="patientGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#3b82f6"
                        stopOpacity={0.28}
                      />

                      <stop
                        offset="100%"
                        stopColor="#3b82f6"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                  />

                  <XAxis
                    dataKey="label"
                    tick={{
                      fontSize: 12,
                      fill: "#64748b",
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    allowDecimals={false}
                    tick={{
                      fontSize: 12,
                      fill: "#64748b",
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border:
                        "1px solid #e2e8f0",
                      background:
                        "white",
                    }}
                    formatter={(
                      value,
                    ) => [
                      value,
                      "Patients",
                    ]}
                  />

                  <Area
                    type="monotone"
                    dataKey="patients"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    fill="url(#patientGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {!chartsLoading &&
            trend.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  7-day recorded visits
                </p>

                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {totalTrendPatients}
                </p>
              </div>
            )}

        </DashboardCard>

        {/* REVENUE */}

        <DashboardCard
          title="Revenue Trend"
          description="Actual patient visit amounts recorded over the last 7 days."
          icon={IndianRupee}
          action={
            <span className="text-xs font-medium text-slate-400">
              7 days
            </span>
          }
        >

          {chartsLoading ? (
            <ChartLoading />
          ) : trend.length === 0 ? (
            <ChartEmpty
              message="No historical revenue data available."
            />
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <AreaChart
                  data={trend}
                  margin={{
                    top: 10,
                    right: 10,
                    left: -10,
                    bottom: 0,
                  }}
                >
                  <defs>
                    <linearGradient
                      id="revenueGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#10b981"
                        stopOpacity={0.25}
                      />

                      <stop
                        offset="100%"
                        stopColor="#10b981"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                  />

                  <XAxis
                    dataKey="label"
                    tick={{
                      fontSize: 12,
                      fill: "#64748b",
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    tick={{
                      fontSize: 12,
                      fill: "#64748b",
                    }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(
                      value,
                    ) =>
                      `₹${value}`
                    }
                  />

                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border:
                        "1px solid #e2e8f0",
                      background:
                        "white",
                    }}
                    formatter={(
                      value,
                    ) => [
                      `₹${Number(
                        value,
                      ).toFixed(2)}`,
                      "Revenue",
                    ]}
                  />

                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#10b981"
                    strokeWidth={3}
                    fill="url(#revenueGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {!chartsLoading &&
            trend.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  7-day recorded revenue
                </p>

                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  ₹
                  {totalTrendRevenue.toFixed(
                    2,
                  )}
                </p>
              </div>
            )}

        </DashboardCard>

      </section>

      {/* ===================================================== */}
      {/* TREATMENT + TODAY'S VISITS */}
      {/* ===================================================== */}

      <section className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">

        {/* TREATMENT STATISTICS */}

        <DashboardCard
          title="Treatment Usage"
          description="Treatment selections recorded in the last 7 days."
          icon={Activity}
        >

          {chartsLoading ? (
            <ChartLoading />
          ) : treatments.length === 0 ? (
            <ChartEmpty
              message="No treatment records available."
            />
          ) : (
            <div className="h-[300px] w-full">
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <BarChart
                  data={treatments}
                  layout="vertical"
                  margin={{
                    top: 5,
                    right: 15,
                    left: 10,
                    bottom: 5,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="#e2e8f0"
                  />

                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{
                      fontSize: 12,
                      fill: "#64748b",
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    type="category"
                    dataKey="name"
                    width={125}
                    tick={{
                      fontSize: 11,
                      fill: "#64748b",
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border:
                        "1px solid #e2e8f0",
                      background:
                        "white",
                    }}
                  />

                  <Bar
                    dataKey="count"
                    fill="#6366f1"
                    radius={[
                      0,
                      6,
                      6,
                      0,
                    ]}
                    barSize={18}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

        </DashboardCard>

        {/* TODAY'S VISITS */}

        <DashboardCard
          title="Today's Visits"
          description={`Patient visits and actual amounts recorded today for ${branchName}.`}
          icon={Activity}
          action={
            <button
              type="button"
              onClick={() =>
                navigate(
                  "/clinic/daily-op",
                )
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              View all
              <ArrowRight size={14} />
            </button>
          }
        >

          {loading ? (
            <div className="flex min-h-[250px] items-center justify-center">
              <div className="text-sm text-slate-500">
                Loading today's visits...
              </div>
            </div>
          ) : visits.length === 0 ? (
            <ChartEmpty
              icon={
                <Activity
                  size={20}
                />
              }
              message="No patient visits recorded today."
              description="Visits will appear here once they are recorded."
            />
          ) : (
            <div className="max-h-[360px] overflow-auto">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">

                  <thead className="border-b border-slate-100 dark:border-slate-800">
                    <tr className="text-xs uppercase tracking-wider text-slate-400">

                      <th className="px-4 py-3 font-semibold">
                        Patient
                      </th>

                      <th className="px-4 py-3 font-semibold">
                        Time
                      </th>

                      <th className="px-4 py-3 font-semibold">
                        Treatment
                      </th>

                      <th className="px-4 py-3 text-right font-semibold">
                        Amount
                      </th>

                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">

                    {visits.map(
                      (visit) => (
                        <tr
                          key={
                            visit.id
                          }
                          className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        >

                          <td className="px-4 py-4">

                            <p className="font-semibold text-slate-900 dark:text-white">
                              {
                                visit
                                  .patient
                                  .name
                              }
                            </p>

                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              {
                                visit
                                  .patient
                                  .patientNumber
                              }
                            </p>

                          </td>

                          <td className="px-4 py-4 text-slate-600 dark:text-slate-300">
                            {new Date(
                              visit.visitDate,
                            ).toLocaleTimeString(
                              "en-IN",
                              {
                                hour: "2-digit",
                                minute:
                                  "2-digit",
                              },
                            )}
                          </td>

                          <td className="max-w-[240px] px-4 py-4 text-slate-600 dark:text-slate-300">
                            <span className="line-clamp-2">
                              {
                                visit.treatments
                              }
                            </span>
                          </td>

                          <td className="px-4 py-4 text-right font-semibold text-slate-900 dark:text-white">
                            ₹
                            {Number(
                              visit.amount,
                            ).toFixed(
                              2,
                            )}
                          </td>

                        </tr>
                      ),
                    )}

                  </tbody>

                </table>
              </div>
            </div>
          )}

        </DashboardCard>

      </section>

      {/* ===================================================== */}
      {/* ACTIVITY + APPOINTMENTS */}
      {/* ===================================================== */}

      <section className="grid gap-6 lg:grid-cols-2">

        {/* TODAY'S ACTIVITY */}

        <DashboardCard
          title="Today's Activity"
          description={`Live activity for ${branchName}.`}
          icon={Activity}
        >

          {visits.length === 0 ? (
            <ChartEmpty
              message="No activity yet"
              description="Patient visits and treatment activity will appear here as records are added."
            />
          ) : (
            <div className="space-y-4">

              {visits
                .slice(0, 5)
                .map(
                  (visit) => (
                    <div
                      key={
                        visit.id
                      }
                      className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                    >

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                        <Activity
                          size={18}
                        />
                      </div>

                      <div className="min-w-0 flex-1">

                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {
                            visit
                              .patient
                              .name
                          }
                        </p>

                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {
                            visit
                              .patient
                              .patientNumber
                          }{" "}
                          •{" "}
                          {
                            visit.treatments
                          }
                        </p>

                      </div>

                      <div className="shrink-0 text-right">

                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          ₹
                          {Number(
                            visit.amount,
                          ).toFixed(
                            0,
                          )}
                        </p>

                        <p className="text-[10px] text-slate-400">
                          recorded
                        </p>

                      </div>

                    </div>
                  ),
                )}

            </div>
          )}

        </DashboardCard>

        {/* UPCOMING APPOINTMENTS */}

        <DashboardCard
          title="Upcoming Appointments"
          description={`Appointments for ${branchName}.`}
          icon={CalendarDays}
          action={
            <button
              type="button"
              onClick={() =>
                navigate(
                  "/clinic/appointments",
                )
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              Manage
              <ArrowRight size={14} />
            </button>
          }
        >

          {/* 
            We intentionally do not insert fake appointments.
            This section will become live when the appointment
            listing endpoint is connected.
          */}

          <ChartEmpty
            icon={
              <CalendarDays
                size={20}
              />
            }
            message="No upcoming appointments"
            description="Appointment requests will appear here once the appointment module is connected."
          />

        </DashboardCard>

      </section>

      {/* ===================================================== */}
      {/* QUICK ACTIONS */}
      {/* ===================================================== */}

      <section>

        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Quick Actions
          </h2>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Frequently used clinic operations.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <QuickAction
            icon={UserPlus}
            title="Register Patient"
            description="Add a new patient and generate the next branch patient ID."
            onClick={() =>
              navigate(
                "/clinic/patients",
              )
            }
          />

          <QuickAction
            icon={ClipboardList}
            title="Daily Patients"
            description="View returning patients and record today's treatment visit."
            onClick={() =>
              navigate(
                "/clinic/daily-op",
              )
            }
          />

          <QuickAction
            icon={CalendarDays}
            title="Appointments"
            description="Review appointment requests and manage their status."
            onClick={() =>
              navigate(
                "/clinic/appointments",
              )
            }
          />

          <QuickAction
            icon={UserCheck}
            title="Staff Attendance"
            description="View staff attendance and availability for the branch."
            onClick={() =>
              navigate(
                "/clinic/attendance",
              )
            }
          />

        </div>

      </section>

      {/* ===================================================== */}
      {/* BACKEND STATUS */}
      {/* ===================================================== */}

      <section className="rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-5 dark:border-blue-900/40 dark:from-blue-950/30 dark:to-slate-900">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-start gap-3">

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400">
              <Activity
                size={18}
              />
            </div>

            <div>

              <p className="font-semibold text-slate-900 dark:text-white">
                Live clinic data
              </p>

              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                Dashboard values are being read from the Saadhana Clinic API and PostgreSQL database.
              </p>

              {lastUpdated && (
                <p className="mt-1 text-[11px] text-slate-400">
                  Last updated{" "}
                  {lastUpdated.toLocaleTimeString(
                    "en-IN",
                    {
                      hour: "2-digit",
                      minute:
                        "2-digit",
                    },
                  )}
                </p>
              )}

            </div>

          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">

            <span className="h-2 w-2 rounded-full bg-emerald-500" />

            Connected to backend

          </div>

        </div>

      </section>

    </div>
  )
}

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  iconClass,
}: {
  title: string
  value: string
  description: string
  icon: typeof Users
  iconClass: string
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">

      <div className="flex items-start justify-between gap-3">

        <div className="min-w-0">

          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {value}
          </p>

          <p className="mt-2 truncate text-xs text-slate-400 dark:text-slate-500">
            {description}
          </p>

        </div>

        <div
          className={`rounded-xl p-3 ${iconClass}`}
        >
          <Icon size={20} />
        </div>

      </div>

    </div>
  )
}

function DashboardCard({
  title,
  description,
  icon: Icon,
  action,
  children,
}: {
  title: string
  description: string
  icon: LucideIcon
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">

      <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-800">

        <div className="flex min-w-0 items-start gap-3">

          <div className="mt-0.5 rounded-xl bg-slate-100 p-2.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Icon size={18} />
          </div>

          <div className="min-w-0">

            <h2 className="font-bold text-slate-900 dark:text-white">
              {title}
            </h2>

            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
              {description}
            </p>

          </div>

        </div>

        {action}

      </div>

      <div className="p-5">
        {children}
      </div>

    </div>
  )
}

function ChartLoading() {
  return (
    <div className="flex h-[300px] items-center justify-center">
      <div className="text-center">

        <RefreshCw
          className="mx-auto animate-spin text-blue-500"
          size={22}
        />

        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
          Loading real clinic data...
        </p>

      </div>
    </div>
  )
}

function ChartEmpty({
  icon,
  message,
  description,
}: {
  icon?: React.ReactNode
  message: string
  description?: string
}) {
  return (
    <div className="flex min-h-[250px] items-center justify-center">

      <div className="max-w-sm text-center">

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
          {icon || (
            <Activity
              size={20}
            />
          )}
        </div>

        <p className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
          {message}
        </p>

        {description && (
          <p className="mt-1 text-xs leading-5 text-slate-400 dark:text-slate-500">
            {description}
          </p>
        )}

      </div>

    </div>
  )
}

function QuickAction({
  icon: Icon,
  title,
  description,
  onClick,
}: {
  icon: LucideIcon
  title: string
  description: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800"
    >

      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white dark:bg-blue-950/40 dark:text-blue-400">
        <Icon size={20} />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">

        <h3 className="font-semibold text-slate-900 dark:text-white">
          {title}
        </h3>

        <ArrowRight
          size={16}
          className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-blue-500"
        />

      </div>

      <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
        {description}
      </p>

    </button>
  )
}

export default Dashboard