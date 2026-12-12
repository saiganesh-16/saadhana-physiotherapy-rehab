import { useEffect, useMemo, useState } from "react"
import {
  AlertCircle,
  AlertTriangle,
  CalendarCheck,
  CalendarX,
  Check,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  X,
  XCircle,
} from "lucide-react"
import {
  appointmentsApi,
  getCachedBranches,
  getSelectedBranchId,
  getStoredUser,
  type Appointment,
  type AppointmentStatus,
  type Branch,
} from "../../lib/api"

type StatusFilter = "ALL" | AppointmentStatus

function formatDate(dateStr: string): string {
  if (!dateStr) return "—"
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  } catch {
    return dateStr
  }
}

function getTodayString(): string {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function getTomorrowString(): string {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export default function Appointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [feedbackMessage, setFeedbackMessage] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)

  // User and Branch context
  const [user, setUser] = useState<any>(() => getStoredUser())
  const [branches, setBranches] = useState<Branch[]>(() => getCachedBranches())
  const [branchVersion, setBranchVersion] = useState(0)

  // Filters
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL")
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [selectedDate, setSelectedDate] = useState("")

  // Action State (Modals)
  const [actionTarget, setActionTarget] = useState<Appointment | null>(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
  const [cancelModalOpen, setCancelModalOpen] = useState(false)

  // Staff Notes Dialog State
  const [notesTarget, setNotesTarget] = useState<Appointment | null>(null)
  const [notesInput, setNotesInput] = useState("")
  const [isSavingNotes, setIsSavingNotes] = useState(false)

  // Listen for global branch changes
  useEffect(() => {
    const handleBranchChange = () => {
      setUser(getStoredUser())
      setBranches(getCachedBranches())
      setBranchVersion((v) => v + 1)
    }

    window.addEventListener("saadhana_branch_changed", handleBranchChange)
    window.addEventListener("storage", handleBranchChange)

    return () => {
      window.removeEventListener("saadhana_branch_changed", handleBranchChange)
      window.removeEventListener("storage", handleBranchChange)
    }
  }, [])

  // Debounce search input by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  // Load appointments from API
  const loadAppointments = async () => {
    try {
      setLoading(true)
      setError("")

      const branchId = getSelectedBranchId()

      const params: any = {}
      if (branchId) {
        params.branchId = branchId
      }

      if (statusFilter !== "ALL") {
        params.status = statusFilter
      }

      if (debouncedSearch) {
        params.search = debouncedSearch
      }

      if (selectedDate) {
        params.date = selectedDate
      }

      const res = await appointmentsApi.getAll(params)

      if (res.success && Array.isArray(res.appointments)) {
        setAppointments(res.appointments)
      } else {
        setAppointments([])
      }
    } catch (err: any) {
      console.error("Failed to load appointments:", err)
      setError(
        err?.message ||
          "Failed to load clinic appointments. Please check connection.",
      )
      setAppointments([])
    } finally {
      setLoading(false)
    }
  }

  // Fetch when filters, search, or branch selection changes
  useEffect(() => {
    loadAppointments()
  }, [statusFilter, debouncedSearch, selectedDate, branchVersion])

  // Clear auto-dismiss feedback
  useEffect(() => {
    if (feedbackMessage) {
      const timer = setTimeout(() => {
        setFeedbackMessage(null)
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [feedbackMessage])

  // Calculate status counts
  const counts = useMemo(() => {
    const total = appointments.length
    let pending = 0
    let confirmed = 0
    let reschedule = 0
    let cancelled = 0

    for (const apt of appointments) {
      if (apt.status === "PENDING") pending++
      else if (apt.status === "CONFIRMED") confirmed++
      else if (apt.status === "RESCHEDULE") reschedule++
      else if (apt.status === "CANCELLED") cancelled++
    }

    return { total, pending, confirmed, reschedule, cancelled }
  }, [appointments])

  // Handle Quick Status Change
  const handleUpdateStatus = async (
    appointment: Appointment,
    newStatus: AppointmentStatus,
  ) => {
    try {
      setIsUpdatingStatus(true)
      const res = await appointmentsApi.updateStatus(appointment.id, newStatus)

      if (res.success) {
        setFeedbackMessage({
          type: "success",
          text: `Appointment ${appointment.appointmentNumber} updated to ${newStatus}.`,
        })
        // Optimistically update or reload
        setAppointments((prev) =>
          prev.map((a) =>
            a.id === appointment.id ? { ...a, status: newStatus } : a,
          ),
        )
      }
    } catch (err: any) {
      setFeedbackMessage({
        type: "error",
        text: err?.message || "Failed to update appointment status.",
      })
    } finally {
      setIsUpdatingStatus(false)
      setActionTarget(null)
      setCancelModalOpen(false)
    }
  }

  // Open Notes Dialog
  const handleOpenNotes = (appointment: Appointment) => {
    setNotesTarget(appointment)
    setNotesInput(appointment.staffNotes || "")
  }

  // Save Staff Notes
  const handleSaveNotes = async () => {
    if (!notesTarget) return

    try {
      setIsSavingNotes(true)
      const sanitized = notesInput.trim() || null
      const res = await appointmentsApi.updateNotes(notesTarget.id, sanitized)

      if (res.success) {
        setFeedbackMessage({
          type: "success",
          text: `Staff notes updated for ${notesTarget.appointmentNumber}.`,
        })
        setAppointments((prev) =>
          prev.map((a) =>
            a.id === notesTarget.id ? { ...a, staffNotes: sanitized } : a,
          ),
        )
        setNotesTarget(null)
      }
    } catch (err: any) {
      setFeedbackMessage({
        type: "error",
        text: err?.message || "Failed to save staff notes.",
      })
    } finally {
      setIsSavingNotes(false)
    }
  }

  const activeBranchId = getSelectedBranchId()
  const activeBranch = branches.find((b) => b.id === activeBranchId)

  return (
    <div className="space-y-6">

      {/* Header & Title */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
              <CalendarCheck className="h-3.5 w-3.5" />
              Reception & Triage
            </span>

            {/* Branch Badge */}
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <MapPin className="h-3 w-3 text-blue-500" />
              {user?.role === "MASTER_DOCTOR" && !activeBranchId
                ? "All Clinic Branches"
                : activeBranch?.name || user?.branch?.name || "Clinic Branch"}
            </span>
          </div>

          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Appointments
          </h1>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Triage patient requests, confirm therapy sessions, and manage clinic bookings.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAppointments}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-slate-500 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Feedback Toast Banner */}
      {feedbackMessage && (
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-sm transition-all ${
            feedbackMessage.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200"
              : "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedbackMessage.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            <p className="font-medium">{feedbackMessage.text}</p>
          </div>

          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="rounded-lg p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
        {/* Total */}
        <button
          type="button"
          onClick={() => setStatusFilter("ALL")}
          className={`rounded-2xl border p-4 text-left transition ${
            statusFilter === "ALL"
              ? "border-blue-500 bg-blue-50/50 shadow-xs ring-2 ring-blue-500/20 dark:border-blue-500 dark:bg-blue-950/30"
              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total In View
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {counts.total}
          </p>
        </button>

        {/* Pending Requests */}
        <button
          type="button"
          onClick={() => setStatusFilter("PENDING")}
          className={`rounded-2xl border p-4 text-left transition ${
            statusFilter === "PENDING"
              ? "border-amber-500 bg-amber-50/50 shadow-xs ring-2 ring-amber-500/20 dark:border-amber-500 dark:bg-amber-950/30"
              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
              Pending Triage
            </p>
            <Clock3 className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-300">
            {counts.pending}
          </p>
        </button>

        {/* Confirmed Sessions */}
        <button
          type="button"
          onClick={() => setStatusFilter("CONFIRMED")}
          className={`rounded-2xl border p-4 text-left transition ${
            statusFilter === "CONFIRMED"
              ? "border-emerald-500 bg-emerald-50/50 shadow-xs ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:bg-emerald-950/30"
              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Confirmed
            </p>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-300">
            {counts.confirmed}
          </p>
        </button>

        {/* Rescheduled */}
        <button
          type="button"
          onClick={() => setStatusFilter("RESCHEDULE")}
          className={`rounded-2xl border p-4 text-left transition ${
            statusFilter === "RESCHEDULE"
              ? "border-blue-500 bg-blue-50/50 shadow-xs ring-2 ring-blue-500/20 dark:border-blue-500 dark:bg-blue-950/30"
              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Rescheduled
            </p>
            <RotateCcw className="h-4 w-4 text-blue-500" />
          </div>
          <p className="mt-1 text-2xl font-bold text-blue-600 dark:text-blue-300">
            {counts.reschedule}
          </p>
        </button>

        {/* Cancelled */}
        <button
          type="button"
          onClick={() => setStatusFilter("CANCELLED")}
          className={`col-span-2 sm:col-span-1 rounded-2xl border p-4 text-left transition ${
            statusFilter === "CANCELLED"
              ? "border-rose-500 bg-rose-50/50 shadow-xs ring-2 ring-rose-500/20 dark:border-rose-500 dark:bg-rose-950/30"
              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Cancelled
            </p>
            <XCircle className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-1 text-2xl font-bold text-slate-600 dark:text-slate-400">
            {counts.cancelled}
          </p>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by patient name, phone number, or appointment number..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-10 text-xs sm:text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-blue-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Date Shortcuts & Date Picker */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDate(getTodayString())}
              className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                selectedDate === getTodayString()
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              Today
            </button>

            <button
              type="button"
              onClick={() => setSelectedDate(getTomorrowString())}
              className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                selectedDate === getTomorrowString()
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              Tomorrow
            </button>

            {/* Custom Date Input */}
            <div className="relative">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              />
            </div>

            {/* Clear Filters Button */}
            {(selectedDate || search || statusFilter !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDate("")
                  setSearch("")
                  setStatusFilter("ALL")
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <X className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            )}
          </div>

        </div>
      </div>

      {/* Appointment Data View */}
      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" />
          <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
            Loading clinic appointments...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-rose-200 bg-rose-50/70 p-8 text-center shadow-xs dark:border-rose-900/50 dark:bg-rose-950/30">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
          <h3 className="mt-2 text-base font-bold text-rose-900 dark:text-rose-200">
            Unable to Load Appointments
          </h3>
          <p className="mt-1 text-sm text-rose-700 dark:text-rose-300">{error}</p>
          <button
            type="button"
            onClick={loadAppointments}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-rose-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : appointments.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            <CalendarX className="h-8 w-8" />
          </div>

          <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
            No Appointments Found
          </h3>

          <p className="mx-auto mt-1 max-w-sm text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {search || selectedDate || statusFilter !== "ALL"
              ? "No appointment records match your active search or filter criteria."
              : "No appointments have been requested or scheduled yet."}
          </p>

          {(search || selectedDate || statusFilter !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setSelectedDate("")
                setSearch("")
                setStatusFilter("ALL")
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear Active Filters
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-slate-500 uppercase tracking-wider text-[11px] font-semibold dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-4">Appointment #</th>
                  <th className="px-5 py-4">Patient & Contact</th>
                  <th className="px-5 py-4">Branch</th>
                  <th className="px-5 py-4">Session Date & Time</th>
                  <th className="px-5 py-4">Reason / Notes</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {appointments.map((apt) => {
                  const isPending = apt.status === "PENDING"
                  const isConfirmed = apt.status === "CONFIRMED"
                  const isRescheduled = apt.status === "RESCHEDULE"
                  const isCancelled = apt.status === "CANCELLED"

                  return (
                    <tr
                      key={apt.id}
                      className="transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-800/30"
                    >
                      {/* Tracking Number */}
                      <td className="px-5 py-4 font-mono font-bold text-blue-700 dark:text-blue-400">
                        {apt.appointmentNumber}
                      </td>

                      {/* Patient & Contact */}
                      <td className="px-5 py-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {apt.patientName}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {apt.age ? `${apt.age} yrs` : "Age —"}, {apt.gender || "Gender —"}
                          </span>
                          <div className="mt-1 flex items-center gap-2">
                            <a
                              href={`tel:${apt.phone}`}
                              className="inline-flex items-center gap-1 font-mono text-xs text-slate-600 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-300"
                            >
                              <Phone className="h-3 w-3 text-slate-400" />
                              {apt.phone}
                            </a>
                            <a
                              href={`https://wa.me/${apt.phone.replace(/\D/g, "")}`}
                              target="_blank"
                              rel="noreferrer"
                              title="Message on WhatsApp"
                              className="text-emerald-600 hover:text-emerald-700"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </div>
                      </td>

                      {/* Branch */}
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          <MapPin className="h-3 w-3 text-blue-500" />
                          {apt.branch?.name || apt.branch?.branchCode || "Main"}
                        </span>
                      </td>

                      {/* Preferred Session */}
                      <td className="px-5 py-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {formatDate(apt.preferredDate)}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {apt.preferredTime}
                          </span>
                        </div>
                      </td>

                      {/* Reason & Staff Notes */}
                      <td className="px-5 py-4 max-w-xs">
                        {apt.reason && (
                          <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2">
                            <strong className="text-slate-500">Reason:</strong> {apt.reason}
                          </p>
                        )}
                        {apt.doctorReferral && (
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            <strong>Ref:</strong> {apt.doctorReferral}
                          </p>
                        )}
                        {apt.staffNotes && (
                          <div className="mt-1 rounded-md bg-amber-50/80 px-2 py-1 text-[11px] text-amber-800 border border-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900/30">
                            <strong>Staff Note:</strong> {apt.staffNotes}
                          </div>
                        )}
                      </td>

                      {/* Status Badge */}
                      <td className="px-5 py-4">
                        {isPending && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
                            <Clock3 className="h-3 w-3" />
                            Pending
                          </span>
                        )}
                        {isConfirmed && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                            <Check className="h-3 w-3" />
                            Confirmed
                          </span>
                        )}
                        {isRescheduled && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800">
                            <RotateCcw className="h-3 w-3" />
                            Rescheduled
                          </span>
                        )}
                        {isCancelled && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700">
                            <XCircle className="h-3 w-3" />
                            Cancelled
                          </span>
                        )}
                      </td>

                      {/* Action Buttons */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">

                          {/* Confirm Action */}
                          {!isConfirmed && !isCancelled && (
                            <button
                              type="button"
                              disabled={isUpdatingStatus}
                              onClick={() => handleUpdateStatus(apt, "CONFIRMED")}
                              title="Confirm Appointment"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Confirm</span>
                            </button>
                          )}

                          {/* Reschedule Action */}
                          {!isRescheduled && !isCancelled && (
                            <button
                              type="button"
                              disabled={isUpdatingStatus}
                              onClick={() => handleUpdateStatus(apt, "RESCHEDULE")}
                              title="Mark as Rescheduled"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              <RotateCcw className="h-3.5 w-3.5 text-blue-500" />
                              <span className="hidden sm:inline">Reschedule</span>
                            </button>
                          )}

                          {/* Staff Notes Button */}
                          <button
                            type="button"
                            onClick={() => handleOpenNotes(apt)}
                            title="Edit Staff Notes"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                          </button>

                          {/* Cancel Action */}
                          {!isCancelled && (
                            <button
                              type="button"
                              disabled={isUpdatingStatus}
                              onClick={() => {
                                setActionTarget(apt)
                                setCancelModalOpen(true)
                              }}
                              title="Cancel Appointment"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-rose-950/30"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {/* Restore Cancelled if needed */}
                          {isCancelled && (
                            <button
                              type="button"
                              disabled={isUpdatingStatus}
                              onClick={() => handleUpdateStatus(apt, "PENDING")}
                              title="Restore to Pending"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Restore
                            </button>
                          )}

                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Cancellation Confirmation Modal */}
      {cancelModalOpen && actionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              Cancel Appointment Request?
            </h3>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Are you sure you want to cancel the appointment for{" "}
              <strong className="text-slate-800 dark:text-slate-200">
                {actionTarget.patientName}
              </strong>{" "}
              (Tracking #{actionTarget.appointmentNumber})? The status will be set to{" "}
              <strong>CANCELLED</strong>.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => {
                  setCancelModalOpen(false)
                  setActionTarget(null)
                }}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Keep Appointment
              </button>

              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => handleUpdateStatus(actionTarget, "CANCELLED")}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60"
              >
                {isUpdatingStatus ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Staff Notes Dialog */}
      {notesTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Internal Staff Notes
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {notesTarget.patientName} • {notesTarget.appointmentNumber}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setNotesTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4">
              <label
                htmlFor="staffNotesInput"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2"
              >
                Staff Clinical / Reception Notes (Confidential)
              </label>

              <textarea
                id="staffNotesInput"
                rows={4}
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                maxLength={1000}
                placeholder="Record patient communication notes, preferred physiotherapist, specific conditions, or callback details..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-xs sm:text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span>Only visible to authenticated clinic staff.</span>
                <span>{notesInput.length}/1000 characters</span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isSavingNotes}
                onClick={() => setNotesTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isSavingNotes}
                onClick={handleSaveNotes}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
              >
                {isSavingNotes ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Save Notes
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
