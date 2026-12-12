import { useEffect, useState, type FormEvent } from "react"
import { motion } from "framer-motion"
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  UserRound,
} from "lucide-react"
import {
  appointmentsApi,
  branchesApi,
  getCachedBranches,
  type BookAppointmentResponse,
  type Branch,
} from "../lib/api"
import { DEFAULT_BRANCHES, DEFAULT_WEBSITE_CMS } from "../lib/cmsDefaultData"

interface AppointmentProps {
  primaryPhone?: string
  workingHours?: string
}

function getTodayDateString(): string {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "—"
  try {
    const parts = dateStr.split("-")
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
      return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    }
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  } catch {
    return dateStr
  }
}

function sanitizePhoneHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "")
  return digits ? `tel:${digits}` : "tel:9908919220"
}

const TIME_SLOTS = [
  "Morning (9:00 AM – 1:00 PM)",
  "Afternoon (1:00 PM – 5:00 PM)",
  "Evening (5:00 PM – 9:00 PM)",
]

function Appointment({
  primaryPhone = DEFAULT_WEBSITE_CMS.contact.primaryPhone,
  workingHours = DEFAULT_WEBSITE_CMS.contact.workingHours,
}: AppointmentProps) {
  const [branches, setBranches] = useState<Branch[]>(() => {
    const cached = getCachedBranches()
    return cached.length > 0 ? cached : DEFAULT_BRANCHES
  })
  const [branchesLoading, setBranchesLoading] = useState(false)

  // Form Field State
  const [patientName, setPatientName] = useState("")
  const [age, setAge] = useState("")
  const [gender, setGender] = useState("")
  const [phone, setPhone] = useState("")
  const [branchId, setBranchId] = useState(() => {
    const initial =
      getCachedBranches().length > 0 ? getCachedBranches() : DEFAULT_BRANCHES
    const sim = initial.find((b) => b.branchCode.toUpperCase() === "SIM")
    return sim ? sim.id : initial[0]?.id || ""
  })
  const [preferredDate, setPreferredDate] = useState("")
  const [preferredTime, setPreferredTime] = useState("")
  const [doctorReferral, setDoctorReferral] = useState("")
  const [reason, setReason] = useState("")

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [offlineBookingFallback, setOfflineBookingFallback] = useState(false)
  const [successData, setSuccessData] = useState<
    BookAppointmentResponse["appointment"] | null
  >(null)

  // Load dynamic clinic branches on mount
  useEffect(() => {
    let isMounted = true

    const loadBranches = async () => {
      try {
        setBranchesLoading(true)
        const res = await branchesApi.getAll()
        if (isMounted && res.success && Array.isArray(res.branches)) {
          const activeOnly = res.branches.filter((b) => b.isActive !== false)
          const resolvedBranches =
            activeOnly.length > 0 ? activeOnly : DEFAULT_BRANCHES
          setBranches(resolvedBranches)
          if (resolvedBranches.length > 0) {
            setBranchId((current) => {
              if (current && resolvedBranches.some((b) => b.id === current)) {
                return current
              }
              const sim = resolvedBranches.find(
                (b) => b.branchCode.toUpperCase() === "SIM",
              )
              return sim ? sim.id : resolvedBranches[0].id
            })
          }
        }
      } catch (err) {
        console.error("Failed to load branches for appointment form:", err)
        if (isMounted) {
          setBranches((current) =>
            current.length > 0 ? current : DEFAULT_BRANCHES,
          )
        }
      } finally {
        if (isMounted) setBranchesLoading(false)
      }
    }

    loadBranches()
    return () => {
      isMounted = false
    }
  }, [])

  // Client-side field validation matching backend rules
  const validateForm = (): string | null => {
    const trimmedName = patientName.trim()
    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 100) {
      return "Patient name must be between 2 and 100 characters."
    }

    if (!age || age.trim() === "") {
      return "Age is required."
    }
    const ageNum = Number(age)
    if (!Number.isInteger(ageNum) || ageNum < 0 || ageNum > 125) {
      return "Age must be an integer between 0 and 125."
    }

    if (!gender.trim()) {
      return "Please select a gender option."
    }

    const trimmedPhone = phone.trim()
    if (!/^[+]?[\d\s\-()]{10,20}$/.test(trimmedPhone)) {
      return "Please provide a valid 10-15 digit phone number."
    }
    const cleanDigits = trimmedPhone.replace(/\D/g, "")
    if (cleanDigits.length < 10 || cleanDigits.length > 15) {
      return "Please provide a valid 10-15 digit phone number."
    }

    if (!branchId) {
      return "Please select a preferred clinic branch."
    }

    if (!preferredDate) {
      return "Preferred appointment date is required."
    }
    const todayStr = getTodayDateString()
    if (preferredDate < todayStr) {
      return "Preferred appointment date cannot be in the past."
    }

    if (!preferredTime.trim()) {
      return "Please select a preferred time slot."
    }

    return null
  }

  // Handle form submission
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMessage("")
    setOfflineBookingFallback(false)

    const validationError = validateForm()
    if (validationError) {
      setErrorMessage(validationError)
      return
    }

    if (isSubmitting) return
    setIsSubmitting(true)

    try {
      const res = await appointmentsApi.book({
        patientName: patientName.trim(),
        age: Number(age),
        gender: gender.trim(),
        phone: phone.trim(),
        branchId,
        preferredDate,
        preferredTime: preferredTime.trim(),
        doctorReferral: doctorReferral.trim() || undefined,
        reason: reason.trim() || undefined,
      })

      if (res.success && res.appointment) {
        setSuccessData(res.appointment)
        setOfflineBookingFallback(false)
        setPatientName("")
        setAge("")
        setGender("")
        setPhone("")
        setPreferredDate("")
        setPreferredTime("")
        setDoctorReferral("")
        setReason("")
      } else {
        setErrorMessage(
          res.message || "Failed to submit appointment request. Please try again.",
        )
      }
    } catch (err: any) {
      const status = typeof err?.status === "number" ? err.status : 0
      const isConnectivityFailure =
        status === 0 ||
        status === 404 ||
        status === 502 ||
        status === 503 ||
        status === 504 ||
        status >= 500 ||
        err instanceof TypeError

      if (isConnectivityFailure) {
        setOfflineBookingFallback(true)
        setErrorMessage(
          `Direct online booking server is currently unavailable. You can confirm your appointment instantly via WhatsApp or call ${primaryPhone}.`,
        )
      } else {
        setErrorMessage(
          err?.message ||
            `Unable to submit appointment request. Please verify your details or call ${primaryPhone}.`,
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetConfirmation = () => {
    setSuccessData(null)
    setErrorMessage("")
    setOfflineBookingFallback(false)
  }

  const todayMinDate = getTodayDateString()
  const rawActive = branches.filter((b) => b.isActive !== false)
  const activeBranches = rawActive.length > 0 ? rawActive : DEFAULT_BRANCHES

  const buildWhatsAppBookingUrl = (): string => {
    const digits = primaryPhone.replace(/\D/g, "")
    const clinic10 = digits.length >= 10 ? digits.slice(-10) : "9908919220"
    const selectedBranch =
      activeBranches.find((b) => b.id === branchId) || activeBranches[0]
    const branchText = selectedBranch
      ? `${selectedBranch.name} (${selectedBranch.branchCode})`
      : "Visakhapatnam Branch"

    const summaryLines = [
      "Hello Saadhana Physiotherapy & Laser Clinic, I would like to book an appointment:",
      `Name: ${patientName.trim()}`,
      `Age / Gender: ${age} / ${gender}`,
      `Phone: ${phone.trim()}`,
      `Branch: ${branchText}`,
      `Preferred Date: ${preferredDate}`,
      `Preferred Time: ${preferredTime}`,
      ...(doctorReferral.trim()
        ? [`Referral: ${doctorReferral.trim()}`]
        : []),
      ...(reason.trim() ? [`Reason: ${reason.trim()}`] : []),
    ]

    return `https://wa.me/91${clinic10}?text=${encodeURIComponent(
      summaryLines.join("\n"),
    )}`
  }

  const inputClassName =
    "w-full rounded-xl border border-slate-200/95 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0F172A] shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 dark:border-sky-400/30 dark:bg-slate-800/90 dark:text-white dark:placeholder:text-sky-200/55 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"

  const optionClassName = "bg-white text-[#0F172A] dark:bg-slate-900 dark:text-white"

  const labelClassName =
    "mb-1.5 block text-xs font-semibold tracking-wide text-[#0F172A] uppercase dark:text-[#DCEBFF]"

  return (
    <section id="appointment" className="relative px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Information Panel */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.4 }}
            className="space-y-6 lg:col-span-5"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/90 px-3.5 py-1 text-xs font-semibold text-[#1D4ED8] shadow-sm dark:border-sky-400/30 dark:bg-slate-900/85 dark:text-sky-400">
              <CalendarDays className="h-3.5 w-3.5" />
              <span>Book an Appointment</span>
            </div>

            <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl dark:text-white">
              Schedule your physiotherapy consultation online
            </h2>

            <p className="text-base leading-relaxed text-[#475569] dark:text-[#DCEBFF]">
              Choose your preferred Visakhapatnam branch, date, and convenient session window. Our clinic team receives your booking immediately and confirms your visit schedule.
            </p>

            <div className="space-y-3 rounded-3xl border border-slate-200/85 bg-white/90 p-6 shadow-sm dark:border-sky-400/25 dark:bg-slate-900/85">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8] dark:bg-sky-500/20 dark:text-sky-400">
                  <Clock3 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    Clinic Hours
                  </h3>
                  <p className="mt-0.5 text-sm text-[#475569] dark:text-[#DCEBFF]">
                    {workingHours}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-slate-200/80 pt-3 dark:border-sky-400/20">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8] dark:bg-sky-500/20 dark:text-sky-400">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    Available Branches
                  </h3>
                  <p className="mt-0.5 text-sm text-[#475569] dark:text-[#DCEBFF]">
                    {activeBranches.length > 0
                      ? activeBranches.map((b) => b.name).join(" • ")
                      : "Simhachalam • Prahaladhapuram • Kothapalem"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-slate-200/80 pt-3 dark:border-sky-400/20">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    Direct Reception Desk
                  </h3>
                  <a
                    href={sanitizePhoneHref(primaryPhone)}
                    className="mt-0.5 inline-block text-sm font-bold text-[#1D4ED8] hover:underline dark:text-sky-400"
                  >
                    {primaryPhone}
                  </a>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Form / Confirmation Card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.42, delay: 0.05 }}
            className="rounded-3xl border border-slate-200/85 bg-white/90 p-6 shadow-[0_18px_42px_-18px_rgba(15,23,42,0.14)] sm:p-8 lg:col-span-7 dark:border-sky-400/25 dark:bg-slate-900/85 dark:shadow-[0_18px_44px_-18px_rgba(2,132,199,0.22)]"
          >
            {successData ? (
              <div className="space-y-6 text-center sm:p-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1D4ED8] to-[#0284C7] text-white shadow-sm dark:from-sky-400 dark:to-blue-600">
                  <CheckCircle2 className="h-7 w-7" />
                </div>

                <div>
                  <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-[#1D4ED8] uppercase dark:border-sky-400/30 dark:bg-sky-500/20 dark:text-sky-300">
                    Request Received • {successData.status}
                  </span>
                  <h3 className="mt-3 text-2xl font-bold text-[#0F172A] dark:text-white">
                    Appointment Request Submitted
                  </h3>
                  <p className="mt-1.5 text-sm text-[#475569] dark:text-[#DCEBFF]">
                    Save your reference number below. Our clinic desk will confirm your visit shortly.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/85 bg-slate-50/90 p-5 text-left dark:border-sky-400/25 dark:bg-slate-800/85">
                  <div className="grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <span className="text-xs font-semibold text-[#475569] uppercase dark:text-sky-200/80">
                        Reference Number
                      </span>
                      <p className="mt-0.5 font-bold text-[#1D4ED8] dark:text-sky-400">
                        {successData.appointmentNumber}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-[#475569] uppercase dark:text-sky-200/80">
                        Patient Name
                      </span>
                      <p className="mt-0.5 font-semibold text-[#0F172A] dark:text-white">
                        {successData.patientName}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-[#475569] uppercase dark:text-sky-200/80">
                        Clinic Branch
                      </span>
                      <p className="mt-0.5 font-medium text-[#0F172A] dark:text-[#DCEBFF]">
                        {successData.branchName} ({successData.branchCode})
                      </p>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-[#475569] uppercase dark:text-sky-200/80">
                        Preferred Schedule
                      </span>
                      <p className="mt-0.5 font-medium text-[#0F172A] dark:text-[#DCEBFF]">
                        {formatDate(successData.preferredDate)} • {successData.preferredTime}
                      </p>
                    </div>
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ y: -1, scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={resetConfirmation}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-[#1E40AF] hover:to-[#0369A1] dark:from-sky-400 dark:to-blue-600"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Book Another Appointment</span>
                </motion.button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-sky-400/20">
                  <div className="flex items-center gap-2">
                    <UserRound className="h-5 w-5 text-[#1D4ED8] dark:text-sky-400" />
                    <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
                      Patient Appointment Request
                    </h3>
                  </div>
                  <span className="text-xs font-medium text-[#475569] dark:text-sky-200/80">
                    * Required fields
                  </span>
                </div>

                {errorMessage ? (
                  <div
                    role="alert"
                    className={`rounded-xl border p-3.5 text-sm font-medium ${
                      offlineBookingFallback
                        ? "border-blue-200 bg-blue-50/95 text-[#0F172A] dark:border-sky-400/35 dark:bg-slate-800/95 dark:text-[#DCEBFF]"
                        : "border-rose-300 bg-rose-50/95 text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/75 dark:text-rose-200"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle
                        className={`mt-0.5 h-4.5 w-4.5 shrink-0 ${
                          offlineBookingFallback
                            ? "text-[#1D4ED8] dark:text-sky-400"
                            : ""
                        }`}
                      />
                      <span>{errorMessage}</span>
                    </div>

                    {offlineBookingFallback ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2.5 pl-7">
                        <a
                          href={buildWhatsAppBookingUrl()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-[#1E40AF] hover:to-[#0369A1] dark:from-sky-400 dark:to-blue-600"
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>Confirm via WhatsApp</span>
                        </a>
                        <a
                          href={sanitizePhoneHref(primaryPhone)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition hover:bg-slate-50 dark:border-sky-400/30 dark:bg-slate-900 dark:text-white"
                        >
                          <Phone className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-sky-400" />
                          <span>Call {primaryPhone}</span>
                        </a>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="appt-name" className={labelClassName}>
                      Patient Name *
                    </label>
                    <input
                      id="appt-name"
                      type="text"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="Full name"
                      maxLength={100}
                      required
                      className={inputClassName}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="appt-age" className={labelClassName}>
                        Age *
                      </label>
                      <input
                        id="appt-age"
                        type="number"
                        min={0}
                        max={125}
                        step={1}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        placeholder="Years"
                        required
                        className={inputClassName}
                      />
                    </div>

                    <div>
                      <label htmlFor="appt-gender" className={labelClassName}>
                        Gender *
                      </label>
                      <select
                        id="appt-gender"
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        required
                        className={inputClassName}
                      >
                        <option value="" className={optionClassName}>
                          Select
                        </option>
                        <option value="Male" className={optionClassName}>
                          Male
                        </option>
                        <option value="Female" className={optionClassName}>
                          Female
                        </option>
                        <option value="Other" className={optionClassName}>
                          Other
                        </option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="appt-phone" className={labelClassName}>
                      Phone Number *
                    </label>
                    <input
                      id="appt-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      required
                      className={inputClassName}
                    />
                  </div>

                  <div>
                    <label htmlFor="appt-branch" className={labelClassName}>
                      Preferred Branch *
                    </label>
                    <select
                      id="appt-branch"
                      value={branchId}
                      onChange={(e) => setBranchId(e.target.value)}
                      disabled={branchesLoading && activeBranches.length === 0}
                      required
                      className={inputClassName}
                    >
                      {activeBranches.length === 0 ? (
                        <option value="" className={optionClassName}>
                          {branchesLoading ? "Loading branches..." : "Select branch"}
                        </option>
                      ) : (
                        activeBranches.map((b) => (
                          <option key={b.id} value={b.id} className={optionClassName}>
                            {b.name} ({b.branchCode})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="appt-date" className={labelClassName}>
                      Preferred Date *
                    </label>
                    <input
                      id="appt-date"
                      type="date"
                      min={todayMinDate}
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      required
                      className={inputClassName}
                    />
                  </div>

                  <div>
                    <label htmlFor="appt-time" className={labelClassName}>
                      Preferred Time Slot *
                    </label>
                    <select
                      id="appt-time"
                      value={preferredTime}
                      onChange={(e) => setPreferredTime(e.target.value)}
                      required
                      className={inputClassName}
                    >
                      <option value="" className={optionClassName}>
                        Select time slot
                      </option>
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot} className={optionClassName}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="appt-referral" className={labelClassName}>
                    Doctor Referral (Optional)
                  </label>
                  <input
                    id="appt-referral"
                    type="text"
                    value={doctorReferral}
                    onChange={(e) => setDoctorReferral(e.target.value)}
                    placeholder="Referring doctor or hospital name, if any"
                    maxLength={120}
                    className={inputClassName}
                  />
                </div>

                <div>
                  <label htmlFor="appt-reason" className={labelClassName}>
                    Pain / Condition Notes (Optional)
                  </label>
                  <textarea
                    id="appt-reason"
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Briefly describe your pain, injury, or rehabilitation requirement (or write Home Visit if requesting home inspection)"
                    maxLength={400}
                    className={inputClassName}
                  />
                </div>

                <motion.button
                  type="submit"
                  whileHover={isSubmitting ? undefined : { y: -1, scale: 1.008 }}
                  whileTap={isSubmitting ? undefined : { scale: 0.99 }}
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:from-[#1E40AF] hover:to-[#0369A1] disabled:cursor-not-allowed disabled:opacity-70 dark:from-sky-400 dark:to-blue-600"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4.5 w-4.5 animate-spin" />
                      <span>Submitting Request...</span>
                    </>
                  ) : (
                    <>
                      <CalendarDays className="h-4.5 w-4.5" />
                      <span>Confirm Appointment Request</span>
                    </>
                  )}
                </motion.button>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  )
}

export default Appointment
