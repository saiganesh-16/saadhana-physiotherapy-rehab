import { useEffect, useMemo, useState } from "react"
import {
  CalendarDays,
  ChevronRight,
  Edit3,
  IndianRupee,
  Search,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react"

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
  registeredAt: string
}

type Visit = {
  id: string
  visitDate: string
  treatments: string
  amount: number
  notes?: string | null
  branch?: {
    name: string
  }
}

type PatientDetails = Patient & {
  visits?: Visit[]
  opRecords?: {
    id: string
    opDate: string
    problem?: string | null
    doctorReferral?: string | null
  }[]
}

const API = "http://localhost:5000"

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    },
  )
}

function Patients() {
  const [patients, setPatients] = useState<Patient[]>(
    [],
  )

  const [selectedPatient, setSelectedPatient] =
    useState<PatientDetails | null>(null)

  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(false)
  const [detailsLoading, setDetailsLoading] =
    useState(false)

  const [error, setError] = useState("")
  const [detailsError, setDetailsError] =
    useState("")

  const [showRegister, setShowRegister] =
    useState(false)

  const [editing, setEditing] = useState(false)

  const [name, setName] = useState("")
  const [age, setAge] = useState("")
  const [gender, setGender] = useState("")
  const [phone, setPhone] = useState("")
  const [place, setPlace] = useState("")
  const [problem, setProblem] = useState("")
  const [doctorReferral, setDoctorReferral] =
    useState("")

  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadPatients()
  }, [])

  const loadPatients = async () => {
    try {
      setLoading(true)
      setError("")

      const response = await fetch(
        `${API}/api/patients`,
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to fetch patients",
        )
      }

      setPatients(data.patients || [])
    } catch (error) {
      console.error(error)

      setError(
        error instanceof Error
          ? error.message
          : "Failed to fetch patients",
      )
    } finally {
      setLoading(false)
    }
  }

  const loadPatientDetails = async (
    patientNumber: string,
  ) => {
    try {
      setDetailsLoading(true)
      setDetailsError("")

      const response = await fetch(
        `${API}/api/patients/${patientNumber}`,
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to fetch patient",
        )
      }

      setSelectedPatient(data.patient)
    } catch (error) {
      console.error(error)

      setDetailsError(
        error instanceof Error
          ? error.message
          : "Failed to fetch patient details",
      )
    } finally {
      setDetailsLoading(false)
    }
  }

  const filteredPatients = useMemo(() => {
    const value = search
      .trim()
      .toLowerCase()

    if (!value) {
      return patients
    }

    return patients.filter((patient) =>
      [
        patient.patientNumber,
        patient.name,
        patient.phone,
        patient.place,
      ]
        .filter(Boolean)
        .some((field) =>
          String(field)
            .toLowerCase()
            .includes(value),
        ),
    )
  }, [patients, search])

  const totalVisits =
    selectedPatient?.visits?.length || 0

  const totalRevenue =
    selectedPatient?.visits?.reduce(
      (sum, visit) =>
        sum + Number(visit.amount || 0),
      0,
    ) || 0

  const openPatient = (
    patient: Patient,
  ) => {
    setSelectedPatient(null)
    setEditing(false)
    loadPatientDetails(
      patient.patientNumber,
    )
  }

  const clearForm = () => {
    setName("")
    setAge("")
    setGender("")
    setPhone("")
    setPlace("")
    setProblem("")
    setDoctorReferral("")
  }

  const registerPatient = async () => {
    if (
      !name.trim() ||
      !age ||
      !gender ||
      !phone.trim()
    ) {
      setError(
        "Name, age, gender and phone are required.",
      )
      return
    }

    try {
      setSaving(true)
      setError("")

      const response = await fetch(
        `${API}/api/patients`,
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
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

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Patient registration failed",
        )
      }

      clearForm()
      setShowRegister(false)

      await loadPatients()

      await loadPatientDetails(
        data.patient.patientNumber,
      )
    } catch (error) {
      console.error(error)

      setError(
        error instanceof Error
          ? error.message
          : "Patient registration failed",
      )
    } finally {
      setSaving(false)
    }
  }

  const startEditing = () => {
    if (!selectedPatient) {
      return
    }

    setName(selectedPatient.name)
    setAge(String(selectedPatient.age))
    setGender(selectedPatient.gender)
    setPhone(selectedPatient.phone)
    setPlace(selectedPatient.place || "")
    setProblem(selectedPatient.problem || "")
    setDoctorReferral(
      selectedPatient.doctorReferral || "",
    )

    setEditing(true)
  }

  const updatePatient = async () => {
    if (!selectedPatient) {
      return
    }

    try {
      setSaving(true)
      setDetailsError("")

      const response = await fetch(
        `${API}/api/patients/${selectedPatient.patientNumber}`,
        {
          method: "PUT",
          headers: {
            "Content-Type":
              "application/json",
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

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to update patient",
        )
      }

      setEditing(false)

      await loadPatients()

      await loadPatientDetails(
        selectedPatient.patientNumber,
      )
    } catch (error) {
      console.error(error)

      setDetailsError(
        error instanceof Error
          ? error.message
          : "Failed to update patient",
      )
    } finally {
      setSaving(false)
    }
  }

  const archivePatient = async () => {
    if (!selectedPatient) {
      return
    }

    const confirmed = window.confirm(
      `Archive ${selectedPatient.patientNumber} - ${selectedPatient.name}?`,
    )

    if (!confirmed) {
      return
    }

    try {
      const response = await fetch(
        `${API}/api/patients/${selectedPatient.patientNumber}`,
        {
          method: "DELETE",
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to archive patient",
        )
      }

      setSelectedPatient(null)
      await loadPatients()
    } catch (error) {
      console.error(error)

      setError(
        error instanceof Error
          ? error.message
          : "Failed to archive patient",
      )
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
              Search, register and manage clinic patients.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setShowRegister(true)
            }
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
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
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_310px]">

          {/* MAIN AREA */}
          <div className="min-w-0">

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">

              <div className="mb-4">
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  Search Patient
                </h2>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Search by patient ID, name or phone.
                </p>
              </div>

              <div className="relative">
                <Search
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(e) =>
                    setSearch(e.target.value)
                  }
                  placeholder="Search P1, P2, patient name..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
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
                    Select a patient from the list on the right to view their complete profile and visit history.
                  </p>
                </div>

              </div>
            )}

          </div>

          {/* PATIENT LIST */}
          <aside className="h-fit overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">

            <div className="border-b border-slate-200 p-4 dark:border-slate-800">

              <div className="flex items-center justify-between">

                <div>
                  <h2 className="font-semibold text-slate-900 dark:text-white">
                    All Patients
                  </h2>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {patients.length} active patients
                  </p>
                </div>

                <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                  <Users size={17} />
                </div>

              </div>

            </div>

            <div className="max-h-[calc(100vh-300px)] overflow-y-auto">

              {loading ? (
                <div className="p-5 text-center text-sm text-slate-500">
                  Loading patients...
                </div>
              ) : filteredPatients.length === 0 ? (
                <div className="p-5 text-center text-sm text-slate-500">
                  No patients found.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">

                  {filteredPatients.map(
                    (patient) => (
                      <button
                        key={patient.id}
                        type="button"
                        onClick={() =>
                          openPatient(patient)
                        }
                        className={`flex w-full items-center gap-3 p-4 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800 ${
                          selectedPatient?.patientNumber ===
                          patient.patientNumber
                            ? "bg-blue-50 dark:bg-blue-950/30"
                            : ""
                        }`}
                      >

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                          {patient.patientNumber.replace(
                            "P",
                            "",
                          )}
                        </div>

                        <div className="min-w-0 flex-1">

                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {patient.name}
                          </p>

                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {patient.patientNumber} •{" "}
                            {patient.age} yrs
                          </p>

                        </div>

                        <ChevronRight
                          size={17}
                          className="shrink-0 text-slate-400"
                        />

                      </button>
                    ),
                  )}

                </div>
              )}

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
                  Create a new patient profile.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setShowRegister(false)
                }
                className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>

            </div>

            <div className="grid gap-4 p-5 sm:grid-cols-2">

              <input
                value={name}
                onChange={(e) =>
                  setName(e.target.value)
                }
                placeholder="Patient name"
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <input
                type="number"
                value={age}
                onChange={(e) =>
                  setAge(e.target.value)
                }
                placeholder="Age"
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <select
                value={gender}
                onChange={(e) =>
                  setGender(e.target.value)
                }
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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

              <input
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value)
                }
                placeholder="Phone number"
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <input
                value={place}
                onChange={(e) =>
                  setPlace(e.target.value)
                }
                placeholder="Place"
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <input
                value={doctorReferral}
                onChange={(e) =>
                  setDoctorReferral(
                    e.target.value,
                  )
                }
                placeholder="Doctor referral"
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <textarea
                value={problem}
                onChange={(e) =>
                  setProblem(e.target.value)
                }
                placeholder="Problem / condition"
                rows={3}
                className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 p-5 dark:border-slate-800">

              <button
                type="button"
                onClick={() =>
                  setShowRegister(false)
                }
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold dark:border-slate-700"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={registerPatient}
                disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saving
                  ? "Registering..."
                  : "Register Patient"}
              </button>

            </div>

          </div>

        </div>
      )}

      {/* PATIENT DETAIL */}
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
                      {selectedPatient?.name ||
                        "Loading..."}
                    </h2>

                    {selectedPatient && (
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {selectedPatient.patientNumber}
                      </p>
                    )}
                  </div>

                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedPatient(null)
                  }
                  className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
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

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

                      <InfoItem
                        label="Patient ID"
                        value={
                          selectedPatient.patientNumber
                        }
                      />

                      <InfoItem
                        label="Age"
                        value={`${selectedPatient.age} years`}
                      />

                      <InfoItem
                        label="Gender"
                        value={
                          selectedPatient.gender
                        }
                      />

                      <InfoItem
                        label="Phone"
                        value={
                          selectedPatient.phone
                        }
                      />

                      <InfoItem
                        label="Place"
                        value={
                          selectedPatient.place ||
                          "—"
                        }
                      />

                      <InfoItem
                        label="Problem"
                        value={
                          selectedPatient.problem ||
                          "—"
                        }
                      />

                      <InfoItem
                        label="Doctor Referral"
                        value={
                          selectedPatient.doctorReferral ||
                          "—"
                        }
                      />

                      <InfoItem
                        label="Registered"
                        value={formatDate(
                          selectedPatient.registeredAt,
                        )}
                      />

                    </div>

                    {/* SUMMARY */}
                    <div className="mt-6 grid gap-4 sm:grid-cols-2">

                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-800/60">

                        <div className="flex items-center justify-between">

                          <div>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                              Total Visits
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
                              Total Revenue
                            </p>

                            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                              ₹
                              {totalRevenue.toFixed(
                                2,
                              )}
                            </p>
                          </div>

                          <IndianRupee className="text-green-600 dark:text-green-400" />
                        </div>

                      </div>

                    </div>

                    {/* ERROR */}
                    {detailsError && (
                      <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
                        {detailsError}
                      </div>
                    )}

                    {/* VISIT HISTORY */}
                    <div className="mt-7">

                      <div className="mb-3 flex items-center justify-between">

                        <div>
                          <h3 className="font-semibold text-slate-900 dark:text-white">
                            Visit History
                          </h3>

                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Treatment and payment history
                          </p>
                        </div>

                      </div>

                      {selectedPatient.visits &&
                      selectedPatient.visits.length >
                        0 ? (
                        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">

                          <table className="w-full min-w-[650px] text-left text-sm">

                            <thead className="bg-slate-50 dark:bg-slate-800">

                              <tr className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">

                                <th className="px-4 py-3">
                                  S.No
                                </th>

                                <th className="px-4 py-3">
                                  Date
                                </th>

                                <th className="px-4 py-3">
                                  Treatment
                                </th>

                                <th className="px-4 py-3">
                                  Amount
                                </th>

                              </tr>

                            </thead>

                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">

                              {selectedPatient.visits.map(
                                (
                                  visit,
                                  index,
                                ) => (
                                  <tr
                                    key={
                                      visit.id
                                    }
                                    className="text-slate-700 dark:text-slate-300"
                                  >

                                    <td className="px-4 py-4 font-medium">
                                      {index + 1}
                                    </td>

                                    <td className="px-4 py-4">
                                      {formatDate(
                                        visit.visitDate,
                                      )}
                                    </td>

                                    <td className="px-4 py-4">
                                      {visit.treatments}
                                    </td>

                                    <td className="px-4 py-4 font-semibold">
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
                      ) : (
                        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                          No treatment visits recorded yet.
                        </div>
                      )}

                    </div>

                    {/* ACTIONS */}
                    <div className="mt-7 flex flex-wrap justify-end gap-3">

                      <button
                        type="button"
                        onClick={startEditing}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Edit3 size={17} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={archivePatient}
                        className="flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/30"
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
                  Edit Patient
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {selectedPatient.patientNumber}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setEditing(false)
                }
                className="rounded-xl p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>

            </div>

            <div className="grid gap-4 p-5 sm:grid-cols-2">

              <input
                value={name}
                onChange={(e) =>
                  setName(e.target.value)
                }
                placeholder="Patient name"
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <input
                type="number"
                value={age}
                onChange={(e) =>
                  setAge(e.target.value)
                }
                placeholder="Age"
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <select
                value={gender}
                onChange={(e) =>
                  setGender(e.target.value)
                }
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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

              <input
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value)
                }
                placeholder="Phone"
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <input
                value={place}
                onChange={(e) =>
                  setPlace(e.target.value)
                }
                placeholder="Place"
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <input
                value={doctorReferral}
                onChange={(e) =>
                  setDoctorReferral(
                    e.target.value,
                  )
                }
                placeholder="Doctor referral"
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <textarea
                value={problem}
                onChange={(e) =>
                  setProblem(e.target.value)
                }
                placeholder="Problem"
                rows={3}
                className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 p-5 dark:border-slate-800">

              <button
                type="button"
                onClick={() =>
                  setEditing(false)
                }
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold dark:border-slate-700"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={updatePatient}
                disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
              >
                {saving
                  ? "Saving..."
                  : "Save Changes"}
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