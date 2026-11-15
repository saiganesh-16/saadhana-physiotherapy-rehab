import { motion } from "framer-motion"
import {
  Activity,
  CheckCircle2,
  HeartPulse,
  Home,
  Users,
} from "lucide-react"

function About() {
  const highlights = [
    {
      icon: Activity,
      title: "8+ Years",
      text: "Experience in physiotherapy care",
    },
    {
      icon: Users,
      title: "10+ Staff",
      text: "Experienced and supportive team",
    },
    {
      icon: Home,
      title: "Home Visits",
      text: "Home inspection and treatment available",
    },
  ]

  const careAreas = [
    "Ortho Conditions",
    "Neuro Conditions",
    "Cardio Conditions",
    "Sports Injuries",
  ]

  return (
    <section
      id="about"
      className="relative overflow-hidden bg-white py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Section heading */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-3xl text-center"
        >
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
            About Saadhana
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight text-blue-950 sm:text-4xl lg:text-5xl">
            Care focused on helping you move forward
          </h2>

          <p className="mt-5 text-base leading-7 text-slate-600 sm:text-lg">
            Saadhana Physiotherapy & Laser Clinic provides physiotherapy care
            with a focus on personalised treatment, rehabilitation, mobility,
            and support throughout the recovery journey.
          </p>
        </motion.div>

        {/* Main content */}
        <div className="mt-10 grid items-center gap-10 lg:grid-cols-2 lg:gap-16">

          {/* Visual */}
          <motion.div
            initial={{ opacity: 0, x: -35 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7 }}
            className="relative"
          >
            <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-800 p-7 shadow-2xl shadow-blue-950/15 sm:p-10">

              {/* Decorative circles */}
              <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full border border-white/10" />
              <div className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full border border-white/10" />

              <div className="relative">

                {/* Main icon */}
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm">
                  <HeartPulse className="h-10 w-10 text-white" />
                </div>

                <p className="mt-10 text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">
                  Saadhana Physiotherapy & Laser Clinic
                </p>

                <h3 className="mt-3 text-3xl font-bold leading-tight text-white sm:text-4xl">
                  Professional care with a patient-focused approach.
                </h3>

                <p className="mt-5 max-w-lg text-sm leading-7 text-blue-100 sm:text-base">
                  Our clinic combines physiotherapy guidance, therapeutic
                  techniques, exercise-based rehabilitation, and supportive
                  care according to the patient's needs.
                </p>

                {/* Care areas */}
                <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {careAreas.map((area) => (
                    <div
                      key={area}
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3 py-3 text-sm text-white backdrop-blur-sm"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-200" />
                      {area}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Floating experience card */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4, duration: 0.5 }}
              className="absolute -bottom-6 right-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:right-8"
            >
              <p className="text-2xl font-bold text-blue-950">8+</p>
              <p className="text-xs font-medium text-slate-500">
                Years of experience
              </p>
            </motion.div>
          </motion.div>

          {/* Text + highlights */}
          <motion.div
            initial={{ opacity: 0, x: 35 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7 }}
          >
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">
              Why Saadhana
            </p>

            <h3 className="mt-3 text-3xl font-bold leading-tight text-blue-950 sm:text-4xl">
              A clinic designed around your recovery journey.
            </h3>

            <p className="mt-6 text-base leading-7 text-slate-600">
              Physiotherapy is often a process that continues over multiple
              visits. Saadhana is designed to provide a supportive environment
              where patients can receive treatment, exercise guidance, and
              follow-up care as part of their rehabilitation journey.
            </p>

            <p className="mt-4 text-base leading-7 text-slate-600">
              The clinic also provides home inspection and treatment for
              patients who require care at home.
            </p>

            {/* Highlights */}
            <div className="mt-8 space-y-4">
              {highlights.map((item) => {
                const Icon = item.icon

                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 transition duration-300 hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50/50"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                      <Icon className="h-5 w-5" />
                    </div>

                    <div>
                      <h4 className="font-semibold text-blue-950">
                        {item.title}
                      </h4>

                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        {item.text}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Branch information */}
            <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50 p-5">
              <p className="text-sm font-semibold text-blue-950">
                Three locations serving patients
              </p>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                Simhachalam • Prahaladhapuram • Kothapalem
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

export default About