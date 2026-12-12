/**
 * Saadhana Physiotherapy & Laser Clinic - Centralized Frontend API Client
 *
 * Provides:
 * - Unified base URL configuration from import.meta.env.VITE_API_BASE_URL (defaults to http://localhost:5000)
 * - Automatic Authorization: Bearer <token> injection from localStorage
 * - Global 401 handling with automatic session cleanup and redirection
 * - Friendly network connectivity diagnostics
 * - Fully typed domain service modules for all backend endpoints
 */

import type { CmsAuditEntry, WebsiteCmsData } from "./cmsDefaultData"
export type {
  CmsHeroStat,
  CmsHeroData,
  CmsAboutData,
  CmsServiceItem,
  CmsEquipmentItem,
  CmsDoctorItem,
  CmsClinicPhotoItem,
  CmsHomeVisitData,
  CmsPromotionItem,
  CmsContactData,
  WebsiteCmsData,
  CmsAuditEntry,
} from "./cmsDefaultData"

const getBaseUrl = (): string => {
  // If explicitly provided via environment variable, always honor it
  if (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_BASE_URL) {
    return (import.meta.env.VITE_API_BASE_URL as string).replace(/\/$/, "")
  }
  // In Vite development mode with dev server proxy, use relative path so requests pass through Vite proxy
  if (typeof import.meta !== "undefined" && import.meta.env?.DEV) {
    return ""
  }
  // Fallback default for production / standalone
  return "http://localhost:5000"
}

const BASE_URL = getBaseUrl()

/* =========================================================
   DYNAMIC BRANCH CACHE & RESOLUTION HELPERS
   ========================================================= */

let cachedBranches: Branch[] = []

export const getCachedBranches = (): Branch[] => {
  if (cachedBranches.length > 0) {
    return cachedBranches
  }
  try {
    const stored = localStorage.getItem("saadhana_branches")
    if (stored) {
      cachedBranches = JSON.parse(stored)
      return cachedBranches
    }
  } catch {
    // ignore
  }
  return []
}

export const setCachedBranches = (branches: Branch[]) => {
  cachedBranches = branches
  try {
    localStorage.setItem("saadhana_branches", JSON.stringify(branches))
  } catch {
    // ignore
  }
}

/**
 * Resolves a branch code (e.g. "SIM") or ID to its concrete database CUID dynamically.
 */
export const getBranchCuid = (codeOrCuid: string): string => {
  if (!codeOrCuid) return ""
  const branches = getCachedBranches()
  const found = branches.find(
    (b) =>
      b.id === codeOrCuid ||
      b.branchCode.toUpperCase() === codeOrCuid.toUpperCase()
  )
  if (found) return found.id
  return codeOrCuid
}

/**
 * Resolves a branch ID or code to its uppercase branchCode dynamically.
 */
export const getBranchCode = (codeOrCuid: string): string => {
  if (!codeOrCuid) return ""
  const branches = getCachedBranches()
  const found = branches.find(
    (b) =>
      b.id === codeOrCuid ||
      b.branchCode.toUpperCase() === codeOrCuid.toUpperCase()
  )
  if (found) return found.branchCode
  return codeOrCuid
}

/**
 * Backward compatibility proxy for BRANCH_CODES_TO_IDS without hardcoded CUIDs.
 */
export const BRANCH_CODES_TO_IDS: Record<string, string> = new Proxy(
  {},
  {
    get: (_target, prop: string) => {
      if (typeof prop !== "string") return undefined
      return getBranchCuid(prop)
    },
  }
)

/* =========================================================
   AUTHENTICATION HELPERS
   ========================================================= */

export const getAuthToken = (): string | null => {
  try {
    return localStorage.getItem("saadhana_token")
  } catch {
    return null
  }
}

export const getStoredUser = (): any | null => {
  try {
    const raw = localStorage.getItem("saadhana_user")
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const setAuthData = (token: string, user: any) => {
  try {
    localStorage.setItem("saadhana_token", token)
    localStorage.setItem(
      "saadhana_user",
      typeof user === "string" ? user : JSON.stringify(user),
    )
  } catch (error) {
    console.error("Failed to store authentication data:", error)
  }
}

export const clearAuthData = () => {
  try {
    localStorage.removeItem("saadhana_token")
    localStorage.removeItem("saadhana_user")
    localStorage.removeItem("saadhana_selected_branch")
  } catch (error) {
    console.error("Failed to clear authentication data:", error)
  }
}

/**
 * Resolves the active branch ID for read-queries (Dashboard, Analytics, Patients list, Daily OP list).
 * - For Branch Doctor & Staff Leader: Always returns their assigned user.branchId.
 * - For Master Doctor:
 *   - If "ALL" or no branch is selected: returns "" (empty string, un-scoped to query across all branches).
 *   - If a specific branch code or CUID is selected: returns its database CUID dynamically.
 */
export const getSelectedBranchId = (): string => {
  try {
    const user = getStoredUser()
    if (!user) return ""

    if (user.role !== "MASTER_DOCTOR") {
      return user.branchId || ""
    }

    const selected = localStorage.getItem("saadhana_selected_branch")
    if (!selected || selected === "ALL") {
      return ""
    }

    return getBranchCuid(selected)
  } catch {
    return ""
  }
}

/**
 * Resolves a concrete branch ID for write operations (Patient registration, OP registration, Visit recording).
 * - For Branch Doctor & Staff Leader: Always returns their assigned user.branchId.
 * - For Master Doctor:
 *   - If a specific branch is selected: returns its database CUID.
 *   - If "ALL" or no branch is selected: safely defaults to the head active branch (SIM if present, or first active branch).
 */
export const getRegistrationBranchId = (): string => {
  const selected = getSelectedBranchId()
  if (selected) return selected

  const branches = getCachedBranches()
  const sim = branches.find((b) => b.branchCode.toUpperCase() === "SIM")
  if (sim) return sim.id
  if (branches.length > 0) return branches[0].id

  return ""
}

/* =========================================================
   CUSTOM API ERROR
   ========================================================= */

export class ApiError extends Error {
  status: number
  data?: any

  constructor(message: string, status: number, data?: any) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.data = data
  }
}

/* =========================================================
   CORE HTTP REQUEST FUNCTION
   ========================================================= */

export interface RequestOptions extends RequestInit {
  skipAuth?: boolean
  params?: Record<string, string | number | boolean | undefined | null>
}

async function request<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { skipAuth = false, params, ...customConfig } = options

  // Construct URL with optional query parameters
  let url = endpoint.startsWith("http")
    ? endpoint
    : `${BASE_URL}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`

  if (params) {
    const searchParams = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.append(key, String(value))
      }
    }
    const queryString = searchParams.toString()
    if (queryString) {
      url += (url.includes("?") ? "&" : "?") + queryString
    }
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(customConfig.headers as Record<string, string>),
  }

  // Inject Authorization Bearer token if not skipped
  if (!skipAuth) {
    const token = getAuthToken()
    if (token) {
      headers["Authorization"] = `Bearer ${token}`
    }
  }

  // Set Content-Type for JSON payloads
  if (
    customConfig.body &&
    !(customConfig.body instanceof FormData) &&
    typeof customConfig.body === "string"
  ) {
    if (!headers["Content-Type"]) {
      headers["Content-Type"] = "application/json"
    }
  }

  const config: RequestInit = {
    ...customConfig,
    headers,
  }

  let response: Response
  try {
    response = await fetch(url, config)
  } catch (error) {
    if (error instanceof TypeError && error.message === "Failed to fetch") {
      throw new ApiError(
        "Cannot connect to the clinic server. Please make sure the backend is running on port 5000.",
        0,
      )
    }
    throw new ApiError(
      error instanceof Error ? error.message : "Network request failed",
      0,
    )
  }

  // Handle 401 Unauthorized globally
  if (response.status === 401 && !skipAuth) {
    clearAuthData()
    if (
      typeof window !== "undefined" &&
      window.location.pathname !== "/login"
    ) {
      window.location.href = "/login"
    }
    throw new ApiError(
      "Your session has expired. Please sign in again.",
      401,
    )
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    // Distinguish Vite proxy connection error (backend stopped during dev)
    if (response.status === 502 || response.status === 504) {
      throw new ApiError(
        "Cannot connect to the clinic server. Please make sure the backend is running on port 5000.",
        response.status,
      )
    }

    // 403 Forbidden
    if (response.status === 403) {
      throw new ApiError(
        data?.message || "You do not have permission to perform this action.",
        403,
        data,
      )
    }

    // 500 Internal Server Error
    if (response.status >= 500) {
      throw new ApiError(
        data?.message || "Internal server error occurred on the clinic backend.",
        response.status,
        data,
      )
    }

    const errorMessage =
      data?.message || response.statusText || `Request failed with status ${response.status}`
    throw new ApiError(errorMessage, response.status, data)
  }

  return data as T
}

/* =========================================================
   GENERIC HTTP METHODS
   ========================================================= */

export const api = {
  get: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: "GET" }),

  post: <T>(endpoint: string, body?: any, options?: RequestOptions) =>
    request<T>(endpoint, {
      ...options,
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  put: <T>(endpoint: string, body?: any, options?: RequestOptions) =>
    request<T>(endpoint, {
      ...options,
      method: "PUT",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  patch: <T>(endpoint: string, body?: any, options?: RequestOptions) =>
    request<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  delete: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: "DELETE" }),
}

/* =========================================================
   TYPED DOMAIN SERVICES
   ========================================================= */

export interface Branch {
  id: string
  branchCode: string
  name: string
  address?: string | null
  phone?: string | null
  mapUrl?: string | null
  openingTime?: string | null
  closingTime?: string | null
  isActive: boolean
  createdAt?: string
  updatedAt?: string
  _count?: {
    registeredPatients?: number
    visits?: number
    opRecords?: number
    doctors?: number
    staff?: number
  }
}

export interface PatientReport {
  id: string
  patientId: string
  originalName: string
  storedName?: string
  mimeType: string
  fileSize: number
  filePath?: string
  createdAt: string
  updatedAt: string
}

export interface Patient {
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
  registeredBranch?: Branch
  isActive: boolean
  registeredAt: string
  visits?: any[]
  opRecords?: any[]
  reports?: PatientReport[]
  _count?: {
    visits: number
    reports: number
  }
}

export interface Treatment {
  id: string
  name: string
  defaultPrice: number | string
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface DailyVisit {
  id: string
  patientId: string
  branchId: string
  visitDate: string
  treatments: string
  amount: number
  notes?: string | null
  patient: {
    id?: string
    patientNumber: string
    name: string
    age: number
    gender: string
    phone: string
  }
  branch?: {
    id?: string
    name: string
    branchCode?: string
  }
}

export interface OPRecord {
  id: string
  patientId: string
  branchId: string
  opDate: string
  problem?: string | null
  doctorReferral?: string | null
  notes?: string | null
  amount: number
  patient: {
    id?: string
    patientNumber: string
    name: string
    age: number
    gender: string
    phone: string
  }
  branch?: {
    id?: string
    name: string
    branchCode?: string
  }
}

export interface DashboardSummaryData {
  success: boolean
  date: string
  branchId: string | null
  summary: {
    totalPatients: number
    totalVisits: number
    newOP: number
    returningPatients: number
    totalRevenue: number
    treatmentRevenue?: number
    opRevenue?: number
  }
  visits: DailyVisit[]
  opRecords: OPRecord[]
}

export interface AnalyticsData {
  success: boolean
  range: {
    from: string
    to: string
  }
  earliestDate?: string | null
  earliestMonth?: string | null
  currentDate?: string
  currentMonth?: string
  branchId?: string | null
  summary: {
    totalPatients: number
    totalVisits: number
    totalOP: number
    totalRevenue: number
    treatmentRevenue?: number
    opRevenue?: number
    averageRevenuePerVisit: number
  }
  dailyStats: {
    date: string
    visits: number
    patients: number
    revenue: number
    treatmentRevenue?: number
    opRevenue?: number
    op: number
  }[]
  treatmentStats: {
    name: string
    count: number
  }[]
  branchStats: {
    branchId: string
    branchName: string
    visits: number
    opCount?: number
    treatmentRevenue?: number
    opRevenue?: number
    revenue: number
  }[]
  visits: DailyVisit[]
  opRecords: OPRecord[]
}

export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "RESCHEDULE"
  | "CANCELLED"

export interface Appointment {
  id: string
  appointmentNumber: string
  patientName: string
  age?: number | null
  gender?: string | null
  phone: string
  branchId: string
  preferredDate: string
  preferredTime: string
  doctorReferral?: string | null
  reason?: string | null
  status: AppointmentStatus
  staffNotes?: string | null
  branch?: {
    id: string
    name: string
    branchCode: string
  }
  createdAt?: string
  updatedAt?: string
}

export interface BookAppointmentPayload {
  patientName: string
  age: number | string
  gender: string
  phone: string
  branchId: string
  preferredDate: string
  preferredTime: string
  doctorReferral?: string
  reason?: string
}

export interface BookAppointmentResponse {
  success: boolean
  message: string
  appointment: {
    id: string
    appointmentNumber: string
    patientName: string
    preferredDate: string
    preferredTime: string
    status: AppointmentStatus
    branchName: string
    branchCode: string
  }
}

// 1. Auth Service
export const authApi = {
  login: (username: string, password: string) =>
    api.post<{
      success: boolean
      message: string
      token: string
      user: any
    }>("/api/auth/login", { username, password }, { skipAuth: true }),
}

// 2. Branches Service
export const branchesApi = {
  getAll: (options?: { includeInactive?: boolean }) => {
    const params = options?.includeInactive
      ? { includeInactive: "true" }
      : undefined
    return api
      .get<{ success: boolean; count?: number; branches: Branch[] }>(
        "/api/branches",
        {
          params,
          skipAuth: !options?.includeInactive,
        },
      )
      .then((res) => {
        if (res.success && Array.isArray(res.branches)) {
          if (!options?.includeInactive) {
            setCachedBranches(res.branches)
          }
        }
        return res
      })
  },

  getById: (id: string) =>
    api.get<{ success: boolean; branch: Branch }>(`/api/branches/${id}`),

  create: (data: {
    branchCode: string
    name: string
    address?: string
    phone?: string
    mapUrl?: string
    openingTime?: string
    closingTime?: string
    isActive?: boolean
  }) =>
    api.post<{ success: boolean; message: string; branch: Branch }>(
      "/api/branches",
      data,
    ),

  update: (
    id: string,
    data: Partial<{
      branchCode: string
      name: string
      address: string
      phone: string
      mapUrl: string
      openingTime: string
      closingTime: string
    }>,
  ) =>
    api.put<{ success: boolean; message: string; branch: Branch }>(
      `/api/branches/${id}`,
      data,
    ),

  toggleStatus: (id: string, isActive: boolean) =>
    api.patch<{ success: boolean; message: string; branch: Branch }>(
      `/api/branches/${id}/status`,
      { isActive },
    ),
}

// 3. Treatments Service
export const treatmentsApi = {
  getAll: () =>
    api.get<{ success: boolean; treatments: Treatment[] }>(
      "/api/treatments",
    ),

  create: (data: { name: string; defaultPrice: number }) =>
    api.post<{
      success: boolean
      message: string
      treatment: Treatment
    }>("/api/treatments", data),

  update: (
    id: string,
    data: { name?: string; defaultPrice?: number; isActive?: boolean },
  ) =>
    api.put<{
      success: boolean
      message: string
      treatment: Treatment
    }>(`/api/treatments/${id}`, data),
}

// 4. Patients Service
export const patientsApi = {
  getAll: (branchId?: string) =>
    api.get<{ success: boolean; count: number; patients: Patient[] }>(
      "/api/patients",
      { params: { branchId } },
    ),

  search: (params: { search: string; branchId?: string; limit?: number }) =>
    api.get<{ success: boolean; count: number; patients: Patient[] }>(
      "/api/patients",
      { params },
    ),

  getByNumber: (patientNumber: string) =>
    api.get<{ success: boolean; patient: Patient }>(
      `/api/patients/${patientNumber}`,
    ),

  create: (data: {
    name: string
    age: number
    gender: string
    phone: string
    place?: string
    problem?: string
    doctorReferral?: string
    branchId: string
  }) =>
    api.post<{ success: boolean; message: string; patient: Patient }>(
      "/api/patients",
      data,
    ),

  update: (
    patientNumber: string,
    data: Partial<{
      name: string
      age: number
      gender: string
      phone: string
      place: string
      problem: string
      doctorReferral: string
    }>,
  ) =>
    api.put<{ success: boolean; message: string; patient: Patient }>(
      `/api/patients/${patientNumber}`,
      data,
    ),

  archive: (patientNumber: string) =>
    api.delete<{ success: boolean; message: string; patient: Patient }>(
      `/api/patients/${patientNumber}`,
    ),

  getDailyVisits: (date: string, branchId?: string) =>
    api.get<{
      success: boolean
      date: string
      branchId: string | null
      count: number
      totalRevenue: number
      visits: DailyVisit[]
    }>("/api/patients/daily/by-date", { params: { date, branchId } }),

  createVisit: (
    patientNumber: string,
    data: {
      patientNumber: string
      branchId: string
      visitDate: string
      treatments: string[]
      amount: number
      notes?: string
    },
  ) =>
    api.post<{
      success: boolean
      message: string
      visit: DailyVisit
    }>(`/api/patients/${patientNumber}/visits`, data),

  getVisits: (patientNumber: string, branchId?: string) =>
    api.get<{
      success: boolean
      patient: Patient
      visits: DailyVisit[]
    }>(`/api/patients/${patientNumber}/visits`, {
      params: { branchId },
    }),
}

// 5. OP Service
export const opApi = {
  create: (data: {
    patientNumber: string
    branchId: string
    opDate: string
    problem?: string
    doctorReferral?: string
    notes?: string
    amount?: number
  }) =>
    api.post<{ success: boolean; message: string; opRecord: OPRecord }>(
      "/api/op",
      data,
    ),

  getByDate: (date: string, branchId?: string) =>
    api.get<{
      success: boolean
      date: string
      branchId?: string | null
      count: number
      totalRevenue?: number
      records: OPRecord[]
    }>("/api/op/by-date", { params: { date, branchId } }),
}

// 6. Dashboard Service
export const dashboardApi = {
  getSummary: (date?: string, branchId?: string) =>
    api.get<DashboardSummaryData>("/api/dashboard/summary", {
      params: { date, branchId },
    }),
}

// 7. Analytics Service
export const analyticsApi = {
  getAnalytics: (params?: {
    from?: string
    to?: string
    branchId?: string
  }) => api.get<AnalyticsData>("/api/analytics", { params }),
}

// 8. Appointments Service
export const appointmentsApi = {
  // Public appointment booking (skips Auth header)
  book: (data: BookAppointmentPayload) =>
    api.post<BookAppointmentResponse>("/api/appointments/book", data, {
      skipAuth: true,
    }),

  // Clinic management: list appointments (authenticated)
  getAll: (params?: {
    branchId?: string
    status?: string
    date?: string
    from?: string
    to?: string
    search?: string
  }) =>
    api.get<{
      success: boolean
      count: number
      appointments: Appointment[]
    }>("/api/appointments", { params }),

  // Clinic management: get single appointment
  getById: (id: string) =>
    api.get<{
      success: boolean
      appointment: Appointment
    }>(`/api/appointments/${id}`),

  // Clinic management: update status
  updateStatus: (id: string, status: AppointmentStatus | string) =>
    api.patch<{
      success: boolean
      message: string
      appointment: Appointment
    }>(`/api/appointments/${id}/status`, { status }),

  // Clinic management: update staff notes
  updateNotes: (id: string, staffNotes: string | null) =>
    api.patch<{
      success: boolean
      message: string
      appointment: Appointment
    }>(`/api/appointments/${id}/notes`, { staffNotes }),
}

// 9. Patient Diagnostic Reports Service
export const patientReportsApi = {
  upload: async (patientNumber: string, file: File) => {
    const extension = file.name.split(".").pop()?.toLowerCase()
    if (file.type !== "application/pdf" && extension !== "pdf") {
      throw new ApiError("Only PDF files are allowed", 400)
    }

    if (file.size > 10 * 1024 * 1024) {
      throw new ApiError("File size cannot exceed 10 MB", 400)
    }

    const formData = new FormData()
    formData.append("report", file)

    return api.post<{
      success: boolean
      message: string
      report: PatientReport
    }>(`/api/patient-reports/${encodeURIComponent(patientNumber)}`, formData)
  },

  fetchBlob: async (reportId: string): Promise<Blob> => {
    const token = getAuthToken()
    const url = `${BASE_URL}/api/patient-reports/file/${encodeURIComponent(reportId)}`

    const response = await fetch(url, {
      headers: {
        Accept: "application/pdf",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })

    if (response.status === 401) {
      clearAuthData()
      if (typeof window !== "undefined" && window.location.pathname !== "/login") {
        window.location.href = "/login"
      }
      throw new ApiError("Your session has expired. Please sign in again.", 401)
    }

    if (!response.ok) {
      const errJson = await response.json().catch(() => null)
      const errorMsg =
        errJson?.message || response.statusText || `Failed to fetch report (${response.status})`
      throw new ApiError(errorMsg, response.status, errJson)
    }

    return response.blob()
  },

  openFile: async (reportId: string): Promise<void> => {
    const blob = await patientReportsApi.fetchBlob(reportId)
    const blobUrl = URL.createObjectURL(blob)
    const win = window.open(blobUrl, "_blank")
    if (!win) {
      const link = document.createElement("a")
      link.href = blobUrl
      link.target = "_blank"
      link.rel = "noopener noreferrer"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
    setTimeout(() => {
      URL.revokeObjectURL(blobUrl)
    }, 60000)
  },

  downloadFile: async (reportId: string, filename?: string): Promise<void> => {
    const blob = await patientReportsApi.fetchBlob(reportId)
    const blobUrl = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = blobUrl
    link.download = filename || "patient-report.pdf"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => {
      URL.revokeObjectURL(blobUrl)
    }, 60000)
  },

  delete: (reportId: string) =>
    api.delete<{
      success: boolean
      message: string
    }>(`/api/patient-reports/${encodeURIComponent(reportId)}`),
}

// 10. Global Visits History Service
export interface GlobalVisitPatient {
  id: string
  patientNumber: string
  name: string
  phone: string
  age: number
  gender: string
  place: string
}

export interface GlobalVisitBranch {
  id: string
  name: string
  branchCode: string
}

export interface GlobalVisitTreatmentDetail {
  id: string
  unitPrice: number
  treatmentName: string
}

export interface GlobalVisitPriceAudit {
  expectedFromTreatments: number
  recordedAmount: number
  hasDiscrepancy: boolean
  discrepancyAmount: number
}

export interface GlobalVisitItem {
  id: string
  visitDate: string
  createdAt?: string
  updatedAt?: string
  treatments: string
  amount: number
  notes: string | null
  patient: GlobalVisitPatient
  branch: GlobalVisitBranch
  visitTreatments: GlobalVisitTreatmentDetail[]
  priceAudit: GlobalVisitPriceAudit
}

export interface GlobalVisitSummary {
  totalVisits: number
  totalRecordedAmount: number
  averageAmountPerVisit: number
  financialLabel: string
}

export interface GlobalVisitPagination {
  page: number
  limit: number
  totalVisits: number
  totalPages: number
}

export interface GlobalVisitsResponse {
  success: boolean
  summary: GlobalVisitSummary
  pagination: GlobalVisitPagination
  visits: GlobalVisitItem[]
}

export const visitsApi = {
  getAll: (params?: {
    page?: number
    limit?: number
    from?: string
    to?: string
    branchId?: string
    search?: string
  }) =>
    api.get<GlobalVisitsResponse>("/api/visits", { params }),
}

// 11. Revenue Center Service
export interface RevenueTransactionDetails {
  treatments?: string
  notes?: string | null
  problem?: string
  doctorReferral?: string | null
}

export interface RevenueTransactionItem {
  id: string
  sourceId: string
  type: "TREATMENT_PROCEDURE" | "OP_CONSULTATION"
  categoryLabel: "Treatment Procedure" | "OP Consultation"
  transactionDate: string
  recordedAmount: number
  patient: GlobalVisitPatient
  branch: GlobalVisitBranch
  details: RevenueTransactionDetails
}

export interface RevenueLedgerSummary {
  totalRecordedBillingRevenue: number
  totalTreatmentRevenue: number
  totalOPRevenue: number
  totalTransactions: number
  treatmentTransactionCount: number
  opTransactionCount: number
  averageRecordedTicketSize: number
  financialLabel: string
}

export interface RevenueLedgerPagination {
  page: number
  limit: number
  totalTransactions: number
  totalPages: number
}

export interface RevenueLedgerResponse {
  success: boolean
  summary: RevenueLedgerSummary
  pagination: RevenueLedgerPagination
  transactions: RevenueTransactionItem[]
}

export const revenueApi = {
  getLedger: (params?: {
    page?: number
    limit?: number
    from?: string
    to?: string
    branchId?: string
    category?: "ALL" | "TREATMENT" | "OP"
    search?: string
  }) =>
    api.get<RevenueLedgerResponse>("/api/revenue/ledger", { params }),
}

// 12. Public Website CMS Service
export const cmsApi = {
  getPublic: () =>
    api.get<{
      success: boolean
      clinicDate: string
      cms: WebsiteCmsData
    }>("/api/cms/public", { skipAuth: true }),

  getAdmin: () =>
    api.get<{
      success: boolean
      clinicDate: string
      cms: WebsiteCmsData
      auditLogs: CmsAuditEntry[]
    }>("/api/cms/admin"),

  update: (data: WebsiteCmsData) =>
    api.put<{
      success: boolean
      message: string
      cms: WebsiteCmsData
      auditEntry: CmsAuditEntry
    }>("/api/cms", data),

  uploadImage: (filename: string, dataUrl: string) =>
    api.post<{
      success: boolean
      url: string
      filename: string
      sizeBytes: number
      mimeType: string
    }>("/api/cms/upload", { filename, dataUrl }),
}

export default api
