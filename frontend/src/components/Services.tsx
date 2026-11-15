import { motion } from "framer-motion"
import {
  Activity,
  Bone,
  Dumbbell,
  HeartPulse,
  Brain,
  Accessibility,
  ArrowUpRight,
  Stethoscope,
} from "lucide-react"

function Services() {
  const services = [
    {
      icon: Bone,
      title: "Orthopaedic Care",
      description:
        "Physiotherapy support for musculoskeletal conditions, mobility concerns, pain management, and rehabilitation.",
    },
    {
      icon: Brain,
      title: "Neurological Care",
      description:
        "Physiotherapy-based rehabilitation and movement support for patients with neurological conditions.",
    },
    {
      icon: HeartPulse,
      title: "Cardiac Rehabilitation",
      description:
        "Guided physiotherapy and rehabilitation support for appropriate cardiac recovery programs.",
    },
    {
      icon: Dumbbell,
      title: "Sports Physiotherapy",
      description:
        "Rehabilitation and movement support for sports injuries and return-to-activity goals.",
    },
    {
      icon: Accessibility,
      title: "Spinal Rehabilitation",
      description:
        "Support focused on mobility, strengthening, exercise, and rehabilitation for spinal conditions.",
    },
    {
      icon: Activity,
      title: "Exercise & Rehabilitation",
      description:
        "Exercise-based physiotherapy using appropriate equipment and guided rehabilitation techniques.",
    },
  ]

  const conditions = [
    "Orthopaedic Conditions",
    "Neurological Conditions",
    "Cardio-related Rehabilitation",
    "Sports Injuries",
    "Spinal Conditions",
    "Mobility & Movement Problems",
    "Post-injury Rehabilitation",
    "Other Physiotherapy Needs",
  ]

  return (
    <section
      id="services"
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
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
            Our Services
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight text-blue-950 sm:text-4xl lg:text-5xl">
            Physiotherapy care for different needs
          </h2>

          <p className="mt-5 text-base leading-7 text-slate-600 sm:text-lg">
            Our services cover different areas of physiotherapy and
            rehabilitation, with treatment and exercise guidance tailored to
            the patient's requirements.
          </p>
        </motion.div>

        {/* Service cards */}
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service, index) => {
            const Icon = service.icon

            return (
              <motion.div
                key={service.title}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.06,
                }}
                className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/5 sm:p-7"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 transition duration-300 group-hover:bg-blue-900 group-hover:text-white">
                    <Icon className="h-6 w-6" />
                  </div>

                  <ArrowUpRight className="h-5 w-5 text-slate-300 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-600" />
                </div>

                <h3 className="mt-6 text-xl font-bold text-blue-950">
                  {service.title}
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {service.description}
                </p>
              </motion.div>
            )
          })}
        </div>

        {/* Conditions area */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="mt-12 overflow-hidden rounded-[2rem] bg-blue-950 p-6 sm:p-8 lg:p-10"
        >
          <div className="grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr]">

            {/* Left */}
            <div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
                <Stethoscope className="h-7 w-7 text-white" />
              </div>

              <p className="mt-7 text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">
                Areas of Care
              </p>

              <h3 className="mt-3 text-3xl font-bold text-white sm:text-4xl">
                Support across different rehabilitation needs
              </h3>

              <p className="mt-5 text-sm leading-7 text-blue-100 sm:text-base">
                Physiotherapy needs can vary from person to person. Our team
                can assess the patient's requirements and provide appropriate
                physiotherapy and rehabilitation guidance.
              </p>
            </div>

            {/* Right */}
            <div className="grid gap-3 sm:grid-cols-2">
              {conditions.map((condition) => (
                <div
                  key={condition}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 px-4 py-4 text-sm font-medium text-white backdrop-blur-sm transition duration-300 hover:bg-white/15"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-500/30">
                    <Activity className="h-4 w-4 text-blue-100" />
                  </div>

                  <span>{condition}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

      </div>
    </section>
  )
}

export default Services