import { useEffect, useState } from "react"
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Search,
  Users,
  IndianRupee,
} from "lucide-react"

type Treatment = {
  id: string
  name: string
}

type Patient = {
  id: string
  patientNumber: string
  name: string
  age: number
  gender: string
  phone: string
}

type DailyVisit = {
  id: string
  visitDate: string
  treatments: string
  amount: number
  patient: Patient
  branch?: {
    name: string
  }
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

function DailyOP() {
  const [selectedDate, setSelectedDate] = useState(getToday())

  const [searchNumber, setSearchNumber] = useState("")
  const [patient, setPatient] = useState<Patient | null>(null)

  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [selectedTreatments, setSelectedTreatments] = useState<string[]>([])

  const [amount, setAmount] = useState("")
  const [notes, setNotes] = useState("")

  const [dailyVisits, setDailyVisits] = useState<DailyVisit[]>([])
  const [totalRevenue, setTotalRevenue] = useState(0)

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const user = JSON.parse(
    localStorage.getItem("saadhana_user") || "{}",
  )

  const branchId = user.branchId

  useEffect(() => {
    fetchTreatments()
  }, [])

  useEffect(() => {
    fetchDailyPatients()
  }, [selectedDate, branchId])

  const fetchTreatments = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/treatments",
      )

      const data = await response.json()

      if (data.success) {
        setTreatments(data.treatments || [])
      }
    } catch (error) {
      console.error("Failed to fetch treatments", error)
    }
  }

  const fetchDailyPatients = async () => {
    try {
      setLoading(true)
      setError("")

      let url =
        `http://localhost:5000/api/patients/daily/by-date?date=${selectedDate}`

      if (branchId) {
        url += `&branchId=${branchId}`
      }

      const response = await fetch(url)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch daily patients",
        )
      }

      setDailyVisits(data.visits || [])
      setTotalRevenue(Number(data.totalRevenue || 0))
    } catch (error) {
      console.error(error)

      setError(
        error instanceof Error
          ? error.message
          : "Failed to fetch daily patients",
      )

      setDailyVisits([])
      setTotalRevenue(0)
    } finally {
      setLoading(false)
    }
  }

  const searchPatient = async () => {
    if (!searchNumber.trim()) {
      setError("Enter a patient number")
      return
    }

    try {
      setError("")
      setMessage("")

      const response = await fetch(
        `http://localhost:5000/api/patients/${searchNumber.trim()}`,
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Patient not found")
      }

      setPatient(data.patient)
      setMessage("Patient found")
    } catch (error) {
      setPatient(null)

      setError(
        error instanceof Error
          ? error.message
          : "Patient not found",
      )
    }
  }

  const toggleTreatment = (id: string) => {
    setSelectedTreatments((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id)
      }

      return [...current, id]
    })
  }

  const saveVisit = async () => {
    if (!patient) {
      setError("Search and select a patient first")
      return
    }

    if (!branchId) {
      setError(
        "No branch is selected for this login",
      )
      return
    }

    if (selectedTreatments.length === 0) {
      setError("Select at least one treatment")
      return
    }

    if (!amount || Number(amount) < 0) {
      setError("Enter a valid amount")
      return
    }

    try {
      setSaving(true)
      setError("")
      setMessage("")

      const response = await fetch(
        `http://localhost:5000/api/patients/${patient.patientNumber}/visits`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            patientNumber: patient.patientNumber,

            branchId,

            // IMPORTANT:
            // Save the date selected in the calendar.
            visitDate: selectedDate,

            treatments: selectedTreatments,

            // Actual amount charged.
            amount: Number(amount),

            notes,
          }),
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to record patient visit",
        )
      }

      setMessage(
        `Visit recorded for ${formatDate(selectedDate)}`,
      )

      setSelectedTreatments([])
      setAmount("")
      setNotes("")

      await fetchDailyPatients()
    } catch (error) {
      console.error(error)

      setError(
        error instanceof Error
          ? error.message
          : "Failed to record patient visit",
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
          DAILY PATIENTS
        </p>

        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
          Daily Patients Manager
        </h1>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage returning patients, treatments and daily revenue.
        </p>
      </div>

      {/* Date Selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
              <CalendarDays size={22} />
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Selected Date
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

      {/* Add Daily Visit */}
      <div className="grid gap-6 xl:grid-cols-[1fr_1.3fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5">
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Add Patient Visit
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              For returning patients only.
            </p>
          </div>

          {/* Patient Search */}
          <div className="flex gap-2">
            <input
              value={searchNumber}
              onChange={(e) =>
                setSearchNumber(e.target.value)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  searchPatient()
                }
              }}
              placeholder="Enter P-number e.g. P1"
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            <button
              type="button"
              onClick={searchPatient}
              className="rounded-xl bg-blue-600 px-4 text-white hover:bg-blue-700"
            >
              <Search size={20} />
            </button>
          </div>

          {/* Patient */}
          {patient && (
            <div className="mt-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
              <p className="font-semibold text-slate-900 dark:text-white">
                {patient.patientNumber} — {patient.name}
              </p>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Age: {patient.age} • {patient.gender} •{" "}
                {patient.phone}
              </p>
            </div>
          )}

          {/* Treatments */}
          <div className="mt-5">
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Treatments
            </label>

            <div className="grid gap-2 sm:grid-cols-2">
              {treatments.map((treatment) => {
                const selected =
                  selectedTreatments.includes(
                    treatment.id,
                  )

                return (
                  <button
                    key={treatment.id}
                    type="button"
                    onClick={() =>
                      toggleTreatment(treatment.id)
                    }
                    className={`rounded-xl border px-3 py-3 text-left text-sm transition ${
                      selected
                        ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                        : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    }`}
                  >
                    {treatment.name}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Amount */}
          <div className="mt-5">
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Actual Amount Charged
            </label>

            <div className="relative">
              <IndianRupee
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="number"
                min="0"
                value={amount}
                onChange={(e) =>
                  setAmount(e.target.value)
                }
                placeholder="Enter amount"
                className="w-full rounded-xl border border-slate-200 py-3 pl-9 pr-4 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Enter the actual amount charged to this patient.
            </p>
          </div>

          {/* Notes */}
          <div className="mt-5">
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Notes
            </label>

            <textarea
              value={notes}
              onChange={(e) =>
                setNotes(e.target.value)
              }
              rows={3}
              placeholder="Optional visit notes"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <button
            type="button"
            onClick={saveVisit}
            disabled={saving}
            className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? "Saving..."
              : `Save Visit for ${formatDate(selectedDate)}`}
          </button>
        </div>

        {/* Summary */}
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Patients
                  </p>

                  <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                    {dailyVisits.length}
                  </p>
                </div>

                <Users className="text-blue-600" />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Revenue
                  </p>

                  <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                    ₹{totalRevenue.toFixed(2)}
                  </p>
                </div>

                <IndianRupee className="text-green-600" />
              </div>
            </div>
          </div>

          {/* Daily List */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 p-5 dark:border-slate-800">
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Patients on {formatDate(selectedDate)}
              </h2>
            </div>

            {loading ? (
              <div className="p-6 text-sm text-slate-500">
                Loading patients...
              </div>
            ) : dailyVisits.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                No patients recorded for this date.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {dailyVisits.map((visit) => (
                  <div
                    key={visit.id}
                    className="p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {visit.patient.patientNumber} —{" "}
                          {visit.patient.name}
                        </p>

                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          {visit.patient.phone}
                        </p>

                        <p className="mt-2 text-sm text-blue-600 dark:text-blue-400">
                          {visit.treatments}
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="font-bold text-slate-900 dark:text-white">
                          ₹{Number(visit.amount).toFixed(2)}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {new Date(
                            visit.visitDate,
                          ).toLocaleDateString(
                            "en-IN",
                          )}
                        </p>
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

export default DailyOP