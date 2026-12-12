import { useEffect, useMemo, useState } from "react"
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from "lucide-react"
import {
  ApiError,
  getCachedBranches,
  getSelectedBranchId,
  patientsApi,
  patientReportsApi,
  type Patient,
  type PatientReport,
} from "../../lib/api"

type FilterMode = "WITH_REPORTS" | "ALL"

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B"
  const k = 1024
  const sizes = ["B", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

function formatDate(value: string) {
  if (!value) return "—"
  try {
    return new Date(value).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  } catch {
    return value
  }
}

export default function Reports() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  // Search and Filter
  const [searchQuery, setSearchQuery] = useState("")
  const [filterMode, setFilterMode] = useState<FilterMode>("WITH_REPORTS")
  const [branchVersion, setBranchVersion] = useState(0)

  // Selected Patient & Detail State
  const [selectedPatientNumber, setSelectedPatientNumber] = useState<string | null>(null)
  const [patientDetail, setPatientDetail] = useState<Patient | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState("")

  // Upload & Action State
  const [uploadingReport, setUploadingReport] = useState(false)
  const [activeReportOp, setActiveReportOp] = useState<string | null>(null)
  const [confirmDeleteReport, setConfirmDeleteReport] = useState<PatientReport | null>(null)
  const [deletingReportId, setDeletingReportId] = useState<string | null>(null)

  // Feedback Toast
  const [feedback, setFeedback] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)

  // Clear feedback after 5s
  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 5000)
    return () => clearTimeout(timer)
  }, [feedback])

  // Listen for branch changes
  useEffect(() => {
    const handleBranchChange = () => {
      setSelectedPatientNumber(null)
      setPatientDetail(null)
      setBranchVersion((v) => v + 1)
    }

    window.addEventListener("saadhana_branch_changed", handleBranchChange)
    window.addEventListener("storage", handleBranchChange)

    return () => {
      window.removeEventListener("saadhana_branch_changed", handleBranchChange)
      window.removeEventListener("storage", handleBranchChange)
    }
  }, [])

  // Active Branch info
  const branches = getCachedBranches()
  const activeBranchId = getSelectedBranchId()
  const activeBranchName = useMemo(() => {
    if (!activeBranchId) return "All Branches"
    const match = branches.find((b) => b.id === activeBranchId)
    return match ? match.name : "Selected Branch"
  }, [branches, activeBranchId])

  // Fetch patient directory
  const loadPatients = async () => {
    setLoading(true)
    setError("")
    try {
      const branchIdParam = activeBranchId || undefined
      const res = await patientsApi.getAll(branchIdParam)
      if (res && res.success) {
        setPatients(res.patients || [])
      } else {
        setError("Failed to load patient directory.")
      }
    } catch (err: any) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to connect to the clinic server.",
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPatients()
  }, [branchVersion])

  // Load detailed patient report list when patient selected
  const loadSelectedPatient = async (patientNumber: string) => {
    setSelectedPatientNumber(patientNumber)
    setDetailLoading(true)
    setDetailError("")
    try {
      const res = await patientsApi.getByNumber(patientNumber)
      if (res && res.success && res.patient) {
        setPatientDetail(res.patient)
      } else {
        setDetailError("Patient details could not be loaded.")
      }
    } catch (err: any) {
      setDetailError(
        err instanceof ApiError ? err.message : "Failed to load patient reports.",
      )
    } finally {
      setDetailLoading(false)
    }
  }

  // Filtered patients for directory
  const filteredPatients = useMemo(() => {
    let list = patients

    if (filterMode === "WITH_REPORTS") {
      list = list.filter((p) => (p._count?.reports || 0) > 0)
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.patientNumber.toLowerCase().includes(q) ||
          p.phone.includes(q),
      )
    }

    return list
  }, [patients, filterMode, searchQuery])

  // KPI Metrics
  const metrics = useMemo(() => {
    const patientsWithReports = patients.filter(
      (p) => (p._count?.reports || 0) > 0,
    ).length
    const totalReports = patients.reduce(
      (sum, p) => sum + (p._count?.reports || 0),
      0,
    )
    return {
      patientsWithReports,
      totalReports,
      totalPatients: patients.length,
    }
  }, [patients])

  // Upload report
  const handleUploadReport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !selectedPatientNumber) return

    e.target.value = ""

    const ext = file.name.split(".").pop()?.toLowerCase()
    if (file.type !== "application/pdf" && ext !== "pdf") {
      setFeedback({ type: "error", text: "Only PDF files are allowed." })
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setFeedback({ type: "error", text: "File size exceeds the 10 MB limit." })
      return
    }

    setUploadingReport(true)
    setFeedback(null)
    try {
      const res = await patientReportsApi.upload(selectedPatientNumber, file)
      if (res && res.success) {
        setFeedback({
          type: "success",
          text: `Report "${file.name}" uploaded successfully.`,
        })
        await loadSelectedPatient(selectedPatientNumber)
        await loadPatients()
      } else {
        setFeedback({
          type: "error",
          text: res?.message || "Failed to upload report.",
        })
      }
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Error uploading report.",
      })
    } finally {
      setUploadingReport(false)
    }
  }

  // Open file in new tab
  const handleOpenFile = async (reportId: string) => {
    setActiveReportOp(reportId)
    try {
      await patientReportsApi.openFile(reportId)
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to open report.",
      })
    } finally {
      setActiveReportOp(null)
    }
  }

  // Download file
  const handleDownloadFile = async (reportId: string, filename: string) => {
    setActiveReportOp(reportId)
    try {
      await patientReportsApi.downloadFile(reportId, filename)
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to download report.",
      })
    } finally {
      setActiveReportOp(null)
    }
  }

  // Delete report
  const handleConfirmDelete = async () => {
    if (!confirmDeleteReport || !selectedPatientNumber) return

    setDeletingReportId(confirmDeleteReport.id)
    try {
      const res = await patientReportsApi.delete(confirmDeleteReport.id)
      if (res && res.success) {
        setFeedback({
          type: "success",
          text: `Report "${confirmDeleteReport.originalName}" deleted successfully.`,
        })
        setConfirmDeleteReport(null)
        await loadSelectedPatient(selectedPatientNumber)
        await loadPatients()
      } else {
        setFeedback({
          type: "error",
          text: res?.message || "Failed to delete report.",
        })
      }
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Error deleting report.",
      })
    } finally {
      setDeletingReportId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Clinical Diagnostic Reports
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                Diagnostic imaging, blood tests, radiology scans, and patient medical files.
              </p>
            </div>
          </div>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadPatients}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Refresh Directory"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-blue-600" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* FEEDBACK TOAST */}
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

      {/* KPI METRICS */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {/* Card 1: Patients with Reports */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Patients with Reports</span>
            <Users className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {metrics.patientsWithReports}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Out of {metrics.totalPatients} registered in this view
          </p>
        </div>

        {/* Card 2: Total Diagnostic Files */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Total Files Attached</span>
            <FileText className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {metrics.totalReports}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            PDF diagnostic documents
          </p>
        </div>

        {/* Card 3: Active Branch Context */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Branch Scope</span>
            <FolderOpen className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 truncate text-base font-bold text-slate-900 dark:text-white" title={activeBranchName}>
            {activeBranchName}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Synchronized with clinic selector
          </p>
        </div>
      </div>

      {/* REPOSITORY WORKSPACE: MASTER / DETAIL SPLIT */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: PATIENT DIRECTORY (5 COLS) */}
        <div className="space-y-3 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Patient Directory
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {filteredPatients.length} patients
              </span>
            </div>

            {/* Search Input */}
            <div className="relative mb-3">
              <Search className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search patient name, number, phone..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-8 text-xs text-slate-900 transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-white dark:focus:border-blue-400 dark:focus:bg-slate-800"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Filter Tabs */}
            <div className="flex rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800 mb-3">
              <button
                type="button"
                onClick={() => setFilterMode("WITH_REPORTS")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                  filterMode === "WITH_REPORTS"
                    ? "bg-white text-blue-700 shadow-sm dark:bg-slate-700 dark:text-blue-300"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                With Reports ({metrics.patientsWithReports})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode("ALL")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                  filterMode === "ALL"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                All Patients ({metrics.totalPatients})
              </button>
            </div>

            {/* Patients List */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                <span className="mt-2 text-xs">Loading patient directory...</span>
              </div>
            ) : error ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-center text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/20 dark:text-rose-300">
                {error}
              </div>
            ) : filteredPatients.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                <FileText className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="font-medium">No matching patients found</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {filterMode === "WITH_REPORTS"
                    ? "No patients have attached reports yet. Switch to 'All Patients' to attach a report."
                    : "Try adjusting your search criteria."}
                </p>
              </div>
            ) : (
              <div className="max-h-[580px] space-y-2 overflow-y-auto pr-1">
                {filteredPatients.map((patient) => {
                  const isSelected = selectedPatientNumber === patient.patientNumber
                  const reportCount = patient._count?.reports || 0

                  return (
                    <button
                      key={patient.id}
                      type="button"
                      onClick={() => loadSelectedPatient(patient.patientNumber)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? "border-blue-500 bg-blue-50/70 shadow-sm dark:border-blue-500 dark:bg-blue-950/30"
                          : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400">
                          {patient.patientNumber}
                        </span>
                        {reportCount > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <FileText className="h-3 w-3" />
                            <span>{reportCount} {reportCount === 1 ? "report" : "reports"}</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 dark:text-slate-500">
                            0 reports
                          </span>
                        )}
                      </div>

                      <div className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
                        {patient.name}
                      </div>

                      <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>
                          {patient.gender}, {patient.age} yrs
                        </span>
                        <span className="truncate max-w-[120px]" title={patient.registeredBranch?.name || ""}>
                          {patient.registeredBranch?.name || "Clinic"}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: SELECTED PATIENT REPORT WORKSPACE (7 COLS) */}
        <div className="space-y-4 lg:col-span-7">
          {!selectedPatientNumber ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-24 text-center dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                <FolderOpen className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">
                No Patient Selected
              </h3>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Select a patient from the directory on the left to view, download, or upload diagnostic reports.
              </p>
            </div>
          ) : detailLoading ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-24 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Loading patient diagnostic reports...
              </p>
            </div>
          ) : detailError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center dark:border-rose-900/50 dark:bg-rose-950/20">
              <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
              <h3 className="mt-2 text-sm font-bold text-rose-900 dark:text-rose-200">
                Error Loading Patient
              </h3>
              <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">
                {detailError}
              </p>
            </div>
          ) : patientDetail ? (
            <div className="space-y-4">
              {/* Patient Dossier Header */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 font-bold dark:bg-blue-950 dark:text-blue-300">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                          {patientDetail.name}
                        </h2>
                        <span className="rounded-lg bg-blue-50 px-2 py-0.5 font-mono text-xs font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                          {patientDetail.patientNumber}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {patientDetail.gender}, {patientDetail.age} yrs • Phone: {patientDetail.phone} • Branch: {patientDetail.registeredBranch?.name || "Clinic"}
                      </p>
                    </div>
                  </div>

                  {/* Upload Button */}
                  <div>
                    <label
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 ${
                        uploadingReport ? "opacity-50 pointer-events-none" : ""
                      }`}
                    >
                      {uploadingReport ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>{uploadingReport ? "Uploading..." : "Upload Report (PDF)"}</span>
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        disabled={uploadingReport}
                        onChange={handleUploadReport}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Reports Table Card */}
              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
                <div className="border-b border-slate-100 bg-slate-50/75 px-5 py-3 dark:border-slate-800 dark:bg-slate-800/60 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                      Attached Diagnostic Files ({patientDetail.reports?.length || 0})
                    </h3>
                  </div>
                  <span className="text-[11px] text-slate-400">PDF documents only</span>
                </div>

                {patientDetail.reports && patientDetail.reports.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50/50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Document Name</th>
                          <th className="px-4 py-3 font-semibold">Upload Date</th>
                          <th className="px-4 py-3 font-semibold">File Size</th>
                          <th className="px-4 py-3 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {patientDetail.reports.map((report) => (
                          <tr
                            key={report.id}
                            className="transition hover:bg-slate-50/75 dark:hover:bg-slate-800/40"
                          >
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                                  <FileText className="h-4 w-4" />
                                </div>
                                <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[240px]" title={report.originalName}>
                                  {report.originalName}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400">
                              {formatDate(report.createdAt)}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-slate-500 dark:text-slate-400">
                              {formatFileSize(report.fileSize)}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenFile(report.id)}
                                  disabled={activeReportOp === report.id}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                  title="View PDF report"
                                >
                                  {activeReportOp === report.id ? (
                                    <Loader2 className="h-3 w-3 animate-spin text-blue-600" />
                                  ) : (
                                    <Eye className="h-3 w-3" />
                                  )}
                                  <span>View</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDownloadFile(report.id, report.originalName)}
                                  disabled={activeReportOp === report.id}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                  title="Download PDF report"
                                >
                                  <Download className="h-3 w-3" />
                                  <span>Download</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteReport(report)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 shadow-sm transition hover:bg-rose-50 dark:border-rose-900/50 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/30"
                                  title="Delete report"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                    <FileText className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
                    <p className="font-semibold text-slate-700 dark:text-slate-300">
                      No reports uploaded for this patient
                    </p>
                    <p className="mt-1 text-slate-400 dark:text-slate-500">
                      Click the "Upload Report (PDF)" button above to attach medical scans.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* DELETE REPORT CONFIRMATION MODAL */}
      {confirmDeleteReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Delete Diagnostic Report?
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Are you sure you want to permanently delete{" "}
                  <strong className="text-slate-800 dark:text-slate-200">
                    "{confirmDeleteReport.originalName}"
                  </strong>
                  ?
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
              <p>
                <strong>Warning:</strong> This will remove the physical PDF file from storage and delete the database record. This action cannot be undone.
              </p>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteReport(null)}
                disabled={deletingReportId !== null}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Keep Report
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deletingReportId !== null}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50"
              >
                {deletingReportId !== null && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{deletingReportId !== null ? "Deleting..." : "Delete Report"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
