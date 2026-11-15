import { motion } from "framer-motion"
import { MessageSquareQuote, Star } from "lucide-react"

function Testimonials() {
  return (
    <section
      id="feedback"
      className="bg-slate-50 py-10 sm:py-12 lg:py-14"
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-2xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
            <Star className="h-4 w-4 fill-current" />
            PATIENT FEEDBACK
          </div>

          <h2 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Your Experience Matters
          </h2>

          <p className="mt-3 text-base sm:text-lg leading-7 text-slate-600">
            We value the experiences of our patients and their feedback
            helps us continue providing caring and personalized
            physiotherapy services.
          </p>
        </motion.div>

        {/* Patient Voices */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-7 overflow-hidden rounded-3xl bg-slate-900 p-6 sm:p-8 lg:p-9"
        >
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">

            {/* Text */}
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-blue-300">
                <MessageSquareQuote className="h-5 w-5" />

                <span className="text-sm font-semibold uppercase tracking-wider">
                  Patient Voices
                </span>
              </div>

              <h3 className="mt-3 text-2xl sm:text-3xl font-bold text-white">
                Patient Experiences
              </h3>

              <p className="mt-3 text-sm sm:text-base leading-7 text-slate-300">
                We are happy to hear from our patients. Share your
                experience with Saadhana Physiotherapy Clinic.
              </p>
            </div>

            {/* Feedback Button */}
            <div className="shrink-0">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition duration-200 hover:bg-blue-700 hover:shadow-md"
              >
                Share Your Feedback
              </button>
            </div>

          </div>
        </motion.div>

      </div>
    </section>
  )
}

export default Testimonials