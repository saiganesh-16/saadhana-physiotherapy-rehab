import {
  Activity,
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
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
import { useTheme } from "../../hooks/ThemeContext"
import {
  dashboardApi,
  analyticsApi,
  branchesApi,
  getSelectedBranchId,
  type AnalyticsData,
  type Branch,
} from "../../lib/api"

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
    treatmentRevenue?: number
    opRevenue?: number
    totalRevenue: number
  }

  visits: DashboardVisit[]
  opRecords?: any[]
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

const CLINIC_TIMEZONE = "Asia/Kolkata"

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

function getClinicTodayString(): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CLINIC_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date())

  const year = parts.find((p) => p.type === "year")?.value || "2026"
  const month = parts.find((p) => p.type === "month")?.value || "01"
  const day = parts.find((p) => p.type === "day")?.value || "01"
  return `${year}-${month}-${day}`
}

function getClinicCurrentMonth(): string {
  return getClinicTodayString().slice(0, 7)
}

function shiftMonth(monthString: string, delta: number): string {
  const [year, month] = monthString.split("-").map(Number)
  const d = new Date(Date.UTC(year, month - 1 + delta, 1))
  const nextYear = d.getUTCFullYear()
  const nextMonth = String(d.getUTCMonth() + 1).padStart(2, "0")
  return `${nextYear}-${nextMonth}`
}

function getMonthBounds(monthString: string): { from: string; to: string } {
  const [year, month] = monthString.split("-").map(Number)
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const yyyy = String(year).padStart(4, "0")
  const mm = String(month).padStart(2, "0")
  const dd = String(lastDay).padStart(2, "0")
  return {
    from: `${yyyy}-${mm}-01`,
    to: `${yyyy}-${mm}-${dd}`,
  }
}

function formatMonthLabel(monthString: string): string {
  const [year, month] = monthString.split("-").map(Number)
  const d = new Date(Date.UTC(year, month - 1, 1))
  return d.toLocaleDateString("en-IN", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  })
}

function formatShortMonthLabel(monthString: string): string {
  const [year, month] = monthString.split("-").map(Number)
  const d = new Date(Date.UTC(year, month - 1, 1))
  return d.toLocaleDateString("en-IN", {
    timeZone: "UTC",
    month: "short",
    year: "numeric",
  })
}

function formatChartDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))

  return date.toLocaleDateString("en-IN", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
  })
}

function formatClinicTime(dateInput: string | Date): string {
  return new Date(dateInput).toLocaleTimeString("en-IN", {
    timeZone: CLINIC_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
  })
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
  branches: Branch[] = [],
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

    const found = branches.find(
      (b) =>
        b.id === selected ||
        b.branchCode.toUpperCase() === selected.toUpperCase(),
    )

    if (found) {
      return found.name
    }

    return "Selected Branch"
  }

  return (
    user?.branch?.name ||
    "Clinic"
  )
}

const ANALYTICS_CACHE_TTL_MS = 60_000

const analyticsMonthCache = new Map<
  string,
  { data: AnalyticsData; cachedAt: number }
>()
const inFlightAnalyticsRequests = new Map<string, Promise<AnalyticsData>>()

function getAnalyticsCacheKey(
  selectedMonth: string,
  branchId: string,
  token: string,
) {
  return `${token}::${branchId || "ALL"}::${selectedMonth}`
}

function clearMonthlyAnalyticsCache() {
  analyticsMonthCache.clear()
  inFlightAnalyticsRequests.clear()
}

async function fetchMonthlyAnalyticsCached(
  selectedMonth: string,
  branchId: string,
  token: string,
): Promise<AnalyticsData> {
  const key = getAnalyticsCacheKey(selectedMonth, branchId, token)
  const cached = analyticsMonthCache.get(key)

  if (cached && Date.now() - cached.cachedAt < ANALYTICS_CACHE_TTL_MS) {
    return cached.data
  }

  const existingPromise = inFlightAnalyticsRequests.get(key)
  if (existingPromise) {
    return existingPromise
  }

  const { from, to } = getMonthBounds(selectedMonth)
  const requestPromise = analyticsApi
    .getAnalytics({
      from,
      to,
      branchId: branchId || undefined,
    })
    .then((res) => {
      analyticsMonthCache.set(key, {
        data: res,
        cachedAt: Date.now(),
      })
      return res
    })
    .finally(() => {
      inFlightAnalyticsRequests.delete(key)
    })

  inFlightAnalyticsRequests.set(key, requestPromise)
  return requestPromise
}

function useMonthlyChartData(
  selectedMonth: string,
  branchId: string,
  token: string | null,
) {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [reloadTick, setReloadTick] = useState(0)

  const reload = useCallback(() => {
    setReloadTick((t) => t + 1)
  }, [])

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }

    let cancelled = false

    const fetchMonth = async () => {
      try {
        setLoading(true)
        setError("")

        const res = await fetchMonthlyAnalyticsCached(
          selectedMonth,
          branchId,
          token,
        )

        if (!cancelled) {
          setData(res)
        }
      } catch (err) {
        console.error("Monthly chart fetch error:", err)
        if (!cancelled) {
          setData(null)
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load monthly chart data",
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchMonth()

    return () => {
      cancelled = true
    }
  }, [selectedMonth, branchId, token, reloadTick])

  return { data, loading, error, reload }
}

function Dashboard() {
  const navigate =
    useNavigate()

  const { theme } = useTheme()
  const isDark = theme === "dark"

  const user = useMemo(
    () => getStoredUser(),
    [],
  )

  const token =
    localStorage.getItem(
      "saadhana_token",
    )

  const [branches, setBranches] = useState<Branch[]>([])

  const [selectedBranchRaw, setSelectedBranchRaw] = useState<string>(() => {
    return localStorage.getItem("saadhana_selected_branch") || "ALL"
  })

  // Load branches dynamically from the backend
  useEffect(() => {
    let isMounted = true

    const loadBranchList = async () => {
      try {
        const res = await branchesApi.getAll()
        if (isMounted && res.success && Array.isArray(res.branches)) {
          setBranches(res.branches)
        }
      } catch (err) {
        console.error("Dashboard branch list load error:", err)
      }
    }

    loadBranchList()
    return () => {
      isMounted = false
    }
  }, [])

  // Listen for branch selection changes in ClinicLayout or other tabs
  useEffect(() => {
    const handleBranchChange = () => {
      setSelectedBranchRaw(
        localStorage.getItem("saadhana_selected_branch") || "ALL",
      )
    }

    window.addEventListener("saadhana_branch_changed", handleBranchChange)
    window.addEventListener("storage", handleBranchChange)

    return () => {
      window.removeEventListener("saadhana_branch_changed", handleBranchChange)
      window.removeEventListener("storage", handleBranchChange)
    }
  }, [])

  const [data, setData] =
    useState<DashboardData | null>(
      null,
    )

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState("")

  const [lastUpdated, setLastUpdated] =
    useState<Date | null>(null)

  // Independent month states for each of the 3 charts
  const [patientMonth, setPatientMonth] = useState<string>(() =>
    getClinicCurrentMonth(),
  )
  const [revenueMonth, setRevenueMonth] = useState<string>(() =>
    getClinicCurrentMonth(),
  )
  const [treatmentMonth, setTreatmentMonth] = useState<string>(() =>
    getClinicCurrentMonth(),
  )

  const branchId = useMemo(() => {
    return getSelectedBranchId()
  }, [user, selectedBranchRaw, branches])

  const branchName = useMemo(() => {
    return getBranchName(user, branches)
  }, [user, selectedBranchRaw, branches])

  const roleName =
    getRoleName(user)

  const patientChart = useMonthlyChartData(patientMonth, branchId, token)
  const revenueChart = useMonthlyChartData(revenueMonth, branchId, token)
  const treatmentChart = useMonthlyChartData(treatmentMonth, branchId, token)

  const maxAllowedMonth = useMemo(() => {
    return (
      patientChart.data?.currentMonth ||
      revenueChart.data?.currentMonth ||
      treatmentChart.data?.currentMonth ||
      getClinicCurrentMonth()
    )
  }, [
    patientChart.data?.currentMonth,
    revenueChart.data?.currentMonth,
    treatmentChart.data?.currentMonth,
  ])

  const chartsLoading =
    patientChart.loading || revenueChart.loading || treatmentChart.loading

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
            getClinicTodayString()

          const result =
            await dashboardApi.getSummary(
              today,
              branchId || undefined,
            )

          setData(result as any)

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

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const refreshDashboard =
    async () => {
      clearMonthlyAnalyticsCache()
      patientChart.reload()
      revenueChart.reload()
      treatmentChart.reload()
      await loadDashboard()
    }

  const summary =
    data?.summary

  const visits =
    data?.visits || []

  const opRecords =
    (data as any)?.opRecords || []

  const combinedActivity = useMemo(() => {
    const items: {
      id: string
      type: "VISIT" | "NEW_OP"
      patientName: string
      patientNumber: string
      detail: string
      amount: number
      time: string
      timestamp: number
    }[] = []

    visits.forEach((v) => {
      const timeStr = v.visitDate
        ? formatClinicTime(v.visitDate)
        : ""
      items.push({
        id: `visit-${v.id}`,
        type: "VISIT",
        patientName: v.patient.name,
        patientNumber: v.patient.patientNumber,
        detail: v.treatments || "Physiotherapy Treatment",
        amount: Number(v.amount || 0),
        time: timeStr,
        timestamp: new Date(v.visitDate).getTime() || 0,
      })
    })

    opRecords.forEach((op: any) => {
      const dateObj = op.createdAt
        ? new Date(op.createdAt)
        : new Date(op.opDate)
      const timeStr = op.createdAt
        ? formatClinicTime(dateObj)
        : "Consultation"
      items.push({
        id: `op-${op.id}`,
        type: "NEW_OP",
        patientName: op.patient.name,
        patientNumber: op.patient.patientNumber,
        detail: op.problem || "Initial OP Consultation",
        amount: Number(op.amount || 0),
        time: timeStr,
        timestamp: dateObj.getTime() || 0,
      })
    })

    items.sort((a, b) => b.timestamp - a.timestamp)
    return items.slice(0, 6)
  }, [visits, opRecords])

  const todayRevenue =
    Number(
      summary?.totalRevenue || 0,
    )

  const patientTrend: TrendPoint[] = useMemo(() => {
    const rows = patientChart.data?.dailyStats
    if (!Array.isArray(rows)) return []
    return rows.map((item) => ({
      date: item.date,
      label: formatChartDate(item.date),
      patients: item.patients,
      revenue: Number(item.revenue || 0),
    }))
  }, [patientChart.data])

  const revenueTrend: TrendPoint[] = useMemo(() => {
    const rows = revenueChart.data?.dailyStats
    if (!Array.isArray(rows)) return []
    return rows.map((item) => ({
      date: item.date,
      label: formatChartDate(item.date),
      patients: item.patients,
      revenue: Number(item.revenue || 0),
    }))
  }, [revenueChart.data])

  const treatmentStats: TreatmentPoint[] = useMemo(() => {
    const rows = treatmentChart.data?.treatmentStats
    if (!Array.isArray(rows)) return []
    return rows
  }, [treatmentChart.data])

  const totalPatientMonthCount = useMemo(
    () =>
      patientTrend.reduce(
        (total, item) => total + item.patients,
        0,
      ),
    [patientTrend],
  )

  const totalRevenueMonthAmount = useMemo(
    () =>
      revenueTrend.reduce(
        (total, item) => total + item.revenue,
        0,
      ),
    [revenueTrend],
  )

  const totalTreatmentSelections = useMemo(
    () =>
      treatmentStats.reduce(
        (total, item) => total + item.count,
        0,
      ),
    [treatmentStats],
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
          description={
            loading
              ? "OP + visit revenue"
              : `₹${Number(summary?.treatmentRevenue || 0).toFixed(2)} visits + ₹${Number(summary?.opRevenue || 0).toFixed(2)} OP`
          }
          icon={IndianRupee}
          iconClass="bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400"
        />

      </section>

      {/* ===================================================== */}
      {/* MONTHLY ANALYTICS */}
      {/* ===================================================== */}

      <section className="grid gap-6 xl:grid-cols-2">

        {/* PATIENT ACTIVITY */}

        <DashboardCard
          title="Patient Activity"
          description={`Daily patient visits and OP consultations for ${formatMonthLabel(patientMonth)}.`}
          icon={TrendingUp}
          action={
            <MonthNavigator
              chartName="Patient Activity"
              selectedMonth={patientMonth}
              earliestMonth={patientChart.data?.earliestMonth ?? null}
              maxMonth={maxAllowedMonth}
              loading={patientChart.loading}
              onPrev={() =>
                setPatientMonth((prev) => shiftMonth(prev, -1))
              }
              onNext={() =>
                setPatientMonth((prev) => {
                  const next = shiftMonth(prev, 1)
                  return next <= maxAllowedMonth ? next : prev
                })
              }
            />
          }
        >

          {patientChart.loading ? (
            <ChartLoading />
          ) : patientChart.error ? (
            <ChartEmpty
              message="Unable to load Patient Activity"
              description={patientChart.error}
            />
          ) : patientTrend.length === 0 ? (
            <ChartEmpty
              message={`No historical visit data available for ${formatMonthLabel(patientMonth)}.`}
            />
          ) : (
            <div className="w-full overflow-x-auto pb-2">
              <div
                style={{
                  minWidth: `${Math.max(760, patientTrend.length * 36)}px`,
                  height: 280,
                }}
              >
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <AreaChart
                    data={patientTrend}
                    margin={{
                      top: 10,
                      right: 12,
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
                      stroke={isDark ? "#1e293b" : "#e2e8f0"}
                    />

                    <XAxis
                      dataKey="label"
                      interval={0}
                      tick={{
                        fontSize: 11,
                        fill: isDark ? "#94a3b8" : "#64748b",
                      }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      allowDecimals={false}
                      tick={{
                        fontSize: 12,
                        fill: isDark ? "#94a3b8" : "#64748b",
                      }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: isDark
                          ? "1px solid #334155"
                          : "1px solid #e2e8f0",
                        background: isDark ? "#0f172a" : "#ffffff",
                        color: isDark ? "#f8fafc" : "#0f172a",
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
            </div>
          )}

          {!patientChart.loading &&
            !patientChart.error &&
            patientTrend.length > 0 && (
              <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="flex flex-wrap items-end gap-6">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatShortMonthLabel(patientMonth)} unique patients
                    </p>

                    <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                      {patientChart.data?.summary?.totalPatients ??
                        totalPatientMonthCount}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Total patient-days
                    </p>

                    <p className="mt-1 text-lg font-bold text-slate-700 dark:text-slate-200">
                      {totalPatientMonthCount}
                    </p>
                  </div>
                </div>

                {patientChart.data?.summary && (
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    {patientChart.data.summary.totalVisits} visits •{" "}
                    {patientChart.data.summary.totalOP} new OP
                  </p>
                )}
              </div>
            )}

        </DashboardCard>

        {/* REVENUE */}

        <DashboardCard
          title="Revenue Trend"
          description={`Daily recorded billing (visits + OP) for ${formatMonthLabel(revenueMonth)}.`}
          icon={IndianRupee}
          action={
            <MonthNavigator
              chartName="Revenue Trend"
              selectedMonth={revenueMonth}
              earliestMonth={revenueChart.data?.earliestMonth ?? null}
              maxMonth={maxAllowedMonth}
              loading={revenueChart.loading}
              onPrev={() =>
                setRevenueMonth((prev) => shiftMonth(prev, -1))
              }
              onNext={() =>
                setRevenueMonth((prev) => {
                  const next = shiftMonth(prev, 1)
                  return next <= maxAllowedMonth ? next : prev
                })
              }
            />
          }
        >

          {revenueChart.loading ? (
            <ChartLoading />
          ) : revenueChart.error ? (
            <ChartEmpty
              message="Unable to load Revenue Trend"
              description={revenueChart.error}
            />
          ) : revenueTrend.length === 0 ? (
            <ChartEmpty
              message={`No historical billing data available for ${formatMonthLabel(revenueMonth)}.`}
            />
          ) : (
            <div className="w-full overflow-x-auto pb-2">
              <div
                style={{
                  minWidth: `${Math.max(760, revenueTrend.length * 36)}px`,
                  height: 280,
                }}
              >
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <AreaChart
                    data={revenueTrend}
                    margin={{
                      top: 10,
                      right: 12,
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
                      stroke={isDark ? "#1e293b" : "#e2e8f0"}
                    />

                    <XAxis
                      dataKey="label"
                      interval={0}
                      tick={{
                        fontSize: 11,
                        fill: isDark ? "#94a3b8" : "#64748b",
                      }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      tick={{
                        fontSize: 12,
                        fill: isDark ? "#94a3b8" : "#64748b",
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
                        border: isDark
                          ? "1px solid #334155"
                          : "1px solid #e2e8f0",
                        background: isDark ? "#0f172a" : "#ffffff",
                        color: isDark ? "#f8fafc" : "#0f172a",
                      }}
                      formatter={(
                        value,
                      ) => [
                        `₹${Number(
                          value,
                        ).toFixed(2)}`,
                        "Recorded billing",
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
            </div>
          )}

          {!revenueChart.loading &&
            !revenueChart.error &&
            revenueTrend.length > 0 && (
              <div className="mt-4 flex flex-wrap items-end justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatShortMonthLabel(revenueMonth)} recorded billing
                  </p>

                  <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    ₹
                    {totalRevenueMonthAmount.toFixed(
                      2,
                    )}
                  </p>
                </div>

                {revenueChart.data?.summary && (
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    ₹{Number(revenueChart.data.summary.treatmentRevenue || 0).toFixed(2)} visits +{" "}
                    ₹{Number(revenueChart.data.summary.opRevenue || 0).toFixed(2)} OP
                  </p>
                )}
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
          description={`Treatment selections recorded in ${formatMonthLabel(treatmentMonth)}.`}
          icon={Activity}
          action={
            <MonthNavigator
              chartName="Treatment Usage"
              selectedMonth={treatmentMonth}
              earliestMonth={treatmentChart.data?.earliestMonth ?? null}
              maxMonth={maxAllowedMonth}
              loading={treatmentChart.loading}
              onPrev={() =>
                setTreatmentMonth((prev) => shiftMonth(prev, -1))
              }
              onNext={() =>
                setTreatmentMonth((prev) => {
                  const next = shiftMonth(prev, 1)
                  return next <= maxAllowedMonth ? next : prev
                })
              }
            />
          }
        >

          {treatmentChart.loading ? (
            <ChartLoading />
          ) : treatmentChart.error ? (
            <ChartEmpty
              message="Unable to load Treatment Usage"
              description={treatmentChart.error}
            />
          ) : treatmentStats.length === 0 ? (
            <ChartEmpty
              message={`No treatment records in ${formatMonthLabel(treatmentMonth)}.`}
            />
          ) : (
            <div className="max-h-[340px] w-full overflow-x-auto overflow-y-auto pb-2">
              <div
                style={{
                  minWidth: 360,
                  height: Math.max(280, treatmentStats.length * 38),
                }}
              >
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <BarChart
                    data={treatmentStats}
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
                      stroke={isDark ? "#1e293b" : "#e2e8f0"}
                    />

                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{
                        fontSize: 12,
                        fill: isDark ? "#94a3b8" : "#64748b",
                      }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      tick={{
                        fontSize: 11,
                        fill: isDark ? "#94a3b8" : "#64748b",
                      }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: isDark
                          ? "1px solid #334155"
                          : "1px solid #e2e8f0",
                        background: isDark ? "#0f172a" : "#ffffff",
                        color: isDark ? "#f8fafc" : "#0f172a",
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
            </div>
          )}

          {!treatmentChart.loading &&
            !treatmentChart.error &&
            treatmentStats.length > 0 && (
              <div className="mt-4 flex flex-wrap items-end justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatShortMonthLabel(treatmentMonth)} treatment selections
                  </p>

                  <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {totalTreatmentSelections}
                  </p>
                </div>

                <p className="text-xs text-slate-400 dark:text-slate-500">
                  {treatmentStats.length} active modalities
                </p>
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
                            {formatClinicTime(visit.visitDate)}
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

          {combinedActivity.length === 0 ? (
            <ChartEmpty
              message="No activity yet"
              description="Patient visits and OP consultations will appear here as records are added."
            />
          ) : (
            <div className="space-y-4">

              {combinedActivity.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                >

                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      item.type === "NEW_OP"
                        ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
                        : "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400"
                    }`}
                  >
                    {item.type === "NEW_OP" ? (
                      <UserPlus size={18} />
                    ) : (
                      <Activity size={18} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">

                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {item.patientName}
                      </p>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          item.type === "NEW_OP"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                            : "bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300"
                        }`}
                      >
                        {item.type === "NEW_OP" ? "New OP Consult" : "Visit"}
                      </span>
                    </div>

                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {item.patientNumber} • {item.detail}
                    </p>

                  </div>

                  <div className="shrink-0 text-right">

                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      ₹{item.amount.toFixed(0)}
                    </p>

                    <p className="text-[10px] text-slate-400">
                      {item.time || "recorded"}
                    </p>

                  </div>

                </div>
              ))}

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

function MonthNavigator({
  chartName,
  selectedMonth,
  earliestMonth,
  maxMonth,
  loading,
  onPrev,
  onNext,
}: {
  chartName: string
  selectedMonth: string
  earliestMonth: string | null
  maxMonth: string
  loading: boolean
  onPrev: () => void
  onNext: () => void
}) {
  const isAtFutureLimit = selectedMonth >= maxMonth
  const isAtEarliestLimit =
    earliestMonth === null || selectedMonth <= earliestMonth

  return (
    <div
      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800/70"
      role="group"
      aria-label={`${chartName} month navigation`}
    >
      <button
        type="button"
        onClick={onPrev}
        disabled={loading || isAtEarliestLimit}
        aria-label={`Previous month for ${chartName}`}
        title={
          earliestMonth
            ? isAtEarliestLimit
              ? `Earliest available month (${formatShortMonthLabel(earliestMonth)})`
              : `Previous month (${formatShortMonthLabel(shiftMonth(selectedMonth, -1))})`
            : "No earlier records available"
        }
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition hover:bg-white hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-blue-400"
      >
        <ChevronLeft size={16} />
      </button>

      <span className="min-w-[92px] px-1.5 text-center text-xs font-semibold text-slate-700 dark:text-slate-200">
        {formatShortMonthLabel(selectedMonth)}
      </span>

      <button
        type="button"
        onClick={onNext}
        disabled={loading || isAtFutureLimit}
        aria-label={`Next month for ${chartName}`}
        title={
          isAtFutureLimit
            ? "Cannot navigate to future months"
            : `Next month (${formatShortMonthLabel(shiftMonth(selectedMonth, 1))})`
        }
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition hover:bg-white hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-blue-400"
      >
        <ChevronRight size={16} />
      </button>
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

      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">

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