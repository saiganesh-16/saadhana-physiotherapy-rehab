import { motion } from "framer-motion"
import { Award, CheckCircle2, HeartHandshake, Sparkles } from "lucide-react"
import { DEFAULT_WEBSITE_CMS, type CmsAboutData } from "../lib/cmsDefaultData"
import Tilt3DCard from "./public/Tilt3DCard"

interface AboutProps {
  about?: CmsAboutData
}

function About({ about = DEFAULT_WEBSITE_CMS.about }: AboutProps) {
  return (
    <section id="about" className="relative px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.18 }}
          transition={{ duration: 0.4 }}
          className="rounded-3xl border border-slate-200/85 bg-white/90 p-6 shadow-[0_16px_38px_-18px_rgba(15,23,42,0.12)] sm:p-10 dark:border-sky-400/25 dark:bg-slate-900/85 dark:shadow-[0_18px_42px_-18px_rgba(2,132,199,0.22)]"
        >
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/85 px-3.5 py-1 text-xs font-semibold text-[#1D4ED8] dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
                <HeartHandshake className="h-3.5 w-3.5" />
                <span>{about.subtitle}</span>
              </div>

              <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl dark:text-white">
                {about.title}
              </h2>

              <p className="text-base leading-relaxed text-[#475569] dark:text-[#DCEBFF]">
                {about.description}
              </p>

              <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200/85 bg-slate-50/90 px-4 py-2.5 text-sm font-semibold text-[#0F172A] dark:border-sky-400/25 dark:bg-slate-800/80 dark:text-white">
                <Award className="h-4.5 w-4.5 shrink-0 text-[#1D4ED8] dark:text-sky-400" />
                <span>Focused on measurable comfort, mobility, and confidence</span>
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:col-span-6">
              {about.highlights.map((highlight, idx) => (
                <motion.div
                  key={`${idx}-${highlight.slice(0, 20)}`}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.32, delay: idx * 0.05 }}
                >
                  <Tilt3DCard
                    maxTilt={6}
                    liftY={-4}
                    className="rounded-2xl border border-slate-200/85 bg-slate-50/80 p-4 shadow-sm dark:border-sky-400/25 dark:bg-slate-800/80"
                  >
                    <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#0284C7] text-white shadow-sm dark:from-sky-400 dark:to-blue-600">
                      {idx === 0 ? (
                        <Sparkles className="h-4 w-4" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                    </div>
                    <p className="text-sm font-medium leading-relaxed text-[#0F172A] dark:text-[#DCEBFF]">
                      {highlight}
                    </p>
                  </Tilt3DCard>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

export default About