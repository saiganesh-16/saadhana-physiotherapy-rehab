import { motion } from "framer-motion"
import {
  Award,
  BriefcaseMedical,
  CheckCircle2,
  GraduationCap,
  Home,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react"

function Doctors() {
  const doctors = [
    {
      name: "Dr. Rama Krishna Barre",
      qualification: "BPT, MIAP, CLT (USA)",
      registration: "Regd. No. L-50744",
      role: "Physiotherapy Care",
      description:
        "Provides physiotherapy care and rehabilitation support with a patient-focused approach.",
    },
    {
      name: "Dr. Ravi Teja Barre",
      qualification: "B.P.T",
      registration: "",
      role: "Sports Physiotherapist",
      description:
        "Provides physiotherapy and sports rehabilitation support with a focus on movement and recovery.",
    },
    {
      name: "Dr. Dinesh",
      qualification: "Physiotherapy",
      registration: "",
      role: "Clinical Team",
      description:
        "Part of the Saadhana clinical team supporting patients through physiotherapy care and rehabilitation.",
    },
  ]

  const teamHighlights = [
    {
      icon: Users,
      title: "Experienced Team",
      text: "A team of experienced staff supporting daily clinic operations and patient care.",
    },
    {
      icon: Home,
      title: "Home Visits",
      text: "Home inspection and treatment are available for patients who require care at home.",
    },
    {
      icon: ShieldCheck,
      title: "Patient-Focused Care",
      text: "Treatment and rehabilitation guidance can be tailored to individual requirements.",
    },
  ]

  return (
    <section
      id="doctors"
      className="relative overflow-hidden bg-slate-50 py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
            <Stethoscope className="h-7 w-7" />
          </div>

          <p className="mt-6 text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
            Our Clinical Team
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight text-blue-950 sm:text-4xl lg:text-5xl">
            Meet the people behind your care
          </h2>

          <p className="mt-5 text-base leading-7 text-slate-600 sm:text-lg">
            Our clinical team works alongside patients throughout their
            physiotherapy and rehabilitation journey.
          </p>
        </motion.div>

        {/* Doctor cards */}
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {doctors.map((doctor, index) => (
            <motion.article
              key={doctor.name}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.55,
                delay: index * 0.08,
              }}
              className="group overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/5"
            >
              {/* Profile visual */}
              <div className="relative flex h-64 items-center justify-center overflow-hidden bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-800">
                <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full border border-white/10" />
                <div className="absolute -bottom-20 -left-16 h-56 w-56 rounded-full border border-white/10" />

                <div className="relative flex h-28 w-28 items-center justify-center rounded-full border border-white/20 bg-white/10 shadow-2xl backdrop-blur-sm transition duration-500 group-hover:scale-105">
                  <Stethoscope className="h-12 w-12 text-white" />
                </div>

                <div className="absolute left-5 top-5 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-100 backdrop-blur-sm">
                  Saadhana Clinic
                </div>
              </div>

              {/* Details */}
              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-blue-600">
                  {doctor.role}
                </p>

                <h3 className="mt-2 text-xl font-bold text-blue-950">
                  {doctor.name}
                </h3>

                <div className="mt-4 space-y-2">
                  <div className="flex items-start gap-2 text-sm text-slate-600">
                    <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>{doctor.qualification}</span>
                  </div>

                  {doctor.registration && (
                    <div className="flex items-start gap-2 text-sm text-slate-600">
                      <Award className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      <span>{doctor.registration}</span>
                    </div>
                  )}
                </div>

                <p className="mt-5 text-sm leading-6 text-slate-600">
                  {doctor.description}
                </p>

                <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs font-medium text-slate-500">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  Professional physiotherapy care
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        {/* Team highlights */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="mt-10 rounded-[2rem] bg-blue-950 p-6 sm:p-8 lg:p-10"
        >
          <div className="grid gap-6 lg:grid-cols-3">
            {teamHighlights.map((item) => {
              const Icon = item.icon

              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur-sm"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                    <Icon className="h-5 w-5 text-blue-200" />
                  </div>

                  <h3 className="mt-5 font-bold text-white">
                    {item.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-blue-100">
                    {item.text}
                  </p>
                </div>
              )
            })}
          </div>
        </motion.div>

        {/* Team count */}
        <div className="mt-8 flex items-center justify-center gap-3 text-center">
          <BriefcaseMedical className="h-5 w-5 text-blue-600" />

          <p className="text-sm text-slate-600">
            Supported by an experienced team of{" "}
            <span className="font-bold text-blue-950">10+ staff members</span>
          </p>
        </div>
      </div>
    </section>
  )
}

export default Doctors