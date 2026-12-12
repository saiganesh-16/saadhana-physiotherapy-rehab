import { useEffect, useMemo, useRef, useState } from "react"
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Search,
  Users,
  IndianRupee,
  Building2,
  Loader2,
  X,
} from "lucide-react"
import {
  treatmentsApi,
  patientsApi,
  getSelectedBranchId,
  getRegistrationBranchId,
  getCachedBranches,
} from "../../lib/api"
import type { DailyVisit } from "../../lib/api"

type Treatment = {
  id: string
  name: string
  defaultPrice: number | string
}

type Patient = {
  id: string
  patientNumber: string
  name: string
  age: number
  gender: string
  phone: string
  registeredBranch?: {
    id: string
    name: string
    branchCode?: string
  } | null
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

  const [branchVersion, setBranchVersion] = useState(0)

  // Autocomplete search states
  const [suggestions, setSuggestions] = useState<Patient[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [searchError, setSearchError] = useState<string | null>(null)

  const searchRequestIdRef = useRef(0)
  const searchContainerRef = useRef<HTMLDivElement>(null)
  const skipNextSearchRef = useRef(false)

  // Debounced autocomplete search
  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false
      return
    }

    const trimmed = searchNumber.trim()
    if (!trimmed) {
      setSuggestions([])
      setShowDropdown(false)
      setSearchError(null)
      return
    }

    const timer = setTimeout(async () => {
      const currentReqId = ++searchRequestIdRef.current
      setIsSearching(true)
      setSearchError(null)

      try {
        const currentBranch = getSelectedBranchId()
        const branchParam =
          currentBranch && currentBranch !== "ALL" ? currentBranch : undefined

        const data = await patientsApi.search({
          search: trimmed,
          branchId: branchParam,
          limit: 8,
        })

        if (currentReqId === searchRequestIdRef.current) {
          setSuggestions((data.patients as Patient[]) || [])
          setShowDropdown(true)
          setSelectedIndex(-1)
        }
      } catch (err) {
        if (currentReqId === searchRequestIdRef.current) {
          setSuggestions([])
          setSearchError(err instanceof Error ? err.message : "Search failed")
          setShowDropdown(true)
        }
      } finally {
        if (currentReqId === searchRequestIdRef.current) {
          setIsSearching(false)
        }
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [searchNumber])

  // Click outside listener for dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [])

  const selectSuggestion = (p: Patient) => {
    skipNextSearchRef.current = true
    setPatient(p)
    setSearchNumber(`${p.patientNumber} — ${p.name}`)
    setShowDropdown(false)
    setSuggestions([])
    setSelectedIndex(-1)
    setError("")
    setMessage(`Selected patient ${p.patientNumber} (${p.name})`)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (showDropdown && suggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault()
        setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0))
        return
      }
      if (e.key === "ArrowUp") {
        e.preventDefault()
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1))
        return
      }
      if (e.key === "Enter" && selectedIndex >= 0 && suggestions[selectedIndex]) {
        e.preventDefault()
        selectSuggestion(suggestions[selectedIndex])
        return
      }
      if (e.key === "Escape") {
        e.preventDefault()
        setShowDropdown(false)
        setSelectedIndex(-1)
        return
      }
    }

    if (e.key === "Enter") {
      e.preventDefault()
      searchPatient()
    }
  }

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
    fetchTreatments()
  }, [])

  useEffect(() => {
    fetchDailyPatients()
  }, [selectedDate, branchVersion])

  const suggestedTotal = useMemo(() => {
    return selectedTreatments.reduce((sum, id) => {
      const t = treatments.find((item) => item.id === id)
      return sum + (t ? Number(t.defaultPrice || 0) : 0)
    }, 0)
  }, [selectedTreatments, treatments])

  const branches = getCachedBranches()
  const activeBranchId = getRegistrationBranchId()
  const activeBranch = branches.find((b) => b.id === activeBranchId)

  const fetchTreatments = async () => {
    try {
      const data = await treatmentsApi.getAll()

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

      const currentBranch = getSelectedBranchId()
      const data = await patientsApi.getDailyVisits(
        selectedDate,
        currentBranch || undefined,
      )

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
    const trimmed = searchNumber.trim()
    if (!trimmed) {
      setError("Enter a patient name, phone, or number")
      return
    }

    setShowDropdown(false)

    try {
      setError("")
      setMessage("")

      const pNumberCandidate = trimmed.split("—")[0].trim().toUpperCase()

      try {
        const data = await patientsApi.getByNumber(pNumberCandidate)
        if (data.patient) {
          selectSuggestion(data.patient as Patient)
          return
        }
      } catch {
        // Fallback to general search below
      }

      const currentBranch = getSelectedBranchId()
      const branchParam =
        currentBranch && currentBranch !== "ALL" ? currentBranch : undefined

      const searchRes = await patientsApi.search({
        search: trimmed,
        branchId: branchParam,
        limit: 5,
      })

      if (searchRes.patients && searchRes.patients.length > 0) {
        selectSuggestion(searchRes.patients[0] as Patient)
      } else {
        setPatient(null)
        setError("Patient not found")
      }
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
      const isSelected = current.includes(id)
      const next = isSelected
        ? current.filter((item) => item !== id)
        : [...current, id]

      const prevSuggested = current.reduce((sum, itemId) => {
        const t = treatments.find((tx) => tx.id === itemId)
        return sum + (t ? Number(t.defaultPrice || 0) : 0)
      }, 0)

      const nextSuggested = next.reduce((sum, itemId) => {
        const t = treatments.find((tx) => tx.id === itemId)
        return sum + (t ? Number(t.defaultPrice || 0) : 0)
      }, 0)

      // Auto-populate amount if it was empty or was keeping pace with the suggested total
      if (amount === "" || amount === String(prevSuggested)) {
        setAmount(next.length > 0 ? String(nextSuggested) : "")
      }

      return next
    })
  }

  const saveVisit = async () => {
    if (!patient) {
      setError("Search and select a patient first")
      return
    }

    const currentBranchId = getRegistrationBranchId()

    if (!currentBranchId) {
      setError(
        "No branch is selected for this login",
      )
      return
    }

    if (selectedTreatments.length === 0) {
      setError("Select at least one treatment")
      return
    }

    const trimmedAmount = String(amount ?? "").trim()
    if (trimmedAmount === "") {
      setError("Enter the actual amount charged (enter 0 for complimentary visits)")
      return
    }

    const parsedAmount = Number(trimmedAmount)
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
      setError("Enter a valid non-negative amount")
      return
    }

    if (parsedAmount > 10000000) {
      setError("Amount is too large")
      return
    }

    try {
      setSaving(true)
      setError("")
      setMessage("")

      await patientsApi.createVisit(patient.patientNumber, {
        patientNumber: patient.patientNumber,
        branchId: currentBranchId,
        // IMPORTANT:
        // Save the date selected in the calendar.
        visitDate: selectedDate,
        treatments: selectedTreatments,
        // Actual amount charged.
        amount: parsedAmount,
        notes: notes.trim() || undefined,
      })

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
          <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Add Patient Visit
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                For returning patients only.
              </p>
            </div>

            {activeBranch?.name && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                Recording for: <strong className="text-slate-900 dark:text-white">{activeBranch.name}</strong>
              </span>
            )}
          </div>

          {/* Patient Search with Autocomplete */}
          <div ref={searchContainerRef} className="relative flex gap-2">
            <div className="relative min-w-0 flex-1">
              <input
                value={searchNumber}
                onChange={(e) => {
                  setSearchNumber(e.target.value)
                  if (!showDropdown && e.target.value.trim()) {
                    setShowDropdown(true)
                  }
                }}
                onFocus={() => {
                  if (suggestions.length > 0 && searchNumber.trim()) {
                    setShowDropdown(true)
                  }
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search by name, P-number (SP1/PP1/KP1), or phone..."
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {isSearching ? (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                </div>
              ) : searchNumber ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchNumber("")
                    setSuggestions([])
                    setShowDropdown(false)
                    setPatient(null)
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X size={16} />
                </button>
              ) : null}
            </div>

            <button
              type="button"
              onClick={searchPatient}
              className="rounded-xl bg-blue-600 px-4 text-white hover:bg-blue-700"
            >
              <Search size={20} />
            </button>

            {/* Dropdown Popover */}
            {showDropdown && (
              <div className="absolute left-0 right-14 top-full z-50 mt-1.5 max-h-72 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-800">
                {isSearching && suggestions.length === 0 ? (
                  <div className="flex items-center gap-2 p-3 text-xs text-slate-500 dark:text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                    <span>Searching patient database...</span>
                  </div>
                ) : searchError ? (
                  <div className="p-3 text-xs text-rose-600 dark:text-rose-400">
                    {searchError}
                  </div>
                ) : suggestions.length === 0 ? (
                  <div className="p-3 text-center text-xs text-slate-500 dark:text-slate-400">
                    No matching patients found for "{searchNumber.trim()}"
                  </div>
                ) : (
                  <ul className="space-y-1">
                    {suggestions.map((p, idx) => {
                      const isSelected = idx === selectedIndex
                      return (
                        <li
                          key={p.id}
                          onClick={() => selectSuggestion(p)}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          className={`cursor-pointer rounded-xl p-2.5 transition ${
                            isSelected
                              ? "bg-blue-50 text-blue-900 dark:bg-blue-950/60 dark:text-blue-100"
                              : "hover:bg-slate-50 text-slate-800 dark:hover:bg-slate-700/50 dark:text-slate-200"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                {p.patientNumber}
                              </span>
                              <span className="text-xs font-semibold">
                                {p.name}
                              </span>
                            </div>
                            {p.registeredBranch?.name && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                <Building2 className="h-3 w-3" />
                                {p.registeredBranch.name}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span>Phone: {p.phone}</span>
                            <span>•</span>
                            <span>
                              {p.age}y / {p.gender}
                            </span>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Patient */}
          {patient && (
            <div className="mt-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-slate-900 dark:text-white">
                  {patient.patientNumber} — {patient.name}
                </p>

                {patient.registeredBranch?.name && (
                  <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                    Home: {patient.registeredBranch.name}
                  </span>
                )}
              </div>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Age: {patient.age} • {patient.gender} • {patient.phone}
              </p>
            </div>
          )}

          {/* Treatments */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Treatments
              </label>

              {selectedTreatments.length > 0 && (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedTreatments.length} selected
                </span>
              )}
            </div>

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
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left text-sm transition ${
                      selected
                        ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                        : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span className="font-medium">{treatment.name}</span>
                    <span
                      className={`ml-2 text-xs font-semibold ${
                        selected
                          ? "text-blue-600 dark:text-blue-300"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      ₹{Number(treatment.defaultPrice || 0).toFixed(0)}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Amount */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Actual Amount Charged
              </label>

              {selectedTreatments.length > 0 && (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Catalog total: <strong className="font-semibold text-slate-800 dark:text-slate-200">₹{suggestedTotal.toFixed(2)}</strong>
                </span>
              )}
            </div>

            <div className="relative">
              <IndianRupee
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(e) =>
                  setAmount(e.target.value)
                }
                placeholder="Enter actual amount charged"
                className="w-full rounded-xl border border-slate-200 py-3 pl-9 pr-4 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-xs text-slate-500">
              <p>
                Enter actual fee collected (enter 0 for package or complimentary visits).
              </p>

              {selectedTreatments.length > 0 && amount !== String(suggestedTotal) && (
                <button
                  type="button"
                  onClick={() => setAmount(String(suggestedTotal))}
                  className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  Use catalog total (₹{suggestedTotal})
                </button>
              )}
            </div>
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
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {visit.patient.patientNumber} —{" "}
                            {visit.patient.name}
                          </p>

                          {visit.branch?.name && (
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                              {visit.branch.name}
                            </span>
                          )}
                        </div>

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