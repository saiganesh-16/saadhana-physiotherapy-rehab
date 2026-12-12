import { useEffect, useState } from "react"
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  FileText,
  IndianRupee,
  Loader2,
  Search,
  Trash2,
  Upload,
  UserRound,
  Users,
  X,
} from "lucide-react"
import {
  api,
  ApiError,
  patientsApi,
  patientReportsApi,
  getSelectedBranchId,
  getRegistrationBranchId,
  type PatientReport,
} from "../../lib/api"

type BranchInfo = {
  id?: string
  name: string
  branchCode?: string
}

type Patient = {
  id: string
  patientNumber: string
  name: string
  age: number
  gender: string
  phone: string
  place?: string | null
  problem?: string | null
  doctorReferral?: string | null
  registeredBranchId?: string | null
  registeredBranch?: BranchInfo | null
  registeredAt: string
}

type Visit = {
  id: string
  visitDate: string
  treatments: string
  amount: number
  notes?: string | null
  branchId?: string
  branch?: BranchInfo | null
}

type PatientOPRecord = {
  id: string
  opDate: string
  problem?: string | null
  doctorReferral?: string | null
  notes?: string | null
  amount?: number | string
  branchId?: string
  branch?: BranchInfo | null
}

type PatientDetails = Patient & {
  visits?: Visit[]
  opRecords?: PatientOPRecord[]
  reports?: PatientReport[]
}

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

/**
 * Validates patient form fields matching backend rules:
 * - Name: 2-100 characters.
 * - Age: integer between 0 and 125.
 * - Gender: Male, Female, or Other.
 * - Phone: 10-15 digits, allowing leading +, spaces, dashes, parentheses.
 */
function validatePatientInput(data: {
  name: string
  age: string | number
  gender: string
  phone: string
}): string | null {
  const trimmedName = String(data.name || "").trim()
  if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 100) {
    return "Patient name must be between 2 and 100 characters."
  }

  if (data.age === "" || data.age === undefined || data.age === null) {
    return "Age is required."
  }
  const ageNum = Number(data.age)
  if (!Number.isInteger(ageNum) || ageNum < 0 || ageNum > 125) {
    return "Age must be an integer between 0 and 125."
  }

  const g = String(data.gender || "").trim().toLowerCase()
  if (g !== "male" && g !== "female" && g !== "other") {
    return "Gender must be Male, Female, or Other."
  }

  const trimmedPhone = String(data.phone || "").trim()
  if (!/^[+]?[\d\s\-()]{10,20}$/.test(trimmedPhone)) {
    return "Please provide a valid 10-15 digit phone number."
  }
  const cleanDigits = trimmedPhone.replace(/\D/g, "")
  if (cleanDigits.length < 10 || cleanDigits.length > 15) {
    return "Please provide a valid 10-15 digit phone number."
  }

  return null
}

function Patients() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)

  const [selectedPatient, setSelectedPatient] =
    useState<PatientDetails | null>(null)

  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")

  const [loading, setLoading] = useState(false)
  const [detailsLoading, setDetailsLoading] = useState(false)

  const [error, setError] = useState("")
  const [modalError, setModalError] = useState("")
  const [detailsError, setDetailsError] = useState("")

  const [showRegister, setShowRegister] = useState(false)
  const [editing, setEditing] = useState(false)

  // Registration & Edit Form State
  const [name, setName] = useState("")
  const [age, setAge] = useState("")
  const [gender, setGender] = useState("")
  const [phone, setPhone] = useState("")
  const [place, setPlace] = useState("")
  const [problem, setProblem] = useState("")
  const [doctorReferral, setDoctorReferral] = useState("")

  const [saving, setSaving] = useState(false)
  const [branchVersion, setBranchVersion] = useState(0)

  // Diagnostic Reports State
  const [uploadingReport, setUploadingReport] = useState(false)
  const [reportFeedback, setReportFeedback] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)
  const [deletingReportId, setDeletingReportId] = useState<string | null>(null)
  const [confirmDeleteReport, setConfirmDeleteReport] = useState<PatientReport | null>(null)
  const [activeReportOperation, setActiveReportOperation] = useState<string | null>(null)

  useEffect(() => {
    if (!reportFeedback) return
    const timer = setTimeout(() => {
      setReportFeedback(null)
    }, 5000)
    return () => clearTimeout(timer)
  }, [reportFeedback])

  // Listen for branch changes across the application
  useEffect(() => {
    const handleBranchChange = () => {
      setPage(1)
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

  // Reset to page 1 whenever debounced search query changes
  useEffect(() => {
    setPage(1)
  }, [debouncedSearch])

  // Fetch patients when page, limit, search, or branch changes
  useEffect(() => {
    loadPatients()
  }, [page, limit, debouncedSearch, branchVersion])

  const loadPatients = async () => {
    try {
      setLoading(true)
      setError("")

      const branchId = getSelectedBranchId()

      const response = await api.get<{
        success: boolean
        count: number
        total?: number
        page?: number
        limit?: number
        totalPages?: number
        patients: Patient[]
      }>("/api/patients", {
        params: {
          branchId: branchId || undefined,
          search: debouncedSearch || undefined,
          page,
          limit,
        },
      })

      const fetchedPatients = response.patients || []
      setPatients(fetchedPatients)

      const total =
        response.total !== undefined
          ? response.total
          : response.count || fetchedPatients.length
      setTotalCount(total)

      const pages =
        response.totalPages !== undefined
          ? response.totalPages
          : Math.max(1, Math.ceil(total / limit))
      setTotalPages(pages)
    } catch (err) {
      console.error(err)
      setError(
        err instanceof Error ? err.message : "Failed to fetch patients",
      )
      setPatients([])
      setTotalCount(0)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }

  const loadPatientDetails = async (patientNumber: string) => {
    try {
      setDetailsLoading(true)
      setDetailsError("")

      const data = await patientsApi.getByNumber(patientNumber)
      setSelectedPatient(data.patient as PatientDetails)
    } catch (err) {
      console.error(err)
      setDetailsError(
        err instanceof Error
          ? err.message
          : "Failed to fetch patient details",
      )
    } finally {
      setDetailsLoading(false)
    }
  }

  const totalVisits = selectedPatient?.visits?.length || 0

  const totalRevenue =
    selectedPatient?.visits?.reduce(
      (sum, visit) => sum + Number(visit.amount || 0),
      0,
    ) || 0

  const openPatient = (patient: Patient) => {
    setSelectedPatient(null)
    setEditing(false)
    loadPatientDetails(patient.patientNumber)
  }

  const clearForm = () => {
    setName("")
    setAge("")
    setGender("")
    setPhone("")
    setPlace("")
    setProblem("")
    setDoctorReferral("")
    setModalError("")
  }

  const openRegisterModal = () => {
    clearForm()
    setError("")
    setShowRegister(true)
  }

  const registerPatient = async () => {
    const validationError = validatePatientInput({ name, age, gender, phone })
    if (validationError) {
      setModalError(validationError)
      return
    }

    const branchId = getRegistrationBranchId()
    if (!branchId) {
      setModalError(
        "No branch is selected. Please select a branch to register the patient.",
      )
      return
    }

    try {
      setSaving(true)
      setModalError("")

      const data = await patientsApi.create({
        name: name.trim(),
        age: Number(age),
        gender,
        phone: phone.trim(),
        place: place.trim(),
        problem: problem.trim(),
        doctorReferral: doctorReferral.trim(),
        branchId,
      })

      clearForm()
      setShowRegister(false)
      setPage(1)
      await loadPatients()
      await loadPatientDetails(data.patient.patientNumber)
    } catch (err) {
      console.error(err)
      setModalError(
        err instanceof Error
          ? err.message
          : "Patient registration failed",
      )
    } finally {
      setSaving(false)
    }
  }

  const startEditing = () => {
    if (!selectedPatient) return

    setName(selectedPatient.name)
    setAge(String(selectedPatient.age))
    setGender(selectedPatient.gender)
    setPhone(selectedPatient.phone)
    setPlace(selectedPatient.place || "")
    setProblem(selectedPatient.problem || "")
    setDoctorReferral(selectedPatient.doctorReferral || "")
    setDetailsError("")
    setEditing(true)
  }

  const updatePatient = async () => {
    if (!selectedPatient) return

    const validationError = validatePatientInput({ name, age, gender, phone })
    if (validationError) {
      setDetailsError(validationError)
      return
    }

    try {
      setSaving(true)
      setDetailsError("")

      await patientsApi.update(selectedPatient.patientNumber, {
        name: name.trim(),
        age: Number(age),
        gender,
        phone: phone.trim(),
        place: place.trim(),
        problem: problem.trim(),
        doctorReferral: doctorReferral.trim(),
      })

      setEditing(false)
      await loadPatients()
      await loadPatientDetails(selectedPatient.patientNumber)
    } catch (err) {
      console.error(err)
      setDetailsError(
        err instanceof Error ? err.message : "Failed to update patient",
      )
    } finally {
      setSaving(false)
    }
  }

  const archivePatient = async () => {
    if (!selectedPatient) return

    const confirmed = window.confirm(
      `Archive ${selectedPatient.patientNumber} - ${selectedPatient.name}?`,
    )
    if (!confirmed) return

    try {
      await patientsApi.archive(selectedPatient.patientNumber)
      setSelectedPatient(null)
      await loadPatients()
    } catch (err) {
      console.error(err)
      setError(
        err instanceof Error ? err.message : "Failed to archive patient",
      )
    }
  }

  const handleReportUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !selectedPatient) return

    e.target.value = ""

    const extension = file.name.split(".").pop()?.toLowerCase()
    if (file.type !== "application/pdf" && extension !== "pdf") {
      setReportFeedback({ type: "error", text: "Only PDF files are allowed." })
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setReportFeedback({ type: "error", text: "File size exceeds the 10 MB limit." })
      return
    }

    setUploadingReport(true)
    setReportFeedback(null)
    try {
      const res = await patientReportsApi.upload(selectedPatient.patientNumber, file)
      if (res && res.success) {
        setReportFeedback({
          type: "success",
          text: `Report "${file.name}" uploaded successfully.`,
        })
        await loadPatientDetails(selectedPatient.patientNumber)
        loadPatients()
      } else {
        setReportFeedback({
          type: "error",
          text: res?.message || "Failed to upload report.",
        })
      }
    } catch (err: any) {
      setReportFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Error uploading report.",
      })
    } finally {
      setUploadingReport(false)
    }
  }

  const handleReportDelete = async () => {
    if (!confirmDeleteReport || !selectedPatient) return

    setDeletingReportId(confirmDeleteReport.id)
    try {
      const res = await patientReportsApi.delete(confirmDeleteReport.id)
      if (res && res.success) {
        setReportFeedback({
          type: "success",
          text: `Report "${confirmDeleteReport.originalName}" deleted successfully.`,
        })
        setConfirmDeleteReport(null)
        await loadPatientDetails(selectedPatient.patientNumber)
        loadPatients()
      } else {
        setReportFeedback({
          type: "error",
          text: res?.message || "Failed to delete report.",
        })
      }
    } catch (err: any) {
      setReportFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Error deleting report.",
      })
    } finally {
      setDeletingReportId(null)
    }
  }

  const handleReportOpen = async (reportId: string) => {
    setActiveReportOperation(reportId)
    try {
      await patientReportsApi.openFile(reportId)
    } catch (err: any) {
      setReportFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to open report.",
      })
    } finally {
      setActiveReportOperation(null)
    }
  }

  const handleReportDownload = async (reportId: string, filename: string) => {
    setActiveReportOperation(reportId)
    try {
      await patientReportsApi.downloadFile(reportId, filename)
    } catch (err: any) {
      setReportFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to download report.",
      })
    } finally {
      setActiveReportOperation(null)
    }
  }

  return (
    <>
      <div className="space-y-5">
        {/* PAGE HEADER */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">
              PATIENT MANAGEMENT
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              Patients
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Search, register and manage clinic patients across branches.
            </p>
          </div>

          <button
            type="button"
            onClick={openRegisterModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition"
          >
            <UserRound size={18} />
            Register Patient
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}

        {/* MAIN CONTENT */}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          {/* MAIN AREA */}
          <div className="min-w-0">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4">
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  Search Patient
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Search by patient ID, name, phone, or place.
                </p>
              </div>

              <div className="relative">
                <Search
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search SP1, PP1, KP1, patient name, phone, place..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-10 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    title="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* EMPTY MAIN AREA */}
            {!selectedPatient && (
              <div className="mt-5 flex min-h-[430px] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
                <div className="max-w-sm">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                    <Users size={28} />
                  </div>
                  <h2 className="mt-5 text-lg font-semibold text-slate-900 dark:text-white">
                    Select a patient
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                    Select a patient from the list on the right to view their complete profile, consultation details, and visit history.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* PATIENT LIST */}
          <aside className="h-fit overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 flex flex-col">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900 dark:text-white">
                    All Patients
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {totalCount} active {totalCount === 1 ? "patient" : "patients"}
                  </p>
                </div>

                <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                  <Users size={17} />
                </div>
              </div>
            </div>

            <div className="max-h-[calc(100vh-340px)] min-h-[200px] overflow-y-auto">
              {loading ? (
                <div className="p-5 text-center text-sm text-slate-500">
                  Loading patients...
                </div>
              ) : patients.length === 0 ? (
                <div className="p-5 text-center text-sm text-slate-500">
                  {debouncedSearch
                    ? "No matching patients found."
                    : "No patients found."}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {patients.map((patient) => (
                    <button
                      key={patient.id}
                      type="button"
                      onClick={() => openPatient(patient)}
                      className={`flex w-full items-center gap-3 p-3.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800 ${
                        selectedPatient?.patientNumber === patient.patientNumber
                          ? "bg-blue-50 dark:bg-blue-950/30"
                          : ""
                      }`}
                    >
                      {/* Patient Number Avatar - Preserves Complete ID like SP1, PP1, KP1 */}
                      <div className="flex h-10 min-w-[2.75rem] px-1.5 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xs font-bold text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                        {patient.patientNumber}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {patient.name}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {patient.patientNumber} • {patient.age} yrs
                          {patient.registeredBranch?.name
                            ? ` • ${patient.registeredBranch.name}`
                            : ""}
                        </p>
                      </div>

                      <ChevronRight
                        size={17}
                        className="shrink-0 text-slate-400"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* PAGINATION CONTROLS */}
            <div className="border-t border-slate-200 p-3 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span>
                  Page <span className="font-semibold">{page}</span> of{" "}
                  <span className="font-semibold">{Math.max(1, totalPages)}</span>
                </span>

                <div className="flex items-center gap-1.5">
                  <select
                    value={limit}
                    onChange={(e) => {
                      setLimit(Number(e.target.value))
                      setPage(1)
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs outline-none dark:border-slate-700 dark:bg-slate-800"
                    title="Items per page"
                  >
                    <option value={20}>20 / page</option>
                    <option value={50}>50 / page</option>
                    <option value={100}>100 / page</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1 || loading}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 transition"
                    title="Previous Page"
                  >
                    <ChevronLeft size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages || loading}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 transition"
                    title="Next Page"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* REGISTER MODAL */}
      {showRegister && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Register New Patient
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Create a permanent patient profile with branch sequence.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowRegister(false)}
                className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5">
              {modalError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                  {modalError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Patient Name *
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name (2-100 characters)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Age *
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="125"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="Age (0-125 years)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Gender *
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white outline-none focus:border-blue-500"
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Phone Number *
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-15 digit phone number"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Place / Town
                  </label>
                  <input
                    value={place}
                    onChange={(e) => setPlace(e.target.value)}
                    placeholder="Residential place or town"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Doctor Referral
                  </label>
                  <input
                    value={doctorReferral}
                    onChange={(e) => setDoctorReferral(e.target.value)}
                    placeholder="Referring doctor or hospital"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Problem / Condition
                  </label>
                  <textarea
                    value={problem}
                    onChange={(e) => setProblem(e.target.value)}
                    placeholder="Primary complaint, symptoms or medical history"
                    rows={3}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 p-5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowRegister(false)}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={registerPatient}
                disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition"
              >
                {saving ? "Registering..." : "Register Patient"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PATIENT DETAIL MODAL */}
      {(selectedPatient || detailsLoading) && (
        <div className="fixed inset-0 z-[110] overflow-y-auto bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6">
          <div className="mx-auto min-h-full max-w-6xl py-2 sm:py-5">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
              {/* DETAIL HEADER */}
              <div className="flex items-start justify-between border-b border-slate-200 p-5 sm:p-7 dark:border-slate-800">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                    <UserRound size={27} />
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      Patient Profile
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                      {selectedPatient?.name || "Loading..."}
                    </h2>
                    {selectedPatient && (
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {selectedPatient.patientNumber}
                        {selectedPatient.registeredBranch?.name
                          ? ` • Registered at ${selectedPatient.registeredBranch.name}`
                          : ""}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPatient(null)}
                  className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  title="Close Profile"
                >
                  <X size={22} />
                </button>
              </div>

              {detailsLoading ? (
                <div className="p-12 text-center text-sm text-slate-500">
                  Loading patient details...
                </div>
              ) : selectedPatient ? (
                <>
                  {/* PATIENT DETAILS */}
                  <div className="p-5 sm:p-7">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <InfoItem
                        label="Patient ID"
                        value={selectedPatient.patientNumber}
                      />

                      <InfoItem
                        label="Registration Branch"
                        value={
                          selectedPatient.registeredBranch?.name ||
                          selectedPatient.registeredBranch?.branchCode ||
                          "—"
                        }
                      />

                      <InfoItem
                        label="Age"
                        value={`${selectedPatient.age} years`}
                      />

                      <InfoItem
                        label="Gender"
                        value={selectedPatient.gender}
                      />

                      <InfoItem
                        label="Phone"
                        value={selectedPatient.phone}
                      />

                      <InfoItem
                        label="Registered Date"
                        value={formatDate(selectedPatient.registeredAt)}
                      />

                      <InfoItem
                        label="Place"
                        value={selectedPatient.place || "—"}
                      />

                      <InfoItem
                        label="Doctor Referral"
                        value={selectedPatient.doctorReferral || "—"}
                      />

                      <InfoItem
                        label="Chief Complaint / Problem"
                        value={selectedPatient.problem || "—"}
                      />
                    </div>

                    {/* SUMMARY CARDS */}
                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-800/60">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                              Total Treatment Visits
                            </p>
                            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                              {totalVisits}
                            </p>
                          </div>
                          <CalendarDays className="text-blue-600 dark:text-blue-400" />
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-800/60">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                              Total Treatment Revenue
                            </p>
                            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                              ₹{totalRevenue.toFixed(2)}
                            </p>
                          </div>
                          <IndianRupee className="text-green-600 dark:text-green-400" />
                        </div>
                      </div>
                    </div>

                    {detailsError && (
                      <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
                        {detailsError}
                      </div>
                    )}

                    {/* TREATMENT VISIT HISTORY */}
                    <div className="mt-7">
                      <div className="mb-3 flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold text-slate-900 dark:text-white">
                            Treatment Visit History
                          </h3>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Daily physiotherapy treatments and payments across clinics
                          </p>
                        </div>
                      </div>

                      {selectedPatient.visits &&
                      selectedPatient.visits.length > 0 ? (
                        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                          <table className="w-full min-w-[650px] text-left text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800">
                              <tr className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                <th className="px-4 py-3">S.No</th>
                                <th className="px-4 py-3">Date</th>
                                <th className="px-4 py-3">Branch</th>
                                <th className="px-4 py-3">Treatment</th>
                                <th className="px-4 py-3">Amount</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                              {selectedPatient.visits.map((visit, index) => (
                                <tr
                                  key={visit.id}
                                  className="text-slate-700 dark:text-slate-300"
                                >
                                  <td className="px-4 py-4 font-medium">
                                    {index + 1}
                                  </td>
                                  <td className="px-4 py-4">
                                    {formatDate(visit.visitDate)}
                                  </td>
                                  <td className="px-4 py-4 font-medium text-slate-900 dark:text-white">
                                    {visit.branch?.name || "—"}
                                  </td>
                                  <td className="px-4 py-4">
                                    {visit.treatments}
                                  </td>
                                  <td className="px-4 py-4 font-semibold text-green-600 dark:text-green-400">
                                    ₹{Number(visit.amount).toFixed(2)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                          No treatment visits recorded yet.
                        </div>
                      )}
                    </div>

                    {/* INITIAL CONSULTATION / OP RECORDS */}
                    <div className="mt-7">
                      <div className="mb-3 flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold text-slate-900 dark:text-white">
                            Initial Consultation / OP Records
                          </h3>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Clinical consultation and referral history
                          </p>
                        </div>
                      </div>

                      {selectedPatient.opRecords &&
                      selectedPatient.opRecords.length > 0 ? (
                        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                          <table className="w-full min-w-[650px] text-left text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800">
                              <tr className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                <th className="px-4 py-3">S.No</th>
                                <th className="px-4 py-3">Date</th>
                                <th className="px-4 py-3">Branch</th>
                                <th className="px-4 py-3">Problem / Diagnosis</th>
                                <th className="px-4 py-3">Referral</th>
                                <th className="px-4 py-3">Amount</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                              {selectedPatient.opRecords.map((op, index) => (
                                <tr
                                  key={op.id}
                                  className="text-slate-700 dark:text-slate-300"
                                >
                                  <td className="px-4 py-4 font-medium">
                                    {index + 1}
                                  </td>
                                  <td className="px-4 py-4">
                                    {formatDate(op.opDate)}
                                  </td>
                                  <td className="px-4 py-4 font-medium text-slate-900 dark:text-white">
                                    {op.branch?.name || "—"}
                                  </td>
                                  <td className="px-4 py-4">
                                    {op.problem || "—"}
                                  </td>
                                  <td className="px-4 py-4">
                                    {op.doctorReferral || "—"}
                                  </td>
                                  <td className="px-4 py-4 font-semibold text-green-600 dark:text-green-400">
                                    ₹{Number(op.amount || 0).toFixed(2)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                          No initial consultation/OP records found.
                        </div>
                      )}
                    </div>

                    {/* DIAGNOSTIC REPORTS SECTION */}
                    <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
                      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                            <FileText size={18} />
                          </div>
                          <div>
                            <h3 className="font-bold text-slate-900 dark:text-white">
                              Diagnostic Reports
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Radiology, MRI, ultrasound scans, and clinical test files (PDF only, max 10 MB).
                            </p>
                          </div>
                        </div>

                        {/* Upload Button */}
                        <div>
                          <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 ${uploadingReport ? "opacity-50 pointer-events-none" : ""}`}>
                            {uploadingReport ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Upload size={14} />
                            )}
                            <span>{uploadingReport ? "Uploading..." : "Upload Report"}</span>
                            <input
                              type="file"
                              accept=".pdf,application/pdf"
                              disabled={uploadingReport}
                              onChange={handleReportUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>

                      {/* Feedback Toast */}
                      {reportFeedback && (
                        <div
                          className={`mb-4 flex items-center justify-between rounded-xl border p-3 text-xs font-medium ${
                            reportFeedback.type === "success"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {reportFeedback.type === "success" ? (
                              <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <AlertCircle size={16} className="text-rose-600 dark:text-rose-400" />
                            )}
                            <span>{reportFeedback.text}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setReportFeedback(null)}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      )}

                      {/* Reports List */}
                      {selectedPatient.reports && selectedPatient.reports.length > 0 ? (
                        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                          <table className="w-full min-w-[600px] text-left text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800">
                              <tr className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                <th className="px-4 py-3">Report Document</th>
                                <th className="px-4 py-3">Uploaded Date</th>
                                <th className="px-4 py-3">File Size</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                              {selectedPatient.reports.map((report) => (
                                <tr
                                  key={report.id}
                                  className="text-slate-700 transition hover:bg-slate-50/75 dark:text-slate-300 dark:hover:bg-slate-800/40"
                                >
                                  <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-white">
                                    <div className="flex items-center gap-2.5">
                                      <FileText size={16} className="shrink-0 text-rose-500" />
                                      <span className="truncate max-w-[280px]" title={report.originalName}>
                                        {report.originalName}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                                    {formatDate(report.createdAt)}
                                  </td>
                                  <td className="px-4 py-3.5 text-xs font-mono text-slate-500 dark:text-slate-400">
                                    {formatFileSize(report.fileSize)}
                                  </td>
                                  <td className="px-4 py-3.5 text-right">
                                    <div className="flex items-center justify-end gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handleReportOpen(report.id)}
                                        disabled={activeReportOperation === report.id}
                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                        title="View report in new tab"
                                      >
                                        {activeReportOperation === report.id ? (
                                          <Loader2 size={13} className="animate-spin text-blue-600" />
                                        ) : (
                                          <Eye size={13} />
                                        )}
                                        <span>View</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => handleReportDownload(report.id, report.originalName)}
                                        disabled={activeReportOperation === report.id}
                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                        title="Download report"
                                      >
                                        <Download size={13} />
                                        <span>Download</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteReport(report)}
                                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 shadow-sm transition hover:bg-rose-50 dark:border-rose-900/50 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/30"
                                        title="Delete report"
                                      >
                                        <Trash2 size={13} />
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
                        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                          <FileText size={24} className="mx-auto mb-2 text-slate-400 dark:text-slate-500" />
                          <p className="font-semibold text-slate-700 dark:text-slate-300">
                            No diagnostic reports attached.
                          </p>
                          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                            Use the Upload Report button above to attach radiology or lab reports (PDF, max 10 MB).
                          </p>
                        </div>
                      )}
                    </div>

                    {/* ACTIONS */}
                    <div className="mt-7 flex flex-wrap justify-end gap-3">
                      <button
                        type="button"
                        onClick={startEditing}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 transition"
                      >
                        <Edit3 size={17} />
                        Edit Profile
                      </button>

                      <button
                        type="button"
                        onClick={archivePatient}
                        className="flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/30 transition"
                      >
                        <Trash2 size={17} />
                        Archive
                      </button>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editing && selectedPatient && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800">
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">
                  Edit Patient Profile
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedPatient.patientNumber} • Registered at{" "}
                  {selectedPatient.registeredBranch?.name || "Clinic"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-xl p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5">
              {detailsError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                  {detailsError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Patient Name *
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Patient name (2-100 characters)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Age *
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="125"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="Age (0-125 years)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Gender *
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white outline-none focus:border-blue-500"
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Phone *
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-15 digit phone"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Place
                  </label>
                  <input
                    value={place}
                    onChange={(e) => setPlace(e.target.value)}
                    placeholder="Place / town"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Doctor Referral
                  </label>
                  <input
                    value={doctorReferral}
                    onChange={(e) => setDoctorReferral(e.target.value)}
                    placeholder="Doctor referral"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Problem / Condition
                  </label>
                  <textarea
                    value={problem}
                    onChange={(e) => setProblem(e.target.value)}
                    placeholder="Problem description"
                    rows={3}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 p-5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={updatePatient}
                disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE REPORT CONFIRMATION MODAL */}
      {confirmDeleteReport && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                <Trash2 size={20} />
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
                <strong>Warning:</strong> This will remove the physical PDF file from the server and delete its database reference. This action cannot be undone.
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
                onClick={handleReportDelete}
                disabled={deletingReportId !== null}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50"
              >
                {deletingReportId !== null && <Loader2 size={13} className="animate-spin" />}
                <span>{deletingReportId !== null ? "Deleting..." : "Delete Report"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function InfoItem({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-semibold text-slate-800 dark:text-slate-200">
        {value}
      </p>
    </div>
  )
}

export default Patients
