import { useState } from "react"
import { motion } from "framer-motion"
import {
  Activity,
  ArrowUpRight,
  Calendar,
  Clock,
  Stethoscope,
  Target,
} from "lucide-react"
import { DEFAULT_WEBSITE_CMS, type CmsServiceItem } from "../lib/cmsDefaultData"
import { resolveCmsIcon } from "./public/cmsIconMap"
import MacGenieModal from "./public/MacGenieModal"
import Tilt3DCard from "./public/Tilt3DCard"

interface ServicesProps {
  services?: CmsServiceItem[]
}

function Services({ services = DEFAULT_WEBSITE_CMS.services }: ServicesProps) {
  const [selectedState, setSelectedState] = useState<{
    item: CmsServiceItem
    originRect: DOMRect
  } | null>(null)

  const handleBookFromModal = () => {
    setSelectedState(null)
    window.setTimeout(() => {
      document.getElementById("appointment")?.scrollIntoView({ behavior: "smooth" })
    }, 160)
  }

  return (
    <section id="services" className="relative px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4 }}
          className="mb-10 max-w-3xl space-y-2.5"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/95 px-3.5 py-1 text-xs font-semibold text-[#1D4ED8] shadow-sm dark:border-sky-400/30 dark:bg-slate-900/95 dark:text-sky-400">
            <Stethoscope className="h-3.5 w-3.5" />
            <span>Physiotherapy &amp; Rehabilitation Services</span>
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl dark:text-white">
            Focused clinical care for movement, strength, and recovery
          </h2>
          <p className="text-base text-[#475569] dark:text-[#DCEBFF]">
            Select any specialty card to inspect session structure, ideal conditions, and personalized care highlights.
          </p>
        </motion.div>

        {/* Crisp Structured Service Cards */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service, idx) => {
            const Icon = resolveCmsIcon(service.icon, Activity)
            return (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
              >
                <Tilt3DCard
                  onClick={(rect) =>
                    setSelectedState({ item: service, originRect: rect })
                  }
                  ariaLabel={`Open details for ${service.name}`}
                  className="group rounded-3xl border border-slate-200/85 bg-white/95 p-6 shadow-sm transition-colors hover:border-blue-300 dark:border-sky-400/25 dark:bg-slate-900/95 dark:hover:border-sky-400/50"
                >
                  <div className="flex h-full flex-col justify-between text-left">
                    <div>
                      <div className="mb-4 flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#0284C7] text-white shadow-sm transition-transform duration-200 group-hover:scale-105 dark:from-sky-400 dark:to-blue-600">
                          <Icon className="h-5.5 w-5.5" />
                        </div>
                        <span className="flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[#1D4ED8] transition group-hover:bg-[#1D4ED8] group-hover:text-white dark:border-sky-400/30 dark:bg-slate-800 dark:text-sky-400 dark:group-hover:bg-sky-400 dark:group-hover:text-slate-950">
                          <ArrowUpRight className="h-4 w-4" />
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-[#0F172A] sm:text-xl dark:text-white">
                        {service.name}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#DCEBFF]">
                        {service.shortDescription}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-200/80 pt-3.5 text-xs font-semibold text-[#1D4ED8] dark:border-sky-400/20 dark:text-sky-400">
                      <span>{service.duration}</span>
                      <span className="group-hover:underline">View details</span>
                    </div>
                  </div>
                </Tilt3DCard>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* True macOS Genie Modal */}
      <MacGenieModal
        isOpen={Boolean(selectedState)}
        originRect={selectedState?.originRect ?? null}
        onClose={() => setSelectedState(null)}
        ariaLabelledBy="service-modal-title"
        closeAriaLabel="Close service details"
        headerBadge={<span>Physiotherapy Program</span>}
      >
        {selectedState ? (
          <div className="p-6 sm:p-7">
            <div className="flex items-start gap-4">
              {(() => {
                const ModalIcon = resolveCmsIcon(selectedState.item.icon, Activity)
                return (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#0284C7] text-white shadow-sm dark:from-sky-400 dark:to-blue-600">
                    <ModalIcon className="h-6 w-6" />
                  </div>
                )
              })()}
              <div>
                <h3
                  id="service-modal-title"
                  className="text-2xl font-bold text-[#0F172A] dark:text-white"
                >
                  {selectedState.item.name}
                </h3>
                <p className="mt-1 text-xs font-medium text-[#475569] dark:text-sky-300">
                  Saadhana Physiotherapy &amp; Laser Clinic
                </p>
              </div>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[#334155] sm:text-base dark:text-[#DCEBFF]">
              {selectedState.item.detailedDescription}
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/85 bg-slate-50/90 p-3.5 dark:border-sky-400/25 dark:bg-slate-800/80">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8] uppercase dark:text-sky-400">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Typical Session</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-white">
                  {selectedState.item.duration}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/85 bg-blue-50/70 p-3.5 dark:border-sky-400/25 dark:bg-slate-800/80">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0284C7] uppercase dark:text-sky-300">
                  <Target className="h-3.5 w-3.5" />
                  <span>Ideal For</span>
                </div>
                <p className="mt-1 text-sm text-[#0F172A] dark:text-[#DCEBFF]">
                  {selectedState.item.idealFor}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-200/80 pt-4 dark:border-sky-400/20">
              <button
                type="button"
                onClick={() => setSelectedState(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-[#475569] transition hover:bg-slate-50 dark:border-sky-400/30 dark:text-[#DCEBFF] dark:hover:bg-sky-500/15"
              >
                Close
              </button>
              <motion.button
                type="button"
                whileHover={{ y: -1, scale: 1.015 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleBookFromModal}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-[#1E40AF] hover:to-[#0369A1] dark:from-sky-400 dark:to-blue-600"
              >
                <Calendar className="h-4 w-4" />
                <span>Book Appointment</span>
              </motion.button>
            </div>
          </div>
        ) : null}
      </MacGenieModal>
    </section>
  )
}

export default Services