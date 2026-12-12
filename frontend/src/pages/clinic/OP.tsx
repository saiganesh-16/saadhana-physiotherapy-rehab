import { useEffect, useState } from "react"
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  IndianRupee,
  UserPlus,
  Users,
} from "lucide-react"
import {
  opApi,
  patientsApi,
  getSelectedBranchId,
  getStoredUser,
  getCachedBranches,
  branchesApi,
} from "../../lib/api"
import type { OPRecord, Branch } from "../../lib/api"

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

function getToday() {
  const date = new Date()

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

function formatDate(dateString: string) {
  const date = new Date(`${dateString}T12:00:00`)

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

function changeDate(dateString: string, days: number) {
  const date = new Date(`${dateString}T12:00:00`)

  date.setDate(date.getDate() + days)

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

function OP() {
  const [selectedDate, setSelectedDate] = useState(getToday())

  const [name, setName] = useState("")
  const [age, setAge] = useState("")
  const [gender, setGender] = useState("")
  const [phone, setPhone] = useState("")
  const [place, setPlace] = useState("")
  const [problem, setProblem] = useState("")
  const [doctorReferral, setDoctorReferral] = useState("")
  const [notes, setNotes] = useState("")
  const [amount, setAmount] = useState("200") // Standard first consultation fee default

  const [records, setRecords] = useState<OPRecord[]>([])
  const [totalRevenue, setTotalRevenue] = useState(0)

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const [branchVersion, setBranchVersion] = useState(0)

  // Branch and user context
  const user = getStoredUser()
  const isMasterDoctor = user?.role === "MASTER_DOCTOR"
  const selectedNavbarBranchId = getSelectedBranchId() // "" if ALL branches
  const isAllBranchesSelected = isMasterDoctor && !selectedNavbarBranchId

  const [branches, setBranches] = useState<Branch[]>(() => getCachedBranches())
  const [formBranchId, setFormBranchId] = useState("")

  // Keep branches synchronized
  useEffect(() => {
    const cached = getCachedBranches()
    if (cached.length > 0) {
      setBranches(cached)
    } else {
      branchesApi
        .getAll()
        .then((res) => {
          if (res.branches) setBranches(res.branches)
        })
        .catch(console.error)
    }
  }, [branchVersion])

  // Listen for branch changes across the application
  useEffect(() => {
    const handleBranchChange = () => {
      setBranchVersion((v) => v + 1)
    }

    window.addEventListener("saadhana_branch_changed", handleBranchChange)
    window.addEventListener("storage", handleBranchChange)

    return () => {
      window.removeEventListener("saadhana_branch_changed", handleBranchChange)
      window.removeEventListener("storage", handleBranchChange)
    }
  }, [])

  useEffect(() => {
    fetchOPRecords()
  }, [selectedDate, branchVersion])

  // Effective registration branch:
  // When Master Doctor views "ALL Branches", formBranchId must be explicitly chosen.
  // Otherwise, use the navbar selected branch (or assigned user branch).
  const effectiveBranchId = isAllBranchesSelected
    ? formBranchId
    : (selectedNavbarBranchId || user?.branchId || "")

  const effectiveBranch = branches.find((b) => b.id === effectiveBranchId)

  const fetchOPRecords = async () => {
    try {
      setLoading(true)
      setError("")

      const currentBranch = getSelectedBranchId()
      const data = await opApi.getByDate(
        selectedDate,
        currentBranch || undefined,
      )

      setRecords(data.records || [])
      setTotalRevenue(Number(data.totalRevenue || 0))
    } catch (error) {
      console.error(error)

      setError(
        error instanceof Error
          ? error.message
          : "Failed to fetch OP records",
      )

      setRecords([])
      setTotalRevenue(0)
    } finally {
      setLoading(false)
    }
  }

  const clearForm = () => {
    setName("")
    setAge("")
    setGender("")
    setPhone("")
    setPlace("")
    setProblem("")
    setDoctorReferral("")
    setNotes("")
    setAmount("200")
  }

  const registerOP = async () => {
    const validationError = validatePatientInput({
      name,
      age,
      gender,
      phone,
    })

    if (validationError) {
      setError(validationError)
      return
    }

    if (!effectiveBranchId) {
      if (isAllBranchesSelected) {
        setError("Please select a registration branch for the new patient.")
      } else {
        setError("No branch is selected for this login.")
      }
      return
    }

    const trimmedAmount = String(amount ?? "").trim()
    if (trimmedAmount === "") {
      setError("Please enter the consultation fee (enter 0 for complimentary consultation).")
      return
    }

    const parsedAmount = Number(trimmedAmount)
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
      setError("Consultation fee must be a valid non-negative number.")
      return
    }

    if (parsedAmount > 10000000) {
      setError("Consultation fee is too large.")
      return
    }

    try {
      setSaving(true)
      setError("")
      setMessage("")

      /*
       * STEP 1
       * Create the patient.
       */
      const patientData = await patientsApi.create({
        name: name.trim(),
        age: Number(age),
        gender,
        phone: phone.trim(),
        place: place.trim() || undefined,
        problem: problem.trim() || undefined,
        doctorReferral: doctorReferral.trim() || undefined,
        branchId: effectiveBranchId,
      })

      const createdPatient = patientData.patient
      const patientNumber = createdPatient.patientNumber

      /*
       * STEP 2
       * Create the OP record using
       * the DATE SELECTED IN THE CALENDAR and ENTERED AMOUNT.
       */
      try {
        await opApi.create({
          patientNumber,
          branchId: effectiveBranchId,
          // IMPORTANT:
          // This is the selected calendar date.
          opDate: selectedDate,
          problem: problem.trim() || undefined,
          doctorReferral: doctorReferral.trim() || undefined,
          notes: notes.trim() || undefined,
          amount: parsedAmount,
        })
      } catch (opError) {
        // STEP 2 FAILED, BUT STEP 1 SUCCEEDED!
        console.error("OP record creation failed for patient:", patientNumber, opError)
        setError(
          `Patient ${patientNumber} (${createdPatient.name}) was registered successfully, but saving the OP consultation record encountered an issue (${
            opError instanceof Error ? opError.message : "OP record creation failed"
          }). The patient is safely stored in the clinic directory. Please open the Patients page to view details or add notes.`,
        )
        // Clear the form to prevent creating a duplicate patient on subsequent clicks
        clearForm()
        await fetchOPRecords()
        return
      }

      setMessage(
        `New patient ${patientNumber} registered successfully for ${formatDate(selectedDate)} at ${effectiveBranch?.name || "the clinic"} (Fee: ₹${parsedAmount.toFixed(2)}).`,
      )

      clearForm()

      await fetchOPRecords()
    } catch (error) {
      console.error(error)

      setError(
        error instanceof Error
          ? error.message
          : "New OP registration failed",
      )
    } finally {
      setSaving(false)
    }
  }

  const goPreviousDay = () => {
    setSelectedDate(
      changeDate(selectedDate, -1),
    )
  }

  const goNextDay = () => {
    setSelectedDate(
      changeDate(selectedDate, 1),
    )
  }

  const goToday = () => {
    setSelectedDate(getToday())
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
          OP REGISTRATION
        </p>

        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
          New OP Patients
        </h1>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Register first-time patients and maintain daily OP records.
        </p>
      </div>

      {/* Date Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
              <CalendarDays size={22} />
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                OP Date
              </p>

              <p className="font-semibold text-slate-900 dark:text-white">
                {formatDate(selectedDate)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={goPreviousDay}
              className="rounded-xl border border-slate-200 p-2.5 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <ChevronLeft size={20} />
            </button>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) =>
                setSelectedDate(e.target.value)
              }
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            <button
              type="button"
              onClick={goNextDay}
              className="rounded-xl border border-slate-200 p-2.5 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <ChevronRight size={20} />
            </button>

            <button
              type="button"
              onClick={goToday}
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Today
            </button>
          </div>
        </div>
      </div>

      {/* Messages */}
      {message && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/30 dark:text-green-400">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        {/* Registration Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
              <UserPlus size={21} />
            </div>

            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Register New Patient
              </h2>

              <p className="text-sm text-slate-500 dark:text-slate-400">
                First-time patient registration
                {effectiveBranch?.name && (
                  <span className="ml-1 text-slate-700 dark:text-slate-300">
                    at <strong>{effectiveBranch.name}</strong>
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Registration Branch Selector for Master Doctor in ALL Branches Mode */}
            {isAllBranchesSelected ? (
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-900 dark:text-white">
                  Registration Branch <span className="text-red-500">*</span>
                </label>
                <select
                  value={formBranchId}
                  onChange={(e) => setFormBranchId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">-- Select Branch for New Patient --</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.branchCode})
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                  Viewing All Branches. Please explicitly specify which clinic branch this new patient is registering at.
                </p>
              </div>
            ) : (
              <div className="sm:col-span-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                Registering patient at branch:{" "}
                <strong className="text-slate-900 dark:text-white">
                  {effectiveBranch?.name || "Assigned Branch"} ({effectiveBranch?.branchCode || ""})
                </strong>
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium">
                Patient Name <span className="text-red-500">*</span>
              </label>

              <input
                value={name}
                onChange={(e) =>
                  setName(e.target.value)
                }
                placeholder="Enter patient name"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Age <span className="text-red-500">*</span>
              </label>

              <input
                type="number"
                min="0"
                max="125"
                value={age}
                onChange={(e) =>
                  setAge(e.target.value)
                }
                placeholder="Age (0-125)"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Gender <span className="text-red-500">*</span>
              </label>

              <select
                value={gender}
                onChange={(e) =>
                  setGender(e.target.value)
                }
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">
                  Select gender
                </option>
                <option value="Male">
                  Male
                </option>
                <option value="Female">
                  Female
                </option>
                <option value="Other">
                  Other
                </option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Phone Number <span className="text-red-500">*</span>
              </label>

              <input
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value)
                }
                placeholder="10-15 digit phone"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Place
              </label>

              <input
                value={place}
                onChange={(e) =>
                  setPlace(e.target.value)
                }
                placeholder="Place / area"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium">
                Problem / Condition
              </label>

              <textarea
                value={problem}
                onChange={(e) =>
                  setProblem(e.target.value)
                }
                rows={3}
                placeholder="Enter patient's primary complaint / clinical problem"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium">
                Doctor Referral
              </label>

              <input
                value={doctorReferral}
                onChange={(e) =>
                  setDoctorReferral(
                    e.target.value,
                  )
                }
                placeholder="Referring doctor / hospital details"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium">
                Notes
              </label>

              <textarea
                value={notes}
                onChange={(e) =>
                  setNotes(e.target.value)
                }
                rows={2}
                placeholder="Optional clinical / administrative notes"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {/* Consultation Fee Input & Quick Presets */}
            <div className="sm:col-span-2">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label className="block text-sm font-medium text-slate-900 dark:text-white">
                  OP Consultation Fee (₹) <span className="text-red-500">*</span>
                </label>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-500 dark:text-slate-400">Presets:</span>
                  <button
                    type="button"
                    onClick={() => setAmount("0")}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      amount === "0"
                        ? "bg-green-600 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    ₹0 (Complimentary)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAmount("200")}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      amount === "200"
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    ₹200
                  </button>
                  <button
                    type="button"
                    onClick={() => setAmount("300")}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      amount === "300"
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    ₹300
                  </button>
                </div>
              </div>

              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-slate-400">
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter consultation fee"
                  className="w-full rounded-xl border border-slate-200 py-3 pl-8 pr-4 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Enter ₹0 for complimentary/camp evaluations. Standard initial consultation fee is ₹200.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={registerOP}
            disabled={saving}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <UserPlus size={19} />

            {saving
              ? "Registering..."
              : `Register OP for ${formatDate(selectedDate)}`}
          </button>
        </div>

        {/* Right Column: OP Revenue Summary & OP List */}
        <div className="space-y-6">
          {/* Summary Metric Cards */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    New OP Patients
                  </p>

                  <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                    {records.length}
                  </p>
                </div>

                <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                  <Users size={22} />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    OP Revenue
                  </p>

                  <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                    ₹{totalRevenue.toFixed(2)}
                  </p>
                </div>

                <div className="rounded-xl bg-green-50 p-3 text-green-600 dark:bg-green-950/40 dark:text-green-400">
                  <IndianRupee size={22} />
                </div>
              </div>
            </div>
          </div>

          {/* OP Patients List */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800">
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  OP Patients
                </h2>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {formatDate(selectedDate)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-1.5 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                  <Users size={16} />
                  <span className="font-semibold">
                    {records.length}
                  </span>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="p-6 text-sm text-slate-500">
                Loading OP records...
              </div>
            ) : records.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No new OP patients for this date.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {records.map((record) => (
                  <div
                    key={record.id}
                    className="p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {record.patient.patientNumber} —{" "}
                            {record.patient.name}
                          </p>

                          {record.branch?.name && (
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                              {record.branch.name}
                            </span>
                          )}
                        </div>

                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          Age: {record.patient.age} •{" "}
                          {record.patient.gender} •{" "}
                          {record.patient.phone}
                        </p>

                        {record.problem && (
                          <p className="mt-2 text-sm text-blue-600 dark:text-blue-400">
                            {record.problem}
                          </p>
                        )}

                        {record.doctorReferral && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Referral:{" "}
                            {record.doctorReferral}
                          </p>
                        )}

                        {record.notes && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Notes:{" "}
                            {record.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1">
                        <p className="text-base font-bold text-slate-900 dark:text-white">
                          ₹{Number(record.amount || 0).toFixed(2)}
                        </p>

                        <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700 dark:bg-green-950/30 dark:text-green-400">
                          New OP
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default OP
