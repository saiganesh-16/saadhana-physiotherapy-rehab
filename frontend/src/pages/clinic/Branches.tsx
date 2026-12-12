import { useEffect, useMemo, useState } from "react"
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Power,
  RefreshCw,
  Search,
  Stethoscope,
  UserCheck,
  Users,
  X,
} from "lucide-react"
import {
  ApiError,
  branchesApi,
  type Branch,
} from "../../lib/api"

type FilterMode = "ALL" | "ACTIVE" | "INACTIVE"

export default function Branches() {
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  // Global feedback toast
  const [feedback, setFeedback] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("")
  const [filterMode, setFilterMode] = useState<FilterMode>("ALL")

  // Modal State: Create / Edit
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<"create" | "edit">("create")
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null)

  // Form Fields
  const [branchCode, setBranchCode] = useState("")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [address, setAddress] = useState("")
  const [mapUrl, setMapUrl] = useState("")
  const [openingTime, setOpeningTime] = useState("")
  const [closingTime, setClosingTime] = useState("")
  const [formError, setFormError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  // Modal State: Status Toggle (Activation / Deactivation)
  const [targetStatusBranch, setTargetStatusBranch] = useState<Branch | null>(null)
  const [submittingStatus, setSubmittingStatus] = useState(false)

  // Clear auto feedback after 5 seconds
  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 5000)
    return () => clearTimeout(timer)
  }, [feedback])

  // Fetch all branches (including inactive for Master Doctor)
  const loadBranches = async () => {
    setLoading(true)
    setError("")
    try {
      const res = await branchesApi.getAll({ includeInactive: true })
      if (res && res.success && Array.isArray(res.branches)) {
        setBranches(res.branches)
      } else {
        setError("Failed to retrieve branch directory.")
      }
    } catch (err: any) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to connect to the clinic server. Please check your network.",
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBranches()
  }, [])

  // Synchronize active branch cache across tabs and layout components
  const syncBranchCache = async (deactivatedBranchId?: string) => {
    try {
      // 1. Fetch active branches to update localStorage cache (saadhana_branches_cache)
      await branchesApi.getAll()

      // 2. If the currently selected branch was deactivated, reset selection to ALL
      if (deactivatedBranchId) {
        const currentSelected = localStorage.getItem("saadhana_selected_branch")
        if (currentSelected === deactivatedBranchId) {
          localStorage.setItem("saadhana_selected_branch", "ALL")
        }
      }

      // 3. Dispatch system-wide events to inform sidebar and selectors immediately
      window.dispatchEvent(new Event("saadhana_branch_changed"))
      window.dispatchEvent(new Event("storage"))
    } catch (err) {
      console.error("Branch cache synchronization error:", err)
    }
  }

  // Network KPI calculations
  const metrics = useMemo(() => {
    const totalFacilities = branches.length
    const activeBranches = branches.filter((b) => b.isActive).length
    const inactiveBranches = branches.filter((b) => !b.isActive).length
    const totalPatients = branches.reduce(
      (sum, b) => sum + (b._count?.registeredPatients || 0),
      0,
    )
    const totalVisits = branches.reduce(
      (sum, b) => sum + (b._count?.visits || 0),
      0,
    )
    const totalDoctors = branches.reduce(
      (sum, b) => sum + (b._count?.doctors || 0),
      0,
    )

    return {
      totalFacilities,
      activeBranches,
      inactiveBranches,
      totalPatients,
      totalVisits,
      totalDoctors,
    }
  }, [branches])

  // Filtered & Searched branches
  const filteredBranches = useMemo(() => {
    let list = branches

    if (filterMode === "ACTIVE") {
      list = list.filter((b) => b.isActive)
    } else if (filterMode === "INACTIVE") {
      list = list.filter((b) => !b.isActive)
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      list = list.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.branchCode.toLowerCase().includes(q) ||
          (b.phone && b.phone.toLowerCase().includes(q)) ||
          (b.address && b.address.toLowerCase().includes(q)),
      )
    }

    return list
  }, [branches, filterMode, searchQuery])

  // Open Create Modal
  const openCreateModal = () => {
    setModalMode("create")
    setEditingBranch(null)
    setBranchCode("")
    setName("")
    setPhone("")
    setAddress("")
    setMapUrl("")
    setOpeningTime("09:00 AM")
    setClosingTime("08:00 PM")
    setFormError("")
    setIsModalOpen(true)
  }

  // Open Edit Modal
  const openEditModal = (branch: Branch) => {
    setModalMode("edit")
    setEditingBranch(branch)
    setBranchCode(branch.branchCode)
    setName(branch.name)
    setPhone(branch.phone || "")
    setAddress(branch.address || "")
    setMapUrl(branch.mapUrl || "")
    setOpeningTime(branch.openingTime || "")
    setClosingTime(branch.closingTime || "")
    setFormError("")
    setIsModalOpen(true)
  }

  // Validate and Submit Form (Create or Edit)
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError("")

    const cleanCode = branchCode.trim().toUpperCase()
    const cleanName = name.trim()

    if (!cleanCode) {
      setFormError("Branch code is required (e.g., SIM, PRA, VIZ).")
      return
    }

    if (!/^[A-Z0-9]{2,10}$/.test(cleanCode)) {
      setFormError(
        "Branch code must be 2 to 10 uppercase alphanumeric characters (no spaces or special symbols).",
      )
      return
    }

    if (!cleanName) {
      setFormError("Branch name is required.")
      return
    }

    setSubmitting(true)
    try {
      if (modalMode === "create") {
        const payload = {
          branchCode: cleanCode,
          name: cleanName,
          phone: phone.trim() || undefined,
          address: address.trim() || undefined,
          mapUrl: mapUrl.trim() || undefined,
          openingTime: openingTime.trim() || undefined,
          closingTime: closingTime.trim() || undefined,
          isActive: true,
        }

        const res = await branchesApi.create(payload)
        if (res && res.success) {
          setFeedback({
            type: "success",
            text: `Branch "${cleanName}" (${cleanCode}) created successfully.`,
          })
          setIsModalOpen(false)
          await syncBranchCache()
          await loadBranches()
        } else {
          setFormError(res?.message || "Failed to create branch facility.")
        }
      } else if (modalMode === "edit" && editingBranch) {
        const payload: Record<string, string> = {}

        if (cleanCode !== editingBranch.branchCode) {
          payload.branchCode = cleanCode
        }
        if (cleanName !== editingBranch.name) {
          payload.name = cleanName
        }
        if (phone.trim() !== (editingBranch.phone || "")) {
          payload.phone = phone.trim()
        }
        if (address.trim() !== (editingBranch.address || "")) {
          payload.address = address.trim()
        }
        if (mapUrl.trim() !== (editingBranch.mapUrl || "")) {
          payload.mapUrl = mapUrl.trim()
        }
        if (openingTime.trim() !== (editingBranch.openingTime || "")) {
          payload.openingTime = openingTime.trim()
        }
        if (closingTime.trim() !== (editingBranch.closingTime || "")) {
          payload.closingTime = closingTime.trim()
        }

        const res = await branchesApi.update(editingBranch.id, payload)
        if (res && res.success) {
          setFeedback({
            type: "success",
            text: `Branch "${cleanName}" updated successfully.`,
          })
          setIsModalOpen(false)
          await syncBranchCache()
          await loadBranches()
        } else {
          setFormError(res?.message || "Failed to update branch facility.")
        }
      }
    } catch (err: any) {
      if (err instanceof ApiError) {
        setFormError(err.message)
      } else {
        setFormError("Server error occurred while saving branch details.")
      }
    } finally {
      setSubmitting(false)
    }
  }

  // Toggle Active/Inactive Status
  const handleConfirmToggleStatus = async () => {
    if (!targetStatusBranch) return

    const newStatus = !targetStatusBranch.isActive
    setSubmittingStatus(true)
    try {
      const res = await branchesApi.toggleStatus(targetStatusBranch.id, newStatus)
      if (res && res.success) {
        const actionLabel = newStatus ? "activated" : "deactivated"
        setFeedback({
          type: "success",
          text: `Branch "${targetStatusBranch.name}" (${targetStatusBranch.branchCode}) has been ${actionLabel}.`,
        })

        const deactivatedId = !newStatus ? targetStatusBranch.id : undefined
        setTargetStatusBranch(null)
        await syncBranchCache(deactivatedId)
        await loadBranches()
      } else {
        setFeedback({
          type: "error",
          text: res?.message || "Failed to update branch status.",
        })
      }
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Error updating branch status.",
      })
    } finally {
      setSubmittingStatus(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* =========================================================
          PAGE HEADER
          ========================================================= */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Branch Network Management
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                Master Doctor administrative control: manage facilities, operating hours, and active branch statuses.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadBranches}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Refresh Directory"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-blue-600" : ""}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
          >
            <Plus className="h-4 w-4" />
            <span>Add Branch</span>
          </button>
        </div>
      </div>

      {/* =========================================================
          FEEDBACK TOAST
          ========================================================= */}
      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border p-3.5 text-xs font-medium transition ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* =========================================================
          NETWORK KPI METRICS
          ========================================================= */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {/* KPI 1: Total Facilities */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Total Facilities</span>
            <Building2 className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {metrics.totalFacilities}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Network locations configured
          </p>
        </div>

        {/* KPI 2: Active Branches */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Active Branches</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {metrics.activeBranches}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Operational and booking-ready
          </p>
        </div>

        {/* KPI 3: Deactivated Branches */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Deactivated</span>
            <Power className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">
            {metrics.inactiveBranches}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Suspended (records preserved)
          </p>
        </div>

        {/* KPI 4: Total Patients */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Network Patients</span>
            <Users className="h-4 w-4 text-purple-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-purple-600 dark:text-purple-400">
            {metrics.totalPatients}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Registered across all branches
          </p>
        </div>
      </div>

      {/* =========================================================
          SEARCH & FILTER CONTROLS
          ========================================================= */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        {/* Search Input */}
        <div className="relative flex-1 sm:max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by branch name, code, phone, or address..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-8 text-xs text-slate-900 transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-white dark:focus:border-blue-400 dark:focus:bg-slate-800"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Filter Mode Tabs */}
        <div className="flex rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setFilterMode("ALL")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              filterMode === "ALL"
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            All ({metrics.totalFacilities})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("ACTIVE")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              filterMode === "ACTIVE"
                ? "bg-white text-emerald-700 shadow-sm dark:bg-slate-700 dark:text-emerald-300"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Active ({metrics.activeBranches})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("INACTIVE")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              filterMode === "INACTIVE"
                ? "bg-white text-amber-700 shadow-sm dark:bg-slate-700 dark:text-amber-300"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Deactivated ({metrics.inactiveBranches})
          </button>
        </div>
      </div>

      {/* =========================================================
          BRANCH CARDS DIRECTORY
          ========================================================= */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-slate-400 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
          <span className="mt-2 text-xs font-medium">Loading clinic branch network...</span>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/20 dark:text-rose-300">
          <AlertCircle className="mx-auto mb-2 h-6 w-6 text-rose-500" />
          <p className="font-semibold">{error}</p>
          <button
            type="button"
            onClick={loadBranches}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredBranches.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-xs text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <Building2 className="mx-auto mb-3 h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No branches match your filter</p>
          <p className="mt-1 text-xs text-slate-400">
            {filterMode === "INACTIVE"
              ? "There are currently no deactivated branches in the system."
              : searchQuery
                ? "Try searching with different keywords."
                : "Get started by adding your first clinic facility."}
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="mt-3 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Clear search filter
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredBranches.map((branch) => {
            const hasPhone = Boolean(branch.phone && branch.phone.trim())
            const hasAddress = Boolean(branch.address && branch.address.trim())
            const hasHours = Boolean(branch.openingTime || branch.closingTime)

            return (
              <div
                key={branch.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm transition hover:shadow-md dark:bg-slate-900 ${
                  branch.isActive
                    ? "border-slate-200 dark:border-slate-800"
                    : "border-slate-300 bg-slate-50/50 opacity-90 dark:border-slate-800 dark:bg-slate-900/60"
                }`}
              >
                <div>
                  {/* Top Header: Code, Name, Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-100 font-mono text-xs font-bold text-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
                        {branch.branchCode}
                      </span>
                      <div>
                        <h2 className="text-base font-bold text-slate-900 dark:text-white" title={branch.name}>
                          {branch.name}
                        </h2>
                        <span className="text-[11px] text-slate-400">
                          Facility Code: {branch.branchCode}
                        </span>
                      </div>
                    </div>

                    {/* Status Badge */}
                    {branch.isActive ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span>Active</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                        <span>Deactivated</span>
                      </span>
                    )}
                  </div>

                  {/* Facility Details */}
                  <div className="mt-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                    {/* Address & Map */}
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <div className="flex-1">
                        <p className={hasAddress ? "line-clamp-2 leading-relaxed" : "italic text-slate-400"}>
                          {hasAddress ? branch.address : "No address specified"}
                        </p>
                        {branch.mapUrl && (
                          <a
                            href={branch.mapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline dark:text-blue-400"
                          >
                            <span>Open Google Maps</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Phone */}
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      {hasPhone ? (
                        <a
                          href={`tel:${branch.phone}`}
                          className="font-medium text-slate-800 hover:text-blue-600 hover:underline dark:text-slate-200 dark:hover:text-blue-400"
                        >
                          {branch.phone}
                        </a>
                      ) : (
                        <span className="italic text-slate-400">No phone contact set</span>
                      )}
                    </div>

                    {/* Operating Hours */}
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      {hasHours ? (
                        <span className="font-medium">
                          {branch.openingTime || "—"} &ndash; {branch.closingTime || "—"}
                        </span>
                      ) : (
                        <span className="italic text-slate-400">Operating hours not set</span>
                      )}
                    </div>
                  </div>

                  {/* Operational Metrics Subgrid */}
                  <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800/80 dark:bg-slate-800/40">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Associated Records
                    </p>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div title="Registered Patients">
                        <div className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
                          <Users className="h-3 w-3 text-blue-500" />
                          <span>Patients</span>
                        </div>
                        <div className="mt-0.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                          {branch._count?.registeredPatients ?? 0}
                        </div>
                      </div>
                      <div title="Treatment Visits">
                        <div className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
                          <Activity className="h-3 w-3 text-emerald-500" />
                          <span>Visits</span>
                        </div>
                        <div className="mt-0.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                          {branch._count?.visits ?? 0}
                        </div>
                      </div>
                      <div title="Assigned Doctors">
                        <div className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
                          <Stethoscope className="h-3 w-3 text-purple-500" />
                          <span>Doctors</span>
                        </div>
                        <div className="mt-0.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                          {branch._count?.doctors ?? 0}
                        </div>
                      </div>
                      <div title="Assigned Staff">
                        <div className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
                          <UserCheck className="h-3 w-3 text-amber-500" />
                          <span>Staff</span>
                        </div>
                        <div className="mt-0.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                          {branch._count?.staff ?? 0}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => openEditModal(branch)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <Edit3 className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                    <span>Edit Details</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTargetStatusBranch(branch)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      branch.isActive
                        ? "border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-900/50"
                        : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
                    }`}
                  >
                    <Power className="h-3 w-3" />
                    <span>{branch.isActive ? "Deactivate" : "Activate"}</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* =========================================================
          CREATE / EDIT BRANCH MODAL
          ========================================================= */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {modalMode === "create" ? "Add New Clinic Branch" : `Edit Branch: ${editingBranch?.name}`}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {modalMode === "create"
                      ? "Configure facility coordinates, identifier, and operating hours."
                      : `Update details for code ${editingBranch?.branchCode}.`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                disabled={submitting}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form Error Banner */}
            {formError && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{formError}</span>
              </div>
            )}

            {/* Modal Form */}
            <form onSubmit={handleSubmitForm} className="mt-4 space-y-4">
              {/* Row 1: Code & Name */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Branch Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={branchCode}
                    onChange={(e) => setBranchCode(e.target.value.toUpperCase())}
                    placeholder="e.g. VIZ"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-slate-900 transition placeholder:normal-case placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <p className="mt-1 text-[10px] text-slate-400">
                    2-10 alphanumeric
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Branch Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Vizag Beach Road"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 transition placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {/* Row 2: Phone & Operating Hours */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Phone Contact
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 transition placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Opening Time
                  </label>
                  <input
                    type="text"
                    value={openingTime}
                    onChange={(e) => setOpeningTime(e.target.value)}
                    placeholder="e.g. 09:00 AM"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 transition placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Closing Time
                  </label>
                  <input
                    type="text"
                    value={closingTime}
                    onChange={(e) => setClosingTime(e.target.value)}
                    placeholder="e.g. 08:00 PM"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 transition placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {/* Row 3: Address */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Physical Address
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Door number, landmark, street, city and pincode..."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 transition placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {/* Row 4: Google Maps Link */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Google Maps URL
                </label>
                <input
                  type="url"
                  value={mapUrl}
                  onChange={(e) => setMapUrl(e.target.value)}
                  placeholder="e.g. https://maps.app.goo.gl/..."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 transition placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <p className="mt-1 text-[10px] text-slate-400">
                  Enables one-click navigation for patients and staff from the website and clinic dashboard.
                </p>
              </div>

              {/* Form Buttons */}
              <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={submitting}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{modalMode === "create" ? "Create Branch" : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          STATUS TOGGLE (DEACTIVATE / ACTIVATE) CONFIRMATION MODAL
          ========================================================= */}
      {targetStatusBranch && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  targetStatusBranch.isActive
                    ? "bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400"
                    : "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
                }`}
              >
                {targetStatusBranch.isActive ? (
                  <AlertTriangle className="h-5 w-5" />
                ) : (
                  <Power className="h-5 w-5" />
                )}
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {targetStatusBranch.isActive
                    ? `Deactivate ${targetStatusBranch.name}?`
                    : `Reactivate ${targetStatusBranch.name}?`}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Facility Code: <span className="font-mono font-bold">{targetStatusBranch.branchCode}</span>
                </p>
              </div>
            </div>

            {/* Explanation & Safety Notice */}
            <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-600 dark:border-slate-800/80 dark:bg-slate-800/40 dark:text-slate-300">
              {targetStatusBranch.isActive ? (
                <div className="space-y-2">
                  <p className="font-semibold text-amber-800 dark:text-amber-300">
                    Important: Soft deactivation preserves all historical data
                  </p>
                  <p className="leading-relaxed">
                    This branch currently has{" "}
                    <strong>{targetStatusBranch._count?.registeredPatients || 0} registered patients</strong> and{" "}
                    <strong>{targetStatusBranch._count?.visits || 0} treatment visits</strong>.
                  </p>
                  <p className="leading-relaxed text-[11px] text-slate-500 dark:text-slate-400">
                    Historical medical records, invoices, diagnostic reports, and past patient visits will remain fully
                    intact. However, the branch will be immediately blocked from new appointment bookings, new patient
                    registrations, and active clinic operational dropdowns.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                    Restore full clinic operations
                  </p>
                  <p className="leading-relaxed">
                    Reactivating this branch will immediately restore it to the public appointment booking form, new
                    patient registration selectors, and daily clinic management workflows.
                  </p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setTargetStatusBranch(null)}
                disabled={submittingStatus}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmToggleStatus}
                disabled={submittingStatus}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition disabled:opacity-50 ${
                  targetStatusBranch.isActive
                    ? "bg-amber-600 hover:bg-amber-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {submittingStatus && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{targetStatusBranch.isActive ? "Deactivate Branch" : "Activate Branch"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
