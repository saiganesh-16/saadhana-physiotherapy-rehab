import { motion } from "framer-motion"
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Home,
  Phone,
  UserRoundCheck,
} from "lucide-react"

function HomeVisit() {
  const steps = [
    {
      number: "01",
      icon: Phone,
      title: "Contact the clinic",
      text: "Get in touch with our clinic team and discuss your home-visit requirement.",
    },
    {
      number: "02",
      icon: ClipboardCheck,
      title: "Discuss your needs",
      text: "Our team can understand the patient's requirements and arrange the visit.",
    },
    {
      number: "03",
      icon: UserRoundCheck,
      title: "Home visit",
      text: "A physiotherapy professional visits the patient's home for the planned care.",
    },
  ]

  const benefits = [
    "Convenient care at home",
    "Useful for patients who find travel difficult",
    "Home inspection and treatment available",
    "Visit arranged according to availability",
  ]

  return (
    <section
      id="home-visits"
      className="relative overflow-hidden bg-blue-950 py-14 sm:py-16 lg:py-20"
    >
      {/* Decorative background */}
      <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-blue-700/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-[28rem] w-[28rem] rounded-full bg-indigo-600/20 blur-3xl" />

      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Main content */}
        <div className="grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">

          {/* Left visual */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7 }}
            className="relative"
          >
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/10 p-7 shadow-2xl backdrop-blur-sm sm:p-10">

              {/* Decorative circles */}
              <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full border border-white/10" />
              <div className="absolute -bottom-24 -left-20 h-64 w-64 rounded-full border border-white/10" />

              <div className="relative">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10">
                  <Home className="h-8 w-8 text-white" />
                </div>

                <p className="mt-8 text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">
                  Home Physiotherapy
                </p>

                <h3 className="mt-3 text-3xl font-bold leading-tight text-white sm:text-4xl">
                  Care that can come to your doorstep.
                </h3>

                <p className="mt-5 text-sm leading-7 text-blue-100 sm:text-base">
                  For patients who require physiotherapy support at home,
                  Saadhana provides home inspection and treatment services
                  based on availability and individual requirements.
                </p>

                {/* Benefits */}
                <div className="mt-8 space-y-3">
                  {benefits.map((benefit) => (
                    <div
                      key={benefit}
                      className="flex items-start gap-3 text-sm text-white"
                    >
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-blue-200" />
                      <span>{benefit}</span>
                    </div>
                  ))}
                </div>

                {/* CTA */}
                <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                  <a
                    href="#appointment"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 font-semibold text-blue-950 transition duration-300 hover:-translate-y-0.5 hover:bg-blue-50"
                  >
                    <CalendarDays className="h-5 w-5" />
                    Request a Visit
                  </a>

                  <a
                    href="tel:+919908919220"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-3 font-semibold text-white transition duration-300 hover:bg-white/15"
                  >
                    <Phone className="h-5 w-5" />
                    Call Clinic
                  </a>
                </div>
              </div>
            </div>

            {/* Floating badge */}
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{
                duration: 3.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute -bottom-5 right-5 rounded-2xl border border-blue-100 bg-white p-4 shadow-xl sm:right-8"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                  <Home className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-sm font-bold text-blue-950">
                    Home Visits
                  </p>
                  <p className="text-xs text-slate-500">
                    Available on request
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* Right content */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7 }}
          >
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-200">
              How It Works
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Physiotherapy support without leaving home
            </h2>

            <p className="mt-5 max-w-2xl text-base leading-7 text-blue-100 sm:text-lg">
              Our home-visit service is designed for patients who may prefer
              or require physiotherapy care at their residence.
            </p>

            {/* Steps */}
            <div className="mt-10 space-y-5">
              {steps.map((step, index) => {
                const Icon = step.icon

                return (
                  <motion.div
                    key={step.number}
                    initial={{ opacity: 0, y: 15 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.45,
                      delay: index * 0.08,
                    }}
                    className="flex gap-4 rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur-sm transition duration-300 hover:bg-white/15"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10">
                      <Icon className="h-5 w-5 text-blue-200" />
                    </div>

                    <div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold tracking-wider text-blue-300">
                          {step.number}
                        </span>

                        <h3 className="font-bold text-white">
                          {step.title}
                        </h3>
                      </div>

                      <p className="mt-2 text-sm leading-6 text-blue-100">
                        {step.text}
                      </p>
                    </div>
                  </motion.div>
                )
              })}
            </div>

            {/* Bottom note */}
            <div className="mt-8 flex items-start gap-3 rounded-2xl border border-blue-300/10 bg-blue-900/40 p-4">
              <ArrowRight className="mt-0.5 h-5 w-5 shrink-0 text-blue-200" />

              <p className="text-sm leading-6 text-blue-100">
                Home visits are subject to therapist availability and service
                location. Please contact the clinic to discuss your requirement.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

export default HomeVisit