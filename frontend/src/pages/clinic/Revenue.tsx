import { useEffect, useMemo, useState } from "react"
import {
  AlertCircle,
  Building2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Info,
  RefreshCw,
  Search,
  Stethoscope,
  TrendingUp,
  UserRound,
  Wallet,
  X,
} from "lucide-react"
import {
  getCachedBranches,
  getSelectedBranchId,
  getStoredUser,
  revenueApi,
  type Branch,
  type RevenueLedgerResponse,
  type RevenueTransactionItem,
} from "../../lib/api"

type LedgerCategory = "ALL" | "TREATMENT" | "OP"

function formatDateTime(isoString: string): string {
  if (!isoString) return "—"
  try {
    const d = new Date(isoString)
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

export default function Revenue() {
  const [data, setData] = useState<RevenueLedgerResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Auth & Branch Context
  const [user, setUser] = useState<any>(() => getStoredUser())
  const [branches, setBranches] = useState<Branch[]>(() => getCachedBranches())

  // Filters State
  const [category, setCategory] = useState<LedgerCategory>("ALL")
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
  const [selectedTx, setSelectedTx] = useState<RevenueTransactionItem | null>(null)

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

  // Fetch Revenue Ledger
  const fetchLedger = async () => {
    setLoading(true)
    setError(null)
    try {
      const branchParam =
        isMasterDoctor && selectedBranchId !== "ALL"
          ? selectedBranchId
          : undefined

      const response = await revenueApi.getLedger({
        page,
        limit,
        from: fromDate || undefined,
        to: toDate || undefined,
        branchId: branchParam,
        category,
        search: debouncedSearch || undefined,
      })

      if (response && response.success) {
        setData(response)
      } else {
        setError("Failed to retrieve revenue ledger.")
      }
    } catch (err: any) {
      console.error("Error fetching revenue ledger:", err)
      setError(
        err?.message ||
          "Could not load revenue ledger. Please check network connectivity or try again.",
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLedger()
  }, [page, limit, fromDate, toDate, selectedBranchId, category, debouncedSearch])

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
    setCategory("ALL")
    if (isMasterDoctor) {
      setSelectedBranchId("ALL")
    }
    setPage(1)
  }

  const hasActiveFilters = Boolean(
    debouncedSearch ||
      fromDate ||
      toDate ||
      category !== "ALL" ||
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

  const transactions = data?.transactions || []
  const summary = data?.summary
  const pagination = data?.pagination

  return (
    <div className="space-y-6">
      {/* 1. PAGE HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Revenue Center & Billing Ledger
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                Chronological transaction journal for OP consultations and treatment procedures.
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
            onClick={fetchLedger}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Refresh Ledger"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-emerald-600" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 2. KPI SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
        {/* Card 1: Gross Recorded Revenue */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Recorded Billing Revenue</span>
            <Wallet className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {summary ? formatCurrency(summary.totalRecordedBillingRevenue) : (loading ? "—" : "₹0")}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {summary ? `${summary.totalTransactions} total transactions` : "Across filtered dataset"}
          </p>
        </div>

        {/* Card 2: Treatment Revenue */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Treatment Procedures</span>
            <Stethoscope className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {summary ? formatCurrency(summary.totalTreatmentRevenue) : (loading ? "—" : "₹0")}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {summary ? `${summary.treatmentTransactionCount} procedure visits` : "Therapy modalities"}
          </p>
        </div>

        {/* Card 3: OP Consultation Revenue */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">OP Consultations</span>
            <UserRound className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {summary ? formatCurrency(summary.totalOPRevenue) : (loading ? "—" : "₹0")}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {summary ? `${summary.opTransactionCount} outpatient visits` : "Initial doctor consults"}
          </p>
        </div>

        {/* Card 4: Average Ticket Size */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Avg Ticket Size</span>
            <TrendingUp className="h-4 w-4 text-purple-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {summary ? formatCurrency(summary.averageRecordedTicketSize) : (loading ? "—" : "₹0")}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Average billing per entry
          </p>
        </div>
      </div>

      {/* 3. AUDIT & FINANCIAL ADVISORY BANNER */}
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3.5 text-xs text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <div className="leading-relaxed">
          <span className="font-semibold">Recorded Billing Notice:</span> Ledger amounts represent clinic consultation and treatment charges recorded at point of service. They reflect billed amounts and do not represent verified cash deposits or third-party bank settlement reconciliation.
        </div>
      </div>

      {/* 4. FILTER TOOLBAR */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3">
          {/* Top Row: Category Tabs & Search */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Category Segmented Buttons */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setCategory("ALL")
                  setPage(1)
                }}
                className={`rounded-lg px-3 py-1.5 transition ${
                  category === "ALL"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                All Billing ({summary ? summary.totalTransactions : "…"})
              </button>

              <button
                type="button"
                onClick={() => {
                  setCategory("TREATMENT")
                  setPage(1)
                }}
                className={`rounded-lg px-3 py-1.5 transition ${
                  category === "TREATMENT"
                    ? "bg-white text-blue-600 shadow-sm dark:bg-slate-900 dark:text-blue-400"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                Treatments ({summary ? summary.treatmentTransactionCount : "…"})
              </button>

              <button
                type="button"
                onClick={() => {
                  setCategory("OP")
                  setPage(1)
                }}
                className={`rounded-lg px-3 py-1.5 transition ${
                  category === "OP"
                    ? "bg-white text-amber-600 shadow-sm dark:bg-slate-900 dark:text-amber-400"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                OP Consultations ({summary ? summary.opTransactionCount : "…"})
              </button>
            </div>

            {/* Search Input */}
            <div className="relative min-w-[260px] flex-1 lg:max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search patient, number, phone, problem or treatment..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-9 pr-8 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-emerald-950"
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
          </div>

          {/* Bottom Row: Date Inputs, Presets & Branch Selector */}
          <div className="flex flex-col gap-3 pt-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              {/* Presets */}
              <div className="flex flex-wrap items-center gap-1 text-xs">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Dates:
                </span>
                <button
                  type="button"
                  onClick={() => applyPreset("today")}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    fromDate === getTodayString() && toDate === getTodayString()
                      ? "bg-emerald-600 text-white"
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
                      ? "bg-emerald-600 text-white"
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
                      ? "bg-emerald-600 text-white"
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
                      ? "bg-emerald-600 text-white"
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
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  }`}
                >
                  All Time
                </button>
              </div>

              {/* Date pickers */}
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(e.target.value)
                    setPage(1)
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <span className="text-slate-400">to</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => {
                    setToDate(e.target.value)
                    setPage(1)
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
            onClick={fetchLedger}
            className="rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white transition hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* 6. REVENUE LEDGER TABLE */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 text-slate-400">
            <RefreshCw className="h-8 w-8 animate-spin text-emerald-600" />
            <p className="mt-3 text-xs font-medium text-slate-600 dark:text-slate-300">
              Loading revenue ledger...
            </p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
              <FileSpreadsheet className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
              No Ledger Transactions Found
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              {hasActiveFilters
                ? "No billing transactions match your active filters. Try broadening your criteria."
                : "No OP consultations or patient treatment procedures have been recorded yet."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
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
                  <th className="px-4 py-3">Date & Time</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Branch</th>
                  <th className="px-4 py-3">Description & Clinical Details</th>
                  <th className="px-4 py-3 text-right">Recorded Amount</th>
                  <th className="px-4 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {transactions.map((tx) => {
                  const isTreatment = tx.type === "TREATMENT_PROCEDURE"
                  return (
                    <tr
                      key={tx.id}
                      className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                    >
                      {/* Date & Time */}
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {formatDateTime(tx.transactionDate)}
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">
                          {tx.id}
                        </span>
                      </td>

                      {/* Category Badge */}
                      <td className="whitespace-nowrap px-4 py-3">
                        {isTreatment ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
                            <Stethoscope className="h-3 w-3" />
                            <span>Treatment</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                            <UserRound className="h-3 w-3" />
                            <span>OP Consult</span>
                          </span>
                        )}
                      </td>

                      {/* Patient */}
                      <td className="px-4 py-3">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {tx.patient.name}
                            </span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {tx.patient.patientNumber}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {tx.patient.phone} • {tx.patient.place || "—"}
                          </span>
                        </div>
                      </td>

                      {/* Branch */}
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          <Building2 className="h-3 w-3 text-slate-500" />
                          <span>{tx.branch.name}</span>
                        </div>
                      </td>

                      {/* Description & Clinical Details */}
                      <td className="px-4 py-3">
                        {isTreatment ? (
                          <div>
                            <div className="flex max-w-xs flex-wrap gap-1">
                              {tx.details.treatments ? (
                                tx.details.treatments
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
                                <span className="text-slate-400">Treatment Session</span>
                              )}
                            </div>
                            {tx.details.notes && (
                              <p className="mt-1 line-clamp-1 max-w-xs text-[10px] italic text-slate-400">
                                Note: {tx.details.notes}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div>
                            <p className="line-clamp-1 font-medium text-slate-800 dark:text-slate-200">
                              {tx.details.problem || "Outpatient Clinical Consultation"}
                            </p>
                            {tx.details.doctorReferral && (
                              <p className="text-[10px] text-slate-400">
                                Ref: Dr. {tx.details.doctorReferral}
                              </p>
                            )}
                            {tx.details.notes && (
                              <p className="line-clamp-1 text-[10px] italic text-slate-400">
                                Note: {tx.details.notes}
                              </p>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Recorded Amount */}
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <span
                          className={`font-bold ${
                            isTreatment
                              ? "text-blue-700 dark:text-blue-400"
                              : "text-amber-700 dark:text-amber-400"
                          }`}
                        >
                          {formatCurrency(tx.recordedAmount)}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="whitespace-nowrap px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedTx(tx)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-emerald-400"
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
                    pagination.totalTransactions,
                  )}
                </strong>{" "}
                to{" "}
                <strong className="text-slate-800 dark:text-slate-200">
                  {Math.min(
                    pagination.page * pagination.limit,
                    pagination.totalTransactions,
                  )}
                </strong>{" "}
                of{" "}
                <strong className="text-slate-800 dark:text-slate-200">
                  {pagination.totalTransactions}
                </strong>{" "}
                transactions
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

      {/* 8. LEDGER DETAIL MODAL */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    selectedTx.type === "TREATMENT_PROCEDURE"
                      ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                      : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                  }`}
                >
                  {selectedTx.type === "TREATMENT_PROCEDURE" ? (
                    <Stethoscope className="h-3.5 w-3.5" />
                  ) : (
                    <UserRound className="h-3.5 w-3.5" />
                  )}
                  <span>{selectedTx.categoryLabel}</span>
                </div>
                <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                  {selectedTx.patient.name} ({selectedTx.patient.patientNumber})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Recorded on {formatDateTime(selectedTx.transactionDate)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="space-y-4 py-4 text-xs">
              {/* Ledger Identifiers */}
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-[11px] dark:bg-slate-800/60">
                <span className="font-mono text-slate-500">
                  Ledger ID: <strong>{selectedTx.id}</strong>
                </span>
                <span className="font-mono text-slate-400">
                  Ref: {selectedTx.sourceId}
                </span>
              </div>

              {/* Patient & Facility Grid */}
              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
                <div>
                  <span className="text-[11px] font-medium text-slate-400">
                    Patient Info
                  </span>
                  <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                    {selectedTx.patient.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {selectedTx.patient.age}y • {selectedTx.patient.gender}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Phone: {selectedTx.patient.phone}
                  </p>
                  {selectedTx.patient.place && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Place: {selectedTx.patient.place}
                    </p>
                  )}
                </div>

                <div>
                  <span className="text-[11px] font-medium text-slate-400">
                    Clinic Facility
                  </span>
                  <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                    {selectedTx.branch.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Branch Code: {selectedTx.branch.branchCode}
                  </p>
                  <p className="mt-2 text-[11px] font-medium text-slate-400">
                    Recorded Amount
                  </p>
                  <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(selectedTx.recordedAmount)}
                  </p>
                </div>
              </div>

              {/* Category-Specific Clinical Details */}
              {selectedTx.type === "TREATMENT_PROCEDURE" ? (
                <div>
                  <h4 className="mb-1 font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Treatment Modalities
                  </h4>
                  <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {selectedTx.details.treatments || "No treatment details specified"}
                    </p>
                    {selectedTx.details.notes && (
                      <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-300">
                        <strong>Clinical Notes:</strong> {selectedTx.details.notes}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <h4 className="mb-1 font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    OP Consultation Details
                  </h4>
                  <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      Chief Complaint / Diagnosis:
                    </p>
                    <p className="mt-0.5 text-slate-700 dark:text-slate-300">
                      {selectedTx.details.problem || "Outpatient Clinical Consultation"}
                    </p>
                    {selectedTx.details.doctorReferral && (
                      <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <strong>Doctor Referral:</strong> Dr. {selectedTx.details.doctorReferral}
                      </p>
                    )}
                    {selectedTx.details.notes && (
                      <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-300">
                        <strong>Clinical Notes:</strong> {selectedTx.details.notes}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="mt-4 flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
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
