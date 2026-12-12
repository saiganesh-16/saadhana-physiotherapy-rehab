import { useEffect, useState } from "react"
import { animate, motion, useReducedMotion } from "framer-motion"
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Home,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import type { Branch } from "../lib/api"
import { DEFAULT_WEBSITE_CMS, type CmsHeroData } from "../lib/cmsDefaultData"
import Tilt3DCard from "./public/Tilt3DCard"

interface HeroProps {
  hero?: CmsHeroData
  primaryPhone?: string
  homeVisitEnabled?: boolean
  branches?: Branch[]
}

function sanitizePhoneHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "")
  return digits ? `tel:${digits}` : "tel:9908919220"
}

function AnimatedStatValue({ value }: { value: string }) {
  const prefersReducedMotion = useReducedMotion()
  const match = /^(\d+)(.*)$/.exec(value.trim())
  const targetNum = match ? Number(match[1]) : null
  const suffix = match ? match[2] : ""

  const [displayNum, setDisplayNum] = useState<number>(targetNum ?? 0)

  useEffect(() => {
    if (targetNum === null || prefersReducedMotion) {
      if (targetNum !== null) setDisplayNum(targetNum)
      return
    }

    setDisplayNum(0)
    const controls = animate(0, targetNum, {
      duration: 1.05,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplayNum(Math.round(latest)),
    })

    return () => controls.stop()
  }, [targetNum, prefersReducedMotion])

  if (targetNum === null) {
    return <span>{value}</span>
  }

  return (
    <span>
      {displayNum}
      {suffix}
    </span>
  )
}

function Hero({
  hero = DEFAULT_WEBSITE_CMS.hero,
  primaryPhone = DEFAULT_WEBSITE_CMS.contact.primaryPhone,
  homeVisitEnabled = DEFAULT_WEBSITE_CMS.homeVisit.enabled,
  branches = [],
}: HeroProps) {
  const activeBranches = branches.filter((b) => b.isActive !== false)
  const displayBranchNames =
    activeBranches.length > 0
      ? activeBranches.map((b) => b.name)
      : ["Simhachalam", "Prahaladhapuram", "Kothapalem"]

  const scrollToAppointment = () => {
    document.getElementById("appointment")?.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <section
      id="home"
      className="relative px-4 pt-28 pb-12 sm:px-6 sm:pt-32 sm:pb-16 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6 lg:col-span-7"
          >
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-blue-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#1D4ED8] uppercase shadow-sm dark:border-sky-400/30 dark:bg-slate-900/85 dark:text-sky-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{hero.badge}</span>
            </div>

            {/* Refined Executive Clinical Headline */}
            <div className="space-y-2.5">
              <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl lg:text-5xl dark:text-white">
                <span className="bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] bg-clip-text text-transparent dark:from-white dark:to-sky-300">
                  Saadhana Physiotherapy
                </span>{" "}
                &amp; Laser Clinic
              </h1>

              <p className="text-lg font-semibold tracking-tight text-[#1E293B] sm:text-xl dark:text-[#DCEBFF]">
                {hero.title}{" "}
                <span className="text-[#1D4ED8] dark:text-sky-400">
                  {hero.highlightText}
                </span>
              </p>
            </div>

            <p className="max-w-2xl text-base leading-relaxed text-[#475569] sm:text-lg dark:text-slate-300">
              {hero.description}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <motion.button
                type="button"
                whileHover={{ y: -2, scale: 1.015 }}
                whileTap={{ scale: 0.98 }}
                onClick={scrollToAppointment}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:from-[#1E40AF] hover:to-[#0369A1] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:ring-offset-2 sm:text-base dark:from-sky-400 dark:to-blue-600 dark:focus:ring-offset-[#040B1A]"
              >
                <Calendar className="h-4.5 w-4.5" />
                <span>{hero.primaryCtaText}</span>
                <ArrowRight className="h-4.5 w-4.5" />
              </motion.button>

              <motion.a
                href={sanitizePhoneHref(primaryPhone)}
                whileHover={{ y: -2, scale: 1.015 }}
                whileTap={{ scale: 0.98 }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white/90 px-5 py-3 text-sm font-semibold text-[#0F172A] shadow-sm transition hover:border-blue-300 hover:bg-blue-50/70 sm:text-base dark:border-sky-400/30 dark:bg-slate-900/85 dark:text-white dark:hover:bg-sky-500/20"
              >
                <Phone className="h-4.5 w-4.5 text-[#1D4ED8] dark:text-sky-400" />
                <span>
                  {hero.secondaryCtaText}: {primaryPhone}
                </span>
              </motion.a>
            </div>

            {/* Quick clinical assurance chips */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs font-medium text-[#475569] dark:text-[#DCEBFF]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/85 bg-white/90 px-3.5 py-1.5 dark:border-sky-400/25 dark:bg-slate-900/80">
                <ShieldCheck className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-sky-400" />
                Doctor-Supervised Rehabilitation
              </span>
              {homeVisitEnabled ? (
                <a
                  href="#home-visit"
                  onClick={(e) => {
                    e.preventDefault()
                    document
                      .getElementById("home-visit")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/85 bg-blue-50/85 px-3.5 py-1.5 text-[#1D4ED8] transition hover:bg-blue-100/80 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300"
                >
                  <Home className="h-3.5 w-3.5" />
                  Home Inspection Visits Available
                </a>
              ) : null}
            </div>

            {/* Crisp Structured Stat Cards */}
            <div className="grid grid-cols-3 gap-3 pt-2 sm:gap-4">
              {hero.stats.map((stat, idx) => (
                <Tilt3DCard
                  key={`${stat.label}-${idx}`}
                  maxTilt={6}
                  liftY={-4}
                  className="rounded-2xl border border-slate-200/85 bg-white/90 p-3.5 shadow-sm sm:p-4 dark:border-sky-400/25 dark:bg-slate-900/85"
                >
                  <p className="text-2xl font-bold text-[#1D4ED8] sm:text-3xl dark:text-sky-400">
                    <AnimatedStatValue value={stat.value} />
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-[#475569] sm:text-sm dark:text-[#DCEBFF]">
                    {stat.label}
                  </p>
                </Tilt3DCard>
              ))}
            </div>
          </motion.div>

          {/* Right Column: Structured Clinical Overview Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="lg:col-span-5"
          >
            <Tilt3DCard
              maxTilt={5}
              liftY={-5}
              liftScale={1.01}
              className="rounded-3xl border border-slate-200/85 bg-white/90 p-6 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.14)] sm:p-7 dark:border-sky-400/25 dark:bg-slate-900/85 dark:shadow-[0_20px_46px_-18px_rgba(2,132,199,0.24)]"
            >
              {hero.bannerImageUrl ? (
                <div className="mb-5 overflow-hidden rounded-2xl border border-slate-200/80 dark:border-sky-400/20">
                  <img
                    src={hero.bannerImageUrl}
                    alt={hero.badge}
                    className="h-44 w-full object-cover"
                  />
                </div>
              ) : null}

              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold tracking-wider text-[#1D4ED8] uppercase dark:text-sky-400">
                    Clinical Recovery Network
                  </span>
                  <h2 className="mt-1 text-xl font-bold text-[#0F172A] dark:text-white">
                    Structured Care Across Visakhapatnam
                  </h2>
                </div>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#0284C7] text-white shadow-sm dark:from-sky-400 dark:to-blue-600">
                  <Building2 className="h-5 w-5" />
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                {[
                  "Pain & Inflammation Modulation (PEMF, IFT, TENS, Ultrasound)",
                  "Laser & Deep Tissue Recovery (Longwave Diathermy, Needling)",
                  "Guided Active Rehabilitation & Spinal Traction Care",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-2.5 rounded-xl border border-slate-200/75 bg-slate-50/90 px-3.5 py-2.5 text-sm font-medium text-[#0F172A] dark:border-sky-400/20 dark:bg-slate-800/80 dark:text-[#DCEBFF]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8] dark:text-sky-400" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {/* Active Clinic Branches Preview */}
              <div className="mt-5 border-t border-slate-200/80 pt-4 dark:border-sky-400/20">
                <p className="mb-2.5 text-xs font-semibold tracking-wider text-[#475569] uppercase dark:text-[#DCEBFF]">
                  Active Branches ({displayBranchNames.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {displayBranchNames.map((name) => (
                    <a
                      key={name}
                      href="#branches"
                      onClick={(e) => {
                        e.preventDefault()
                        document
                          .getElementById("branches")
                          ?.scrollIntoView({ behavior: "smooth" })
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] transition hover:border-blue-300 hover:bg-blue-50 dark:border-sky-400/30 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-sky-500/20 dark:hover:text-white"
                    >
                      {name}
                    </a>
                  ))}
                </div>
              </div>
            </Tilt3DCard>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

export default Hero