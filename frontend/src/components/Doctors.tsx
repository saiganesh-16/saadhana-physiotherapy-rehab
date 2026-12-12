import { useState } from "react"
import { motion } from "framer-motion"
import { Award, BadgeCheck, MapPin, Stethoscope, UserCheck } from "lucide-react"
import { DEFAULT_WEBSITE_CMS, type CmsDoctorItem } from "../lib/cmsDefaultData"
import AnimatedDoctorAvatar from "./public/AnimatedDoctorAvatar"
import Tilt3DCard from "./public/Tilt3DCard"

interface DoctorsProps {
  doctors?: CmsDoctorItem[]
}

function Doctors({ doctors = DEFAULT_WEBSITE_CMS.doctors }: DoctorsProps) {
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({})

  return (
    <section id="doctors" className="relative px-4 py-14 sm:px-6 lg:px-8">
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
            <UserCheck className="h-3.5 w-3.5" />
            <span>Our Clinical Team</span>
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl dark:text-white">
            Experienced physiotherapists dedicated to attentive recovery
          </h2>
          <p className="text-base text-[#475569] dark:text-[#DCEBFF]">
            Personal assessment, clear treatment communication, and consistent follow-up across all Saadhana clinic branches.
          </p>
        </motion.div>

        {/* Doctor 3D Cards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {doctors.map((doctor, idx) => {
            const hasPhoto =
              Boolean(doctor.photoUrl?.trim()) && !brokenPhotos[doctor.id]

            return (
              <motion.div
                key={doctor.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.36, delay: idx * 0.05 }}
              >
                <Tilt3DCard
                  maxTilt={6}
                  liftY={-6}
                  className="group rounded-3xl border border-slate-200/85 bg-white/95 p-6 shadow-sm transition-colors hover:border-blue-300 dark:border-sky-400/25 dark:bg-slate-900/95 dark:hover:border-sky-400/50"
                >
                  <article className="flex h-full flex-col justify-between">
                    <div>
                      <div className="mb-5 flex items-center gap-4">
                        {hasPhoto ? (
                          <div className="relative h-16 w-16 shrink-0">
                            <div className="h-full w-full overflow-hidden rounded-2xl border border-blue-200/90 shadow-sm dark:border-sky-400/35">
                              <img
                                src={doctor.photoUrl}
                                alt={doctor.name}
                                loading="lazy"
                                decoding="async"
                                onError={() =>
                                  setBrokenPhotos((prev) => ({
                                    ...prev,
                                    [doctor.id]: true,
                                  }))
                                }
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            </div>
                            <span
                              title="Verified Clinician"
                              className="absolute -right-1.5 -bottom-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#1D4ED8] text-white shadow-sm dark:border-slate-900 dark:bg-sky-400 dark:text-slate-950"
                            >
                              <BadgeCheck className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        ) : (
                          <AnimatedDoctorAvatar
                            name={doctor.name}
                            variantIndex={idx}
                          />
                        )}

                        <div>
                          <h3 className="text-lg font-bold text-[#0F172A] sm:text-xl dark:text-white">
                            {doctor.name}
                          </h3>
                          <p className="mt-0.5 text-xs font-semibold text-[#1D4ED8] dark:text-sky-400">
                            {doctor.qualification}
                          </p>
                        </div>
                      </div>

                      <div className="mb-3.5 inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/85 px-3 py-1 text-xs font-semibold text-[#0284C7] dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300">
                        <Stethoscope className="h-3.5 w-3.5" />
                        <span>{doctor.specialization}</span>
                      </div>

                      <p className="text-sm leading-relaxed text-[#475569] dark:text-[#DCEBFF]">
                        {doctor.bio}
                      </p>
                    </div>

                    <div className="mt-5 space-y-2 border-t border-slate-200/80 pt-4 text-xs font-medium text-[#475569] dark:border-sky-400/20 dark:text-[#DCEBFF]">
                      <div className="flex items-center gap-2">
                        <Award className="h-4 w-4 shrink-0 text-[#1D4ED8] dark:text-sky-400" />
                        <span>{doctor.experience}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 shrink-0 text-[#1D4ED8] dark:text-sky-400" />
                        <span>{doctor.branchLabel}</span>
                      </div>
                    </div>
                  </article>
                </Tilt3DCard>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default Doctors