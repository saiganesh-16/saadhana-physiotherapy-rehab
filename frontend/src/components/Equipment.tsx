import { motion } from "framer-motion"
import {
  Activity,
  ArrowUpRight,
  Bed,
  CircleDot,
  Dumbbell,
  HeartPulse,
  Move3D,
  Radio,
  ScanLine,
  Sparkles,
  Waves,
  Zap,
} from "lucide-react"

function Equipment() {
  const equipment = [
    {
      icon: Zap,
      name: "PEMF",
      description:
        "Pulsed electromagnetic field therapy equipment used as part of appropriate physiotherapy treatment.",
    },
    {
      icon: Radio,
      name: "TENS",
      description:
        "Transcutaneous electrical nerve stimulation equipment used as part of selected treatment programs.",
    },
    {
      icon: Waves,
      name: "IFT",
      description:
        "Interferential therapy equipment used within appropriate physiotherapy treatment plans.",
    },
    {
      icon: ScanLine,
      name: "Ultrasound",
      description:
        "Therapeutic ultrasound equipment used as part of selected physiotherapy applications.",
    },
    {
      icon: Activity,
      name: "Longwave Diathermy",
      description:
        "Diathermy equipment available for appropriate physiotherapy applications.",
    },
    {
      icon: Move3D,
      name: "Therapeutic Massager",
      description:
        "Massage equipment used to support selected physiotherapy and rehabilitation routines.",
    },
    {
      icon: Bed,
      name: "Stretch / Traction Bed",
      description:
        "Specialised treatment equipment used for appropriate stretching and traction-based therapy.",
    },
    {
      icon: Dumbbell,
      name: "Exercise Equipment",
      description:
        "Different exercise equipment used for guided strengthening, mobility, and rehabilitation.",
    },
    {
      icon: CircleDot,
      name: "Needle Therapy",
      description:
        "Needle-based therapy offered where appropriate as part of the clinic's treatment approach.",
    },
  ]

  return (
    <section
      id="equipment"
      className="relative overflow-hidden bg-white py-14 sm:py-16 lg:py-20"
    >
      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-40 top-40 h-80 w-80 rounded-full bg-blue-100/50 blur-3xl" />
      <div className="pointer-events-none absolute -right-40 bottom-20 h-96 w-96 rounded-full bg-indigo-100/40 blur-3xl" />

      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <Sparkles className="h-7 w-7" />
          </div>

          <p className="mt-6 text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
            Our Equipment
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight text-blue-950 sm:text-4xl lg:text-5xl">
            Modern equipment for guided physiotherapy care
          </h2>

          <p className="mt-5 text-base leading-7 text-slate-600 sm:text-lg">
            Saadhana uses a range of physiotherapy, therapeutic, and exercise
            equipment as appropriate for individual treatment and
            rehabilitation requirements.
          </p>
        </motion.div>

        {/* Featured banner */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="mt-10 overflow-hidden rounded-[2rem] bg-blue-950 p-6 shadow-xl shadow-blue-950/10 sm:p-8 lg:p-10"
        >
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">

            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                  <HeartPulse className="h-5 w-5 text-blue-200" />
                </div>

                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">
                  Treatment Environment
                </p>
              </div>

              <h3 className="mt-5 max-w-3xl text-2xl font-bold text-white sm:text-3xl">
                A combination of therapeutic equipment and exercise-based
                rehabilitation.
              </h3>

              <p className="mt-4 max-w-3xl text-sm leading-7 text-blue-100 sm:text-base">
                Equipment selection can vary depending on the patient's
                condition and treatment requirements. Your physiotherapist
                determines the appropriate approach during care.
              </p>
            </div>

            <div className="hidden lg:flex">
              <div className="flex h-28 w-28 items-center justify-center rounded-full border border-white/10 bg-white/10">
                <Activity className="h-12 w-12 text-white" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Equipment grid */}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {equipment.map((item, index) => {
            const Icon = item.icon

            return (
              <motion.div
                key={item.name}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  duration: 0.45,
                  delay: index * 0.04,
                }}
                className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:bg-white hover:shadow-xl hover:shadow-blue-950/5"
              >
                {/* Number */}
                <div className="absolute right-5 top-5 text-xs font-bold text-slate-200 transition group-hover:text-blue-100">
                  {String(index + 1).padStart(2, "0")}
                </div>

                {/* Icon */}
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-blue-700 shadow-sm transition duration-300 group-hover:bg-blue-900 group-hover:text-white">
                  <Icon className="h-6 w-6" />
                </div>

                <h3 className="mt-6 text-xl font-bold text-blue-950">
                  {item.name}
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {item.description}
                </p>

                <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-blue-700 opacity-80 transition group-hover:opacity-100">
                  <span>Learn about treatment</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Exercise highlight */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="mt-10 rounded-[2rem] border border-blue-100 bg-blue-50 p-6 sm:p-8"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-900 text-white">
              <Dumbbell className="h-7 w-7" />
            </div>

            <div>
              <h3 className="text-xl font-bold text-blue-950">
                Exercise-based rehabilitation
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-600 sm:max-w-3xl">
                Guided exercises can form an important part of physiotherapy
                rehabilitation. Exercises and equipment can be selected
                according to the patient's individual requirements.
              </p>
            </div>
          </div>
        </motion.div>

      </div>
    </section>
  )
}

export default Equipment