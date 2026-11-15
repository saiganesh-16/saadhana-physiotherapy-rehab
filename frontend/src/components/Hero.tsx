import { motion } from "framer-motion"
import {
  Activity,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Home,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react"

function Hero() {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-slate-50 pt-28 sm:pt-32"
    >
      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-32 top-24 h-72 w-72 rounded-full bg-blue-200/30 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 top-40 h-96 w-96 rounded-full bg-indigo-200/30 blur-3xl" />

      <div className="relative mx-auto grid min-h-[calc(100vh-5rem)] w-full max-w-7xl items-center gap-12 px-4 pb-16 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:pb-20">

        {/* LEFT CONTENT */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          {/* Small label */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700 shadow-sm sm:text-sm">
            <Sparkles className="h-4 w-4" />
            Saadhana Physiotherapy & Laser Clinic
          </div>

          {/* Main heading */}
          <h1 className="max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight text-blue-950 sm:text-5xl lg:text-6xl xl:text-7xl">
            Helping You
            <span className="block text-blue-700">
              Move Better.
            </span>
            Live Better.
          </h1>

          {/* Description */}
          <p className="mt-6 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
            Professional physiotherapy care focused on supporting recovery,
            mobility, strength, and everyday movement with personalised
            treatment and guidance.
          </p>

          {/* Home visit badge */}
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-900 sm:inline-flex">
            <Home className="h-5 w-5 text-blue-700" />
            <span>Home inspection & treatment available</span>
          </div>

          {/* Buttons */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#appointment"
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-blue-900 px-6 py-3.5 font-semibold text-white shadow-lg shadow-blue-900/15 transition duration-300 hover:-translate-y-0.5 hover:bg-blue-800"
            >
              <CalendarDays className="h-5 w-5" />
              Book Appointment
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </a>

            <a
              href="tel:+919908919220"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-3.5 font-semibold text-slate-800 transition duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:text-blue-700"
            >
              <Phone className="h-5 w-5" />
              Call Now
            </a>
          </div>

          {/* Trust stats */}
          <div className="mt-10 grid max-w-xl grid-cols-3 divide-x divide-slate-200 border-t border-slate-200 pt-7">
            <div className="pr-3">
              <p className="text-2xl font-bold text-blue-950 sm:text-3xl">
                8+
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                Years of experience
              </p>
            </div>

            <div className="px-3">
              <p className="text-2xl font-bold text-blue-950 sm:text-3xl">
                10+
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                Experienced staff
              </p>
            </div>

            <div className="pl-3">
              <p className="text-2xl font-bold text-blue-950 sm:text-3xl">
                3
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                Clinic branches
              </p>
            </div>
          </div>
        </motion.div>

        {/* RIGHT VISUAL */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.15 }}
          className="relative mx-auto w-full max-w-xl"
        >
          {/* Main visual card */}
          <div className="relative overflow-hidden rounded-[2rem] border border-white/70 bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-800 p-6 shadow-2xl shadow-blue-950/20 sm:p-8">

            {/* Decorative circles */}
            <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full border border-white/10" />
            <div className="absolute -bottom-24 -left-20 h-64 w-64 rounded-full border border-white/10" />

            {/* Floating top badge */}
            <div className="relative flex justify-end">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs font-medium text-white backdrop-blur-md">
                <ShieldCheck className="h-4 w-4" />
                Professional Care
              </div>
            </div>

            {/* Central visual */}
            <div className="relative flex min-h-[330px] items-center justify-center sm:min-h-[390px]">

              {/* Glow */}
              <div className="absolute h-64 w-64 rounded-full bg-blue-400/20 blur-3xl" />

              {/* Circular therapy visual */}
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="relative flex h-56 w-56 items-center justify-center rounded-full border border-white/20 bg-white/10 shadow-2xl backdrop-blur-sm sm:h-64 sm:w-64"
              >
                <div className="flex h-40 w-40 items-center justify-center rounded-full bg-white/10 sm:h-48 sm:w-48">
                  <Activity className="h-20 w-20 text-white sm:h-24 sm:w-24" />
                </div>
              </motion.div>

              {/* Floating card 1 */}
              <motion.div
                animate={{ y: [0, 6, 0] }}
                transition={{
                  duration: 3.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute left-0 top-12 rounded-2xl border border-white/10 bg-white/10 p-4 text-white shadow-xl backdrop-blur-md"
              >
                <CheckCircle2 className="mb-2 h-5 w-5 text-blue-200" />
                <p className="text-sm font-semibold">
                  Personalised Care
                </p>
                <p className="mt-1 text-xs text-blue-100">
                  Patient-focused approach
                </p>
              </motion.div>

              {/* Floating card 2 */}
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{
                  duration: 3.8,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute bottom-10 right-0 rounded-2xl border border-white/10 bg-white/10 p-4 text-white shadow-xl backdrop-blur-md"
              >
                <Home className="mb-2 h-5 w-5 text-blue-200" />
                <p className="text-sm font-semibold">
                  Home Visits
                </p>
                <p className="mt-1 text-xs text-blue-100">
                  Care at your doorstep
                </p>
              </motion.div>
            </div>

            {/* Bottom information */}
            <div className="relative rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-md">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-white">
                    Physiotherapy & Rehabilitation
                  </p>
                  <p className="mt-1 text-xs text-blue-100">
                    Ortho • Neuro • Cardio • Sports & more
                  </p>
                </div>

                <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 sm:flex">
                  <Activity className="h-5 w-5 text-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Small decorative shadow */}
          <div className="absolute -bottom-5 left-8 right-8 -z-10 h-16 rounded-full bg-blue-900/20 blur-2xl" />
        </motion.div>
      </div>
    </section>
  )
}

export default Hero