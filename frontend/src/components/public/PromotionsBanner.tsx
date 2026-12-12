import { useState } from "react"
import { motion } from "framer-motion"
import { ArrowRight, Calendar, Sparkles, X } from "lucide-react"
import type { CmsPromotionItem } from "../../lib/cmsDefaultData"

interface PromotionsBannerProps {
  promotions: CmsPromotionItem[]
}

function getSafeHref(href: string): string {
  const trimmed = (href || "").trim()
  if (
    trimmed.startsWith("#") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("tel:")
  ) {
    return trimmed
  }
  return "#appointment"
}

export function PromotionsBanner({ promotions }: PromotionsBannerProps) {
  const [dismissedIds, setDismissedIds] = useState<string[]>([])

  const visiblePromotions = promotions.filter(
    (promo) => promo.status === "PUBLISHED" && !dismissedIds.includes(promo.id),
  )

  if (visiblePromotions.length === 0) {
    return null
  }

  const handleCtaClick = (rawHref: string) => {
    const safeHref = getSafeHref(rawHref)
    if (safeHref.startsWith("#")) {
      const target = document.getElementById(safeHref.slice(1))
      if (target) {
        target.scrollIntoView({ behavior: "smooth" })
        return
      }
    }
    window.location.assign(safeHref)
  }

  return (
    <section
      aria-label="Clinic announcements and health camp offers"
      className="relative px-4 py-3 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl space-y-3">
        {visiblePromotions.map((promo) => (
          <motion.div
            key={promo.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className="relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white/90 p-4 shadow-sm sm:px-6 sm:py-5 dark:border-sky-400/25 dark:bg-slate-900/85"
          >
            <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-3.5 sm:items-center">
                {promo.imageUrl ? (
                  <img
                    src={promo.imageUrl}
                    alt={promo.title}
                    className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 object-cover shadow-sm dark:border-sky-400/30"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#0284C7] text-white shadow-sm dark:from-sky-400 dark:to-blue-600">
                    <Sparkles className="h-5 w-5" />
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {promo.badge ? (
                      <span className="inline-flex items-center rounded-full border border-blue-200/80 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#1D4ED8] uppercase dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
                        {promo.badge}
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] dark:text-[#DCEBFF]">
                      <Calendar className="h-3.5 w-3.5 text-[#0284C7] dark:text-sky-400" />
                      {promo.startDate} to {promo.endDate}
                    </span>
                    {promo.branchCodes.length > 0 ? (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F172A] dark:bg-sky-500/20 dark:text-white">
                        Branches: {promo.branchCodes.join(", ")}
                      </span>
                    ) : null}
                  </div>

                  <h3 className="text-base font-bold text-[#0F172A] sm:text-lg dark:text-white">
                    {promo.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#475569] dark:text-[#DCEBFF]">
                    {promo.description}
                  </p>
                  {promo.terms ? (
                    <p className="text-xs text-slate-500 dark:text-sky-200/80">
                      {promo.terms}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2.5 self-end lg:self-center">
                <motion.button
                  type="button"
                  whileHover={{ y: -1, scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleCtaClick(promo.ctaHref)}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-[#1E40AF] hover:to-[#0369A1] dark:from-sky-400 dark:to-blue-600"
                >
                  <span>{promo.ctaLabel || "Book Appointment"}</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>

                <button
                  type="button"
                  onClick={() => setDismissedIds((prev) => [...prev, promo.id])}
                  aria-label={`Dismiss ${promo.title}`}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#475569] transition hover:bg-slate-50 hover:text-[#0F172A] dark:border-sky-400/30 dark:bg-slate-800 dark:text-[#DCEBFF] dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

export default PromotionsBanner
