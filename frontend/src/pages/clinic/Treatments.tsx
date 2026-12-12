import { useEffect, useMemo, useState } from "react"
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  Edit3,
  IndianRupee,
  Info,
  Loader2,
  Plus,
  PowerOff,
  RefreshCw,
  Search,
  ShieldCheck,
  Stethoscope,
  X,
} from "lucide-react"
import {
  ApiError,
  getStoredUser,
  treatmentsApi,
  type Treatment,
} from "../../lib/api"

type SortOption = "name-asc" | "name-desc" | "price-asc" | "price-desc"

export default function Treatments() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [feedback, setFeedback] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState("")
  const [sortBy, setSortBy] = useState<SortOption>("name-asc")

  // Add Treatment Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [addName, setAddName] = useState("")
  const [addPrice, setAddPrice] = useState("")
  const [addFormError, setAddFormError] = useState("")
  const [submittingAdd, setSubmittingAdd] = useState(false)

  // Edit Treatment Modal State
  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(null)
  const [editName, setEditName] = useState("")
  const [editPrice, setEditPrice] = useState("")
  const [editFormError, setEditFormError] = useState("")
  const [submittingEdit, setSubmittingEdit] = useState(false)

  // Deactivate Confirmation Modal State
  const [deactivatingTreatment, setDeactivatingTreatment] = useState<Treatment | null>(null)
  const [submittingDeactivate, setSubmittingDeactivate] = useState(false)

  // Permissions
  const currentUser = getStoredUser()
  const isMasterDoctor = currentUser?.role === "MASTER_DOCTOR"

  // Load treatment catalog
  const loadTreatments = async () => {
    setLoading(true)
    setError("")
    try {
      const response = await treatmentsApi.getAll()
      if (response && response.success) {
        setTreatments(response.treatments || [])
      } else {
        setError("Failed to load treatments catalog.")
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError("Unable to connect to the treatment service. Please check your network.")
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTreatments()
  }, [])

  // Clear auto feedback after 5 seconds
  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => {
      setFeedback(null)
    }, 5000)
    return () => clearTimeout(timer)
  }, [feedback])

  // Filtered & Sorted catalog
  const filteredTreatments = useMemo(() => {
    let result = treatments.filter((item) => {
      // Search by name
      if (
        searchQuery.trim() &&
        !item.name.toLowerCase().includes(searchQuery.toLowerCase().trim())
      ) {
        return false
      }

      return true
    })

    // Sort
    result = [...result].sort((a, b) => {
      const priceA = Number(a.defaultPrice) || 0
      const priceB = Number(b.defaultPrice) || 0

      switch (sortBy) {
        case "name-asc":
          return a.name.localeCompare(b.name)
        case "name-desc":
          return b.name.localeCompare(a.name)
        case "price-asc":
          return priceA - priceB
        case "price-desc":
          return priceB - priceA
        default:
          return 0
      }
    })

    return result
  }, [treatments, searchQuery, sortBy])

  // Catalog Metrics
  const metrics = useMemo(() => {
    const total = treatments.length
    const prices = treatments.map((t) => Number(t.defaultPrice) || 0)
    const avg =
      prices.length > 0
        ? Math.round(prices.reduce((sum, p) => sum + p, 0) / prices.length)
        : 0
    const min = prices.length > 0 ? Math.min(...prices) : 0
    const max = prices.length > 0 ? Math.max(...prices) : 0

    return { total, avg, min, max }
  }, [treatments])

  // Handle Add Treatment
  const handleOpenAddModal = () => {
    setAddName("")
    setAddPrice("")
    setAddFormError("")
    setIsAddModalOpen(true)
  }

  const handleSubmitAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setAddFormError("")

    const trimmedName = addName.trim()
    const parsedPrice = Number(addPrice)

    if (!trimmedName) {
      setAddFormError("Please enter a modality name.")
      return
    }

    if (isNaN(parsedPrice) || parsedPrice < 0) {
      setAddFormError("Please enter a valid price (greater than or equal to 0).")
      return
    }

    // Check duplicate name in client catalog
    const exists = treatments.some(
      (t) => t.name.toLowerCase() === trimmedName.toLowerCase(),
    )
    if (exists) {
      setAddFormError(`A treatment modality named "${trimmedName}" already exists.`)
      return
    }

    setSubmittingAdd(true)
    try {
      const res = await treatmentsApi.create({
        name: trimmedName,
        defaultPrice: parsedPrice,
      })

      if (res && res.success) {
        setFeedback({
          type: "success",
          text: `Modality "${trimmedName}" added successfully with base price ₹${parsedPrice.toFixed(0)}.`,
        })
        setIsAddModalOpen(false)
        await loadTreatments()
      } else {
        setAddFormError(res?.message || "Failed to create treatment.")
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setAddFormError(err.message)
      } else {
        setAddFormError("An unexpected error occurred while saving the treatment.")
      }
    } finally {
      setSubmittingAdd(false)
    }
  }

  // Handle Edit Treatment
  const handleOpenEditModal = (treatment: Treatment) => {
    setEditingTreatment(treatment)
    setEditName(treatment.name)
    setEditPrice(String(Number(treatment.defaultPrice) || 0))
    setEditFormError("")
  }

  const handleSubmitEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTreatment) return

    setEditFormError("")
    const trimmedName = editName.trim()
    const parsedPrice = Number(editPrice)

    if (!trimmedName) {
      setEditFormError("Modality name cannot be empty.")
      return
    }

    if (isNaN(parsedPrice) || parsedPrice < 0) {
      setEditFormError("Please enter a valid price (greater than or equal to 0).")
      return
    }

    // Check duplicate name on other treatments
    const exists = treatments.some(
      (t) =>
        t.id !== editingTreatment.id &&
        t.name.toLowerCase() === trimmedName.toLowerCase(),
    )
    if (exists) {
      setEditFormError(`Another treatment with the name "${trimmedName}" already exists.`)
      return
    }

    setSubmittingEdit(true)
    try {
      const res = await treatmentsApi.update(editingTreatment.id, {
        name: trimmedName,
        defaultPrice: parsedPrice,
      })

      if (res && res.success) {
        setFeedback({
          type: "success",
          text: `Modality "${trimmedName}" updated successfully.`,
        })
        setEditingTreatment(null)
        await loadTreatments()
      } else {
        setEditFormError(res?.message || "Failed to update treatment.")
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setEditFormError(err.message)
      } else {
        setEditFormError("An unexpected error occurred while updating the treatment.")
      }
    } finally {
      setSubmittingEdit(false)
    }
  }

  // Handle Deactivate
  const handleOpenDeactivateModal = (treatment: Treatment) => {
    setDeactivatingTreatment(treatment)
  }

  const handleConfirmDeactivate = async () => {
    if (!deactivatingTreatment) return

    setSubmittingDeactivate(true)
    try {
      const res = await treatmentsApi.update(deactivatingTreatment.id, {
        isActive: false,
      })

      if (res && res.success) {
        setFeedback({
          type: "success",
          text: `Modality "${deactivatingTreatment.name}" has been deactivated. (Stored in database; excluded from active catalog).`,
        })
        setDeactivatingTreatment(null)
        await loadTreatments()
      } else {
        setFeedback({
          type: "error",
          text: res?.message || "Failed to deactivate treatment.",
        })
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Error deactivating treatment.",
      })
    } finally {
      setSubmittingDeactivate(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Treatment Catalog
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                Active clinical modalities and standard base pricing across Saadhana clinics.
              </p>
            </div>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadTreatments}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Refresh Catalog"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-blue-600" : ""}`} />
            <span>Refresh</span>
          </button>

          {isMasterDoctor && (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
            >
              <Plus className="h-4 w-4" />
              <span>Add Modality</span>
            </button>
          )}
        </div>
      </div>

      {/* Role Notice Banner for Non-Master Doctor */}
      {!isMasterDoctor && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
          <ShieldCheck className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p>
            <strong>View-Only Access:</strong> You are logged in as{" "}
            <span className="font-semibold underline decoration-amber-400">
              {currentUser?.role || "Clinic Staff"}
            </span>
            . Only the <strong>Master Doctor</strong> can add new therapy modalities, modify pricing, or alter catalog status.
          </p>
        </div>
      )}

      {/* Backend Catalog Scope Notice */}
      <div className="flex items-center gap-2.5 rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-xs text-blue-800 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300">
        <Info className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <p>
          This catalog displays all <strong>active treatment modalities</strong> currently available for Daily OP billing. Deactivated modalities are safely preserved in the clinic database.
        </p>
      </div>

      {/* Feedback Toast Banner */}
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

      {/* KPI Metric Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {/* Card 1: Active Modalities */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Active Modalities</span>
            <Activity className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {metrics.total}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Available on Daily OP sheets
          </p>
        </div>

        {/* Card 2: Average Price */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Average Price</span>
            <IndianRupee className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            ₹{metrics.avg}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Standard baseline per session
          </p>
        </div>

        {/* Card 3: Price Range */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Price Spectrum</span>
            <ArrowUpDown className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            ₹{metrics.min} - ₹{metrics.max}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Min to max base fee
          </p>
        </div>

        {/* Card 4: Catalog Status */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Catalog Status</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-base font-bold text-emerald-600 dark:text-emerald-400">
            Operational
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Synced with clinic database
          </p>
        </div>
      </div>

      {/* Search & Sort Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search active treatment modalities..."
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

        {/* Sort Controls */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Sort by:
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <option value="name-asc">Name (A → Z)</option>
            <option value="name-desc">Name (Z → A)</option>
            <option value="price-asc">Price (Low → High)</option>
            <option value="price-desc">Price (High → Low)</option>
          </select>
        </div>
      </div>

      {/* Main Content Area: Loading / Error / Empty / Table */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
            Loading treatment catalog...
          </p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/50 py-12 text-center dark:border-rose-900/50 dark:bg-rose-950/20">
          <AlertCircle className="h-10 w-10 text-rose-500" />
          <h3 className="mt-3 text-sm font-bold text-rose-900 dark:text-rose-200">
            Unable to Load Treatment Catalog
          </h3>
          <p className="mt-1 max-w-md text-xs text-rose-700 dark:text-rose-300">
            {error}
          </p>
          <button
            type="button"
            onClick={loadTreatments}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry Connection</span>
          </button>
        </div>
      ) : filteredTreatments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
            <Stethoscope className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">
            {searchQuery ? "No Matching Treatments Found" : "No Active Treatments in Catalog"}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
            {searchQuery
              ? `No therapy modality matches "${searchQuery}". Try a different search term or reset filters.`
              : "The active treatment catalog is currently empty. Use the Add Modality button above to define therapy offerings."}
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="mt-4 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/75 text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Modality / Treatment
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Type
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-right">
                    Default Base Price
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-center">
                    Status
                  </th>
                  {isMasterDoctor && (
                    <th scope="col" className="px-4 py-3 font-semibold text-right">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTreatments.map((treatment) => {
                  const isActive = treatment.isActive !== false
                  const priceNum = Number(treatment.defaultPrice) || 0

                  return (
                    <tr
                      key={treatment.id}
                      className="transition hover:bg-slate-50/75 dark:hover:bg-slate-800/40"
                    >
                      {/* Name Column */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                            <Stethoscope className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {treatment.name}
                            </div>
                            <div className="text-[11px] text-slate-400 dark:text-slate-500">
                              ID: {treatment.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Neutral Type Label (not unverified inferred category) */}
                      <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          Treatment modality
                        </span>
                      </td>

                      {/* Default Price Column */}
                      <td className="px-4 py-3.5 text-right">
                        <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                          ₹{priceNum.toFixed(2)}
                        </span>
                      </td>

                      {/* Status Column */}
                      <td className="px-4 py-3.5 text-center">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                            Inactive
                          </span>
                        )}
                      </td>

                      {/* Master Doctor Actions Column */}
                      {isMasterDoctor && (
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Edit Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(treatment)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                              title="Edit modality name and pricing"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>Edit</span>
                            </button>

                            {/* Deactivate Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenDeactivateModal(treatment)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 shadow-sm transition hover:bg-rose-50 dark:border-rose-900/50 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/30"
                              title="Deactivate modality"
                            >
                              <PowerOff className="h-3 w-3" />
                              <span>Deactivate</span>
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Table Footer Count */}
          <div className="border-t border-slate-200 bg-slate-50/50 px-4 py-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            Showing {filteredTreatments.length} active modalities
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 1: ADD NEW TREATMENT (MASTER DOCTOR ONLY)
          ========================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <Plus className="h-4 w-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Add Treatment Modality
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitAdd} className="mt-4 space-y-4">
              {addFormError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  <span>{addFormError}</span>
                </div>
              )}

              {/* Modality Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Modality / Service Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  placeholder="e.g. Ultrasound Therapy (UST)"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 transition focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                  Clinical name as it will appear on Daily OP sheets and billing.
                </p>
              </div>

              {/* Base Price */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Default Base Price (₹) <span className="text-rose-500">*</span>
                </label>
                <div className="relative mt-1.5">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    required
                    value={addPrice}
                    onChange={(e) => setAddPrice(e.target.value)}
                    placeholder="300"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-8 pr-3.5 text-xs font-mono font-medium text-slate-900 transition focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                  Default suggested price. Can be adjusted per session during Daily OP entry.
                </p>
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={submittingAdd}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAdd}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
                >
                  {submittingAdd && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{submittingAdd ? "Saving..." : "Save Modality"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 2: EDIT TREATMENT (MASTER DOCTOR ONLY)
          ========================================================= */}
      {editingTreatment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <Edit3 className="h-4 w-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Edit Treatment Modality
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingTreatment(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitEdit} className="mt-4 space-y-4">
              {editFormError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  <span>{editFormError}</span>
                </div>
              )}

              {/* Modality Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Modality / Service Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 transition focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {/* Base Price */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Default Base Price (₹) <span className="text-rose-500">*</span>
                </label>
                <div className="relative mt-1.5">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    required
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-8 pr-3.5 text-xs font-mono font-medium text-slate-900 transition focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                  Updates future daily OP suggestions. Historical visits remain unaffected.
                </p>
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingTreatment(null)}
                  disabled={submittingEdit}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
                >
                  {submittingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{submittingEdit ? "Updating..." : "Update Modality"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 3: DEACTIVATE CONFIRMATION DIALOG
          ========================================================= */}
      {deactivatingTreatment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Deactivate Modality?
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Are you sure you want to deactivate{" "}
                  <strong className="text-slate-800 dark:text-slate-200">
                    "{deactivatingTreatment.name}"
                  </strong>
                  ?
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
              <p>
                <strong>Operational Impact:</strong> Sets <code>isActive = false</code> in the database, removing this modality from active Daily OP billing buttons. Past visits and billing logs remain untouched.
              </p>
              <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-400">
                <em>Note: The current backend catalog query retrieves active treatments only; re-activation from the frontend is awaiting backend query filter support.</em>
              </p>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeactivatingTreatment(null)}
                disabled={submittingDeactivate}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Keep Active
              </button>
              <button
                type="button"
                onClick={handleConfirmDeactivate}
                disabled={submittingDeactivate}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50"
              >
                {submittingDeactivate && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{submittingDeactivate ? "Deactivating..." : "Deactivate Modality"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
