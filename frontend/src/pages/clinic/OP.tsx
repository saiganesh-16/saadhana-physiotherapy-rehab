import { useEffect, useState } from "react"
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  Users,
} from "lucide-react"

type OPRecord = {
  id: string
  opDate: string
  problem?: string
  doctorReferral?: string
  patient: {
    patientNumber: string
    name: string
    age: number
    gender: string
    phone: string
  }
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

function OP() {
  const [selectedDate, setSelectedDate] = useState(getToday())

  const [name, setName] = useState("")
  const [age, setAge] = useState("")
  const [gender, setGender] = useState("")
  const [phone, setPhone] = useState("")
  const [place, setPlace] = useState("")
  const [problem, setProblem] = useState("")
  const [doctorReferral, setDoctorReferral] =
    useState("")
  const [notes, setNotes] = useState("")

  const [records, setRecords] = useState<OPRecord[]>([])

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const user = JSON.parse(
    localStorage.getItem("saadhana_user") || "{}",
  )

  const branchId = user.branchId

  useEffect(() => {
    fetchOPRecords()
  }, [selectedDate, branchId])

  const fetchOPRecords = async () => {
    try {
      setLoading(true)
      setError("")

      let url =
        `http://localhost:5000/api/op/by-date?date=${selectedDate}`

      if (branchId) {
        url += `&branchId=${branchId}`
      }

      const response = await fetch(url)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch OP records",
        )
      }

      setRecords(data.records || [])
    } catch (error) {
      console.error(error)

      setError(
        error instanceof Error
          ? error.message
          : "Failed to fetch OP records",
      )

      setRecords([])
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
  }

  const registerOP = async () => {
    if (!name.trim()) {
      setError("Patient name is required")
      return
    }

    if (!age || Number(age) <= 0) {
      setError("Enter a valid age")
      return
    }

    if (!gender) {
      setError("Select gender")
      return
    }

    if (!phone.trim()) {
      setError("Phone number is required")
      return
    }

    if (!branchId) {
      setError(
        "No branch is selected for this login",
      )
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
      const patientResponse = await fetch(
        "http://localhost:5000/api/patients",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            name: name.trim(),
            age: Number(age),
            gender,
            phone: phone.trim(),
            place: place.trim(),
            problem: problem.trim(),
            doctorReferral:
              doctorReferral.trim(),
          }),
        },
      )

      const patientData =
        await patientResponse.json()

      if (!patientResponse.ok) {
        throw new Error(
          patientData.message ||
            "Failed to create patient",
        )
      }

      const patientNumber =
        patientData.patient.patientNumber

      /*
       * STEP 2
       * Create the OP record using
       * the DATE SELECTED IN THE CALENDAR.
       */
      const opResponse = await fetch(
        "http://localhost:5000/api/op",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            patientNumber,
            branchId,

            // IMPORTANT:
            // This is the selected calendar date.
            opDate: selectedDate,

            problem: problem.trim(),
            doctorReferral:
              doctorReferral.trim(),
            notes: notes.trim(),
          }),
        },
      )

      const opData = await opResponse.json()

      if (!opResponse.ok) {
        throw new Error(
          opData.message ||
            "Failed to create OP record",
        )
      }

      setMessage(
        `New patient ${patientNumber} registered successfully for ${formatDate(selectedDate)}.`,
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

      {/* Date */}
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
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium">
                Patient Name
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
                Age
              </label>

              <input
                type="number"
                min="1"
                value={age}
                onChange={(e) =>
                  setAge(e.target.value)
                }
                placeholder="Age"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Gender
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
                Phone Number
              </label>

              <input
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value)
                }
                placeholder="Phone number"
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
                placeholder="Enter patient's problem"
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
                placeholder="Doctor name / referral details"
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
                placeholder="Optional notes"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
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

        {/* OP List */}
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

            <div className="flex items-center gap-2 rounded-xl bg-blue-50 px-3 py-2 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
              <Users size={18} />

              <span className="font-semibold">
                {records.length}
              </span>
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
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {record.patient.patientNumber} —{" "}
                        {record.patient.name}
                      </p>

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
                        <p className="mt-1 text-xs text-slate-500">
                          Referral:{" "}
                          {record.doctorReferral}
                        </p>
                      )}
                    </div>

                    <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700 dark:bg-green-950/30 dark:text-green-400">
                      New OP
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default OP