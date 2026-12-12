import { motion } from "framer-motion"
import {
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
} from "lucide-react"
import type { Branch } from "../lib/api"
import { DEFAULT_BRANCHES, DEFAULT_WEBSITE_CMS } from "../lib/cmsDefaultData"
import Tilt3DCard from "./public/Tilt3DCard"

interface BranchesProps {
  branches?: Branch[]
  loading?: boolean
  primaryPhone?: string
}

const KNOWN_BRANCH_MAP_URLS: Record<string, string> = {
  SIM: "https://maps.app.goo.gl/Q9xSZds9ssAerPPG8",
  KOT: "https://maps.app.goo.gl/EjAim2WCcWzuc24x5",
}

function isTrustedGoogleMapsUrl(url: string): boolean {
  const lower = url.toLowerCase()
  const hasHttpProtocol =
    lower.startsWith("https://") || lower.startsWith("http://")
  if (!hasHttpProtocol) return false
  return (
    lower.includes("google.com/maps") ||
    lower.includes("maps.app.goo.gl") ||
    lower.includes("goo.gl/maps")
  )
}

export function resolveBranchMapUrl(branch: Branch): string {
  const rawMapUrl = branch.mapUrl?.trim()
  if (rawMapUrl && isTrustedGoogleMapsUrl(rawMapUrl)) {
    return rawMapUrl
  }

  const code = branch.branchCode?.trim().toUpperCase()
  const nameLower = branch.name?.trim().toLowerCase() || ""

  if (code === "SIM" || nameLower.includes("simhachalam")) {
    return KNOWN_BRANCH_MAP_URLS.SIM
  }
  if (code === "KOT" || nameLower.includes("kothapalem")) {
    return KNOWN_BRANCH_MAP_URLS.KOT
  }

  const query = `Saadhana Physiotherapy & Laser Clinic ${branch.name} ${
    branch.address || "Visakhapatnam"
  }`
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    query,
  )}`
}

function sanitizePhoneHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "")
  return digits ? `tel:${digits}` : "tel:9908919220"
}

function Branches({
  branches = DEFAULT_BRANCHES,
  loading = false,
  primaryPhone = DEFAULT_WEBSITE_CMS.contact.primaryPhone,
}: BranchesProps) {
  const rawActive = branches.filter((b) => b.isActive !== false)
  const activeBranches = rawActive.length > 0 ? rawActive : DEFAULT_BRANCHES

  const handleBookBranch = () => {
    document.getElementById("appointment")?.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <section id="branches" className="relative px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.35 }}
          className="mb-10 max-w-3xl space-y-2.5"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/95 px-3.5 py-1 text-xs font-semibold text-[#1D4ED8] shadow-sm dark:border-sky-400/30 dark:bg-slate-900/95 dark:text-sky-400">
            <Building2 className="h-3.5 w-3.5" />
            <span>Clinic Network &amp; Locations</span>
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl dark:text-white">
            Accessible Saadhana branches across Visakhapatnam
          </h2>
          <p className="text-base text-[#475569] dark:text-[#DCEBFF]">
            Live branch directory connected to clinic operations. Select your nearest center to view timings, phone contact, or open Google Maps directions.
          </p>
        </motion.div>

        {/* Loading State */}
        {loading && activeBranches.length === 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="h-64 animate-pulse rounded-3xl border border-slate-200/85 bg-white/95 p-6 dark:border-sky-400/25 dark:bg-slate-900/95"
              />
            ))}
          </div>
        ) : activeBranches.length === 0 ? (
          <div className="rounded-3xl border border-slate-200/85 bg-white/95 p-8 text-center shadow-sm dark:border-sky-400/25 dark:bg-slate-900/95">
            <p className="text-base font-bold text-[#0F172A] dark:text-white">
              Branch information is temporarily unavailable.
            </p>
            <p className="mt-1.5 text-sm text-[#475569] dark:text-[#DCEBFF]">
              Please call{" "}
              <a
                href={sanitizePhoneHref(primaryPhone)}
                className="font-semibold text-[#1D4ED8] underline dark:text-sky-400"
              >
                {primaryPhone}
              </a>{" "}
              for directions and clinic timings.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {activeBranches.map((branch, idx) => {
              const mapHref = resolveBranchMapUrl(branch)
              const branchPhone = branch.phone?.trim() || primaryPhone
              const timings =
                branch.openingTime && branch.closingTime
                  ? `${branch.openingTime} – ${branch.closingTime}`
                  : "9:00 AM – 9:00 PM"

              return (
                <motion.div
                  key={branch.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.3, delay: idx * 0.04 }}
                  className="h-full"
                >
                  <Tilt3DCard
                    maxTilt={6}
                    liftScale={1.02}
                    className="rounded-3xl border border-slate-200/85 bg-white/95 p-6 shadow-sm hover:border-blue-300 dark:border-sky-400/25 dark:bg-slate-900/95 dark:hover:border-sky-400/50"
                  >
                    <article className="flex h-full flex-col justify-between">
                      <div>
                        <div className="mb-4 flex items-center justify-between gap-2">
                          <span className="rounded-lg border border-blue-200/80 bg-blue-50 px-3 py-1 text-xs font-bold tracking-wider text-[#1D4ED8] uppercase dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
                            {branch.branchCode}
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#1D4ED8] dark:bg-sky-400" />
                            Active Clinic
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-[#0F172A] sm:text-xl dark:text-white">
                          {branch.name}
                        </h3>

                        <div className="mt-4 space-y-2.5 text-sm text-[#475569] dark:text-[#DCEBFF]">
                          {branch.address ? (
                            <div className="flex items-start gap-2.5">
                              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8] dark:text-sky-400" />
                              <span>{branch.address}</span>
                            </div>
                          ) : null}

                          <div className="flex items-center gap-2.5">
                            <Clock className="h-4 w-4 shrink-0 text-[#1D4ED8] dark:text-sky-400" />
                            <span>{timings}</span>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <Phone className="h-4 w-4 shrink-0 text-[#1D4ED8] dark:text-sky-400" />
                            <a
                              href={sanitizePhoneHref(branchPhone)}
                              className="font-semibold text-[#0F172A] transition hover:text-[#1D4ED8] dark:text-white dark:hover:text-sky-400"
                            >
                              {branchPhone}
                            </a>
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-slate-200/80 pt-4 dark:border-sky-400/20">
                        <button
                          type="button"
                          onClick={handleBookBranch}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-[#1E40AF] hover:to-[#0369A1] dark:from-sky-400 dark:to-blue-600"
                        >
                          <Calendar className="h-3.5 w-3.5" />
                          <span>Book Here</span>
                        </button>

                        <a
                          href={mapHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] transition hover:border-blue-300 hover:bg-blue-50 dark:border-sky-400/30 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-sky-500/20"
                        >
                          <span>Get Directions</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </article>
                  </Tilt3DCard>
                </motion.div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}

export default Branches