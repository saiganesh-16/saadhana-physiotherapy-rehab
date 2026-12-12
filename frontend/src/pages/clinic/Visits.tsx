import { useEffect, useMemo, useState } from "react"
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  IndianRupee,
  Info,
  RefreshCw,
  Search,
  TrendingUp,
  X,
} from "lucide-react"
import {
  getCachedBranches,
  getSelectedBranchId,
  getStoredUser,
  visitsApi,
  type Branch,
  type GlobalVisitItem,
  type GlobalVisitsResponse,
} from "../../lib/api"

function formatVisitDate(isoString: string): string {
  if (!isoString) return "—"
  try {
    // If it's a date-only string or ISO string, extract YYYY-MM-DD directly to prevent timezone date shifts
    if (typeof isoString === "string" && /^\d{4}-\d{2}-\d{2}/.test(isoString)) {
      const [year, month, day] = isoString.slice(0, 10).split("-").map(Number)
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
      const pad = (n: number) => String(n).padStart(2, "0")
      if (year && month >= 1 && month <= 12 && day) {
        return `${pad(day)} ${months[month - 1]} ${year}`
      }
    }
    const d = new Date(isoString)
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  } catch {
    return isoString
  }
}

function formatTimeOnly(isoString?: string): string {
  if (!isoString) return ""
  try {
    const d = new Date(isoString)
    if (isNaN(d.getTime())) return ""
    return d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
  } catch {
    return ""
  }
}

function formatDateTime(isoString?: string): string {
  if (!isoString) return "—"
  try {
    const d = new Date(isoString)
    if (isNaN(d.getTime())) return isoString
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
  } catch {
    return isoString
  }
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount)
}

function getTodayString(): string {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function getYesterdayString(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function getSevenDaysAgoString(): string {
  const d = new Date()
  d.setDate(d.getDate() - 6)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function getMonthStartString(): string {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")
  return `${year}-${month}-01`
}

export default function Visits() {
  const [data, setData] = useState<GlobalVisitsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Auth & Branch Context
  const [user, setUser] = useState<any>(() => getStoredUser())
  const [branches, setBranches] = useState<Branch[]>(() => getCachedBranches())

  // Filters State
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [fromDate, setFromDate] = useState("")
  const [toDate, setToDate] = useState("")
  const [selectedBranchId, setSelectedBranchId] = useState<string>(() => {
    return getSelectedBranchId() || "ALL"
  })

  // Pagination State
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)

  // Detail Modal State
  const [selectedVisit, setSelectedVisit] = useState<GlobalVisitItem | null>(null)

  const isMasterDoctor = user?.role === "MASTER_DOCTOR"

  // Listen for global branch changes
  useEffect(() => {
    const handleBranchChange = () => {
      const updatedUser = getStoredUser()
      setUser(updatedUser)
      setBranches(getCachedBranches())
      const globalBranch = getSelectedBranchId()
      setSelectedBranchId(globalBranch || "ALL")
      setPage(1)
    }

    window.addEventListener("saadhana_branch_changed", handleBranchChange)
    window.addEventListener("storage", handleBranchChange)
    return () => {
      window.removeEventListener("saadhana_branch_changed", handleBranchChange)
      window.removeEventListener("storage", handleBranchChange)
    }
  }, [])

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  // Fetch Visits
  const fetchVisits = async () => {
    setLoading(true)
    setError(null)
    try {
      const branchParam =
        isMasterDoctor && selectedBranchId !== "ALL"
          ? selectedBranchId
          : undefined

      const response = await visitsApi.getAll({
        page,
        limit,
        from: fromDate || undefined,
        to: toDate || undefined,
        branchId: branchParam,
        search: debouncedSearch || undefined,
      })

      if (response && response.success) {
        setData(response)
      } else {
        setError("Failed to retrieve visits history.")
      }
    } catch (err: any) {
      console.error("Error fetching global visits:", err)
      setError(
        err?.message ||
          "Could not load visits. Please check network connectivity or try again.",
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchVisits()
  }, [page, limit, fromDate, toDate, selectedBranchId, debouncedSearch])

  // Presets
  const applyPreset = (preset: "today" | "yesterday" | "last7" | "thisMonth" | "all") => {
    setPage(1)
    if (preset === "today") {
      const today = getTodayString()
      setFromDate(today)
      setToDate(today)
    } else if (preset === "yesterday") {
      const yest = getYesterdayString()
      setFromDate(yest)
      setToDate(yest)
    } else if (preset === "last7") {
      setFromDate(getSevenDaysAgoString())
      setToDate(getTodayString())
    } else if (preset === "thisMonth") {
      setFromDate(getMonthStartString())
      setToDate(getTodayString())
    } else {
      setFromDate("")
      setToDate("")
    }
  }

  const clearAllFilters = () => {
    setSearch("")
    setDebouncedSearch("")
    setFromDate("")
    setToDate("")
    if (isMasterDoctor) {
      setSelectedBranchId("ALL")
    }
    setPage(1)
  }

  const hasActiveFilters = Boolean(
    debouncedSearch ||
      fromDate ||
      toDate ||
      (isMasterDoctor && selectedBranchId !== "ALL"),
  )

  // Active Branch Display
  const currentBranchLabel = useMemo(() => {
    if (!isMasterDoctor) {
      return user?.branch?.name || "Assigned Branch"
    }
    if (selectedBranchId === "ALL") return "All Branches"
    const match = branches.find((b) => b.id === selectedBranchId)
    return match ? match.name : "All Branches"
  }, [isMasterDoctor, user, selectedBranchId, branches])

  const visits = data?.visits || []
  const summary = data?.summary
  const pagination = data?.pagination

  return (
    <div className="space-y-6">
      {/* 1. PAGE HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Global Visits History
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                Comprehensive record of patient treatment sessions and modality procedures.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <Building2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            <span>Scope: {currentBranchLabel}</span>
          </div>

          <button
            type="button"
            onClick={fetchVisits}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Refresh Visits"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-blue-600" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 2. KPI SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {/* Card 1: Total Visits */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Total Matching Visits</span>
            <Activity className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {summary?.totalVisits ?? (loading ? "—" : 0)}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Complete dataset across active filters
          </p>
        </div>

        {/* Card 2: Total Recorded Treatment Billing */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Recorded Treatment Billing</span>
            <IndianRupee className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {summary ? formatCurrency(summary.totalRecordedAmount) : (loading ? "—" : "₹0")}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {summary?.financialLabel || "Recorded Billing Amount"}
          </p>
        </div>

        {/* Card 3: Average Billing per Visit */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Avg Billing per Visit</span>
            <TrendingUp className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {summary ? formatCurrency(summary.averageAmountPerVisit) : (loading ? "—" : "₹0")}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Effective revenue yield per session
          </p>
        </div>
      </div>

      {/* 3. AUDIT & FINANCIAL ADVISORY BANNER */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-3.5 text-xs text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <div className="leading-relaxed">
          <span className="font-semibold">Recorded Billing Notice:</span> Figures displayed represent clinical procedure charges logged at point-of-care. They reflect recorded billing and may include price overrides, package sessions, or complimentary care before physical cash reconciliation.
        </div>
      </div>

      {/* 4. FILTER TOOLBAR */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3">
          {/* Top Row: Search & Presets */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by patient name, number (P-101), phone, or treatment modality..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-9 pr-8 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-blue-950"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Quick Date Presets */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Presets:
              </span>
              <button
                type="button"
                onClick={() => applyPreset("today")}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  fromDate === getTodayString() && toDate === getTodayString()
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => applyPreset("yesterday")}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  fromDate === getYesterdayString() && toDate === getYesterdayString()
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                Yesterday
              </button>
              <button
                type="button"
                onClick={() => applyPreset("last7")}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  fromDate === getSevenDaysAgoString() && toDate === getTodayString()
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => applyPreset("thisMonth")}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  fromDate === getMonthStartString() && toDate === getTodayString()
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                This Month
              </button>
              <button
                type="button"
                onClick={() => applyPreset("all")}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  !fromDate && !toDate
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                All Time
              </button>
            </div>
          </div>

          {/* Bottom Row: Date Inputs, Branch Filter, and Reset */}
          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              {/* From Date */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  From:
                </span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(e.target.value)
                    setPage(1)
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {/* To Date */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  To:
                </span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => {
                    setToDate(e.target.value)
                    setPage(1)
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {/* Branch Filter (Master Doctor only) */}
              {isMasterDoctor && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Branch:
                  </span>
                  <select
                    value={selectedBranchId}
                    onChange={(e) => {
                      setSelectedBranchId(e.target.value)
                      setPage(1)
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="ALL">All Network Branches</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.branchCode})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400"
              >
                <X className="h-3.5 w-3.5" />
                <span>Clear All Filters</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 5. ERROR STATE */}
      {error && (
        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchVisits}
            className="rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white transition hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* 6. VISITS TABLE */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 text-slate-400">
            <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
            <p className="mt-3 text-xs font-medium text-slate-600 dark:text-slate-300">
              Loading visit history...
            </p>
          </div>
        ) : visits.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
              <Activity className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
              No Patient Visits Found
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              {hasActiveFilters
                ? "No visits match your current search and filter criteria. Try clearing some filters."
                : "No patient visits have been logged for this branch or date range yet."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                  <th className="px-4 py-3">Visit Date & Timestamps</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Branch</th>
                  <th className="px-4 py-3">Treatments & Modalities</th>
                  <th className="px-4 py-3 text-right">Recorded Amount</th>
                  <th className="px-4 py-3">Catalog Audit</th>
                  <th className="px-4 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visits.map((v) => {
                  const hasDiscrepancy = v.priceAudit?.hasDiscrepancy
                  const isMeaningfullyUpdated =
                    Boolean(v.updatedAt && v.createdAt &&
                    Math.abs(new Date(v.updatedAt).getTime() - new Date(v.createdAt).getTime()) > 60000)

                  return (
                    <tr
                      key={v.id}
                      className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                    >
                      {/* Visit Date & Timestamps */}
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {formatVisitDate(v.visitDate)}
                        </div>
                        {v.createdAt ? (
                          <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                            Recorded at {formatTimeOnly(v.createdAt)}
                          </div>
                        ) : null}
                        {isMeaningfullyUpdated ? (
                          <div className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                            Last updated {formatDateTime(v.updatedAt)}
                          </div>
                        ) : null}
                      </td>

                      {/* Patient */}
                      <td className="px-4 py-3">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {v.patient.name}
                            </span>
                            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                              {v.patient.patientNumber}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {v.patient.age}y • {v.patient.gender} • {v.patient.phone}
                          </span>
                        </div>
                      </td>

                      {/* Branch */}
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          <Building2 className="h-3 w-3 text-slate-500" />
                          <span>{v.branch.name}</span>
                        </div>
                      </td>

                      {/* Treatments */}
                      <td className="px-4 py-3">
                        <div className="flex max-w-xs flex-wrap gap-1">
                          {v.treatments ? (
                            v.treatments
                              .split(",")
                              .map((t, idx) => (
                                <span
                                  key={idx}
                                  className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                >
                                  {t.trim()}
                                </span>
                              ))
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </div>
                        {v.notes && (
                          <p className="mt-1 line-clamp-1 max-w-xs text-[10px] italic text-slate-400">
                            Note: {v.notes}
                          </p>
                        )}
                      </td>

                      {/* Recorded Amount */}
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {formatCurrency(v.amount)}
                        </span>
                      </td>

                      {/* Catalog Audit */}
                      <td className="whitespace-nowrap px-4 py-3">
                        {hasDiscrepancy ? (
                          <div
                            className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
                            title={`Catalog Expected: ₹${v.priceAudit.expectedFromTreatments} (Diff: ₹${v.priceAudit.discrepancyAmount})`}
                          >
                            <AlertTriangle className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                            <span>
                              Mismatch (₹{v.priceAudit.expectedFromTreatments})
                            </span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                            <span>Catalog Match</span>
                          </div>
                        )}
                      </td>

                      {/* Action */}
                      <td className="whitespace-nowrap px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedVisit(v)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-blue-400"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 7. PAGINATION FOOTER */}
        {pagination && pagination.totalPages > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Showing{" "}
                <strong className="text-slate-800 dark:text-slate-200">
                  {Math.min(
                    (pagination.page - 1) * pagination.limit + 1,
                    pagination.totalVisits,
                  )}
                </strong>{" "}
                to{" "}
                <strong className="text-slate-800 dark:text-slate-200">
                  {Math.min(
                    pagination.page * pagination.limit,
                    pagination.totalVisits,
                  )}
                </strong>{" "}
                of{" "}
                <strong className="text-slate-800 dark:text-slate-200">
                  {pagination.totalVisits}
                </strong>{" "}
                visits
              </span>

              <span className="text-slate-300 dark:text-slate-700">•</span>

              <div className="flex items-center gap-1">
                <span>Per page:</span>
                <select
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value))
                    setPage(1)
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>

              <span className="px-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                Page {pagination.page} of {pagination.totalPages}
              </span>

              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={pagination.page >= pagination.totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 8. VISIT DETAIL MODAL */}
      {selectedVisit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  <Activity className="h-3.5 w-3.5" />
                  <span>Visit Details</span>
                </div>
                <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                  {selectedVisit.patient.name} ({selectedVisit.patient.patientNumber})
                </h3>
                <div className="mt-1 flex flex-col gap-0.5">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Clinical Visit Date: {formatVisitDate(selectedVisit.visitDate)}
                  </p>
                  {selectedVisit.createdAt ? (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Recorded at: {formatDateTime(selectedVisit.createdAt)}
                    </p>
                  ) : null}
                  {selectedVisit.updatedAt && selectedVisit.createdAt &&
                  Math.abs(new Date(selectedVisit.updatedAt).getTime() - new Date(selectedVisit.createdAt).getTime()) > 60000 ? (
                    <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                      Last updated: {formatDateTime(selectedVisit.updatedAt)}
                    </p>
                  ) : null}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedVisit(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="space-y-4 py-4 text-xs">
              {/* Patient & Branch Summary */}
              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
                <div>
                  <span className="text-[11px] font-medium text-slate-400">
                    Patient Profile
                  </span>
                  <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                    {selectedVisit.patient.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {selectedVisit.patient.age}y • {selectedVisit.patient.gender}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Phone: {selectedVisit.patient.phone}
                  </p>
                  {selectedVisit.patient.place && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Place: {selectedVisit.patient.place}
                    </p>
                  )}
                </div>

                <div>
                  <span className="text-[11px] font-medium text-slate-400">
                    Facility & Session
                  </span>
                  <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                    {selectedVisit.branch.name} ({selectedVisit.branch.branchCode})
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Recorded Charge:{" "}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(selectedVisit.amount)}
                    </strong>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Catalog Expected:{" "}
                    <strong>
                      {formatCurrency(
                        selectedVisit.priceAudit?.expectedFromTreatments || 0,
                      )}
                    </strong>
                  </p>
                </div>
              </div>

              {/* Price Discrepancy Alert */}
              {selectedVisit.priceAudit?.hasDiscrepancy && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="leading-relaxed">
                    <span className="font-bold">Catalog Price Discrepancy:</span> The recorded amount of {formatCurrency(selectedVisit.amount)} differs from the treatments catalog expected total of {formatCurrency(selectedVisit.priceAudit.expectedFromTreatments)} (variance of {formatCurrency(selectedVisit.priceAudit.discrepancyAmount)}). This usually indicates a custom package discount, concession, or price override.
                  </div>
                </div>
              )}

              {/* Treatment Breakdown */}
              <div>
                <h4 className="mb-2 font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Treatments Catalog Breakdown
                </h4>
                {selectedVisit.visitTreatments && selectedVisit.visitTreatments.length > 0 ? (
                  <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] font-semibold uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        <tr>
                          <th className="px-3 py-2">Treatment / Modality</th>
                          <th className="px-3 py-2 text-right">Standard Unit Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {selectedVisit.visitTreatments.map((vt) => (
                          <tr key={vt.id}>
                            <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                              {vt.treatmentName}
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">
                              {formatCurrency(vt.unitPrice)}
                            </td>
                          </tr>
                        ))}
                        <tr className="bg-slate-50/70 font-semibold dark:bg-slate-800/40">
                          <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                            Total Expected
                          </td>
                          <td className="px-3 py-2 text-right text-slate-900 dark:text-white">
                            {formatCurrency(
                              selectedVisit.priceAudit?.expectedFromTreatments || 0,
                            )}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-200 p-3 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    Treatments: {selectedVisit.treatments || "None specified"}
                  </div>
                )}
              </div>

              {/* Clinical Notes */}
              {selectedVisit.notes && (
                <div>
                  <h4 className="mb-1 font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Clinical Notes
                  </h4>
                  <div className="rounded-xl bg-slate-50 p-3 text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                    {selectedVisit.notes}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="mt-4 flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedVisit(null)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
