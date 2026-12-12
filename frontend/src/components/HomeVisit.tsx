import { motion } from "framer-motion"
import { Calendar, CheckCircle2, Home, MapPin, Phone } from "lucide-react"
import { DEFAULT_WEBSITE_CMS, type CmsHomeVisitData } from "../lib/cmsDefaultData"
import Tilt3DCard from "./public/Tilt3DCard"

interface HomeVisitProps {
  homeVisit?: CmsHomeVisitData
}

function sanitizePhoneHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "")
  return digits ? `tel:${digits}` : "tel:9908919220"
}

function HomeVisit({
  homeVisit = DEFAULT_WEBSITE_CMS.homeVisit,
}: HomeVisitProps) {
  if (!homeVisit.enabled) {
    return null
  }

  const scrollToAppointment = () => {
    document.getElementById("appointment")?.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <section id="home-visit" className="relative px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.18 }}
          transition={{ duration: 0.4 }}
        >
          <Tilt3DCard
            maxTilt={4}
            liftY={-4}
            liftScale={1.008}
            className="rounded-3xl border border-slate-200/85 bg-white/90 p-6 shadow-[0_16px_40px_-18px_rgba(15,23,42,0.12)] sm:p-10 dark:border-sky-400/25 dark:bg-slate-900/85 dark:shadow-[0_18px_42px_-18px_rgba(2,132,199,0.22)]"
          >
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/85 px-3.5 py-1 text-xs font-semibold text-[#1D4ED8] dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
                  <Home className="h-3.5 w-3.5" />
                  <span>Home Inspection &amp; Doorstep Physiotherapy</span>
                </div>

                <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl dark:text-white">
                  {homeVisit.title}
                </h2>

                <p className="text-base leading-relaxed text-[#475569] dark:text-[#DCEBFF]">
                  {homeVisit.description}
                </p>

                <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200/85 bg-slate-50/90 p-3.5 text-sm text-[#475569] dark:border-sky-400/25 dark:bg-slate-800/80 dark:text-[#DCEBFF]">
                  <MapPin className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#1D4ED8] dark:text-sky-400" />
                  <div>
                    <span className="font-semibold text-[#0F172A] dark:text-white">
                      Coverage Areas:{" "}
                    </span>
                    <span>{homeVisit.areasCovered}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <motion.button
                    type="button"
                    whileHover={{ y: -1, scale: 1.015 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={scrollToAppointment}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-[#1E40AF] hover:to-[#0369A1] dark:from-sky-400 dark:to-blue-600"
                  >
                    <Calendar className="h-4 w-4" />
                    <span>Request Home Visit</span>
                  </motion.button>

                  <motion.a
                    href={sanitizePhoneHref(homeVisit.phone)}
                    whileHover={{ y: -1, scale: 1.015 }}
                    whileTap={{ scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] shadow-sm transition hover:border-blue-300 hover:bg-blue-50/70 dark:border-sky-400/30 dark:bg-slate-800 dark:text-white dark:hover:bg-sky-500/20"
                  >
                    <Phone className="h-4 w-4 text-[#1D4ED8] dark:text-sky-400" />
                    <span>Call {homeVisit.phone}</span>
                  </motion.a>
                </div>
              </div>

              <div className="grid gap-3 lg:col-span-5">
                {[
                  {
                    title: "Post-Surgical & Mobility Care",
                    desc: "Supportive recovery when climbing stairs or travelling is difficult.",
                  },
                  {
                    title: "Neurological & Geriatric Rehab",
                    desc: "Balance, walking assistance, and gentle home movement practice.",
                  },
                  {
                    title: "Scheduled by Clinic Team",
                    desc: "Home visits are coordinated based on physiotherapist availability.",
                  },
                ].map((card) => (
                  <div
                    key={card.title}
                    className="flex items-start gap-3 rounded-2xl border border-slate-200/85 bg-slate-50/85 p-4 shadow-sm dark:border-sky-400/20 dark:bg-slate-800/80"
                  >
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1D4ED8] dark:text-sky-400" />
                    <div>
                      <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                        {card.title}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#475569] dark:text-[#DCEBFF]">
                        {card.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Tilt3DCard>
        </motion.div>
      </div>
    </section>
  )
}

export default HomeVisit