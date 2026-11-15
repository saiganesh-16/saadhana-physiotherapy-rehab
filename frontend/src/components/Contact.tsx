import { motion } from "framer-motion"
import {
  Clock3,
  MapPin,
  MessageCircle,
  Phone,
  Stethoscope,
} from "lucide-react"

function Contact() {
  return (
    <section
      id="contact"
      className="bg-white py-10 sm:py-12 lg:py-14"
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-2xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
            <Stethoscope className="h-4 w-4" />
            CONTACT US
          </div>

          <h2 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            We're Here to Help
          </h2>

          <p className="mt-3 text-base sm:text-lg leading-7 text-slate-600">
            Contact Saadhana Physiotherapy & Laser Clinic for appointments,
            physiotherapy care, and home visit enquiries.
          </p>
        </motion.div>

        {/* Contact Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-8 overflow-hidden rounded-3xl bg-slate-900"
        >
          <div className="grid lg:grid-cols-2">

            {/* Left */}
            <div className="p-6 sm:p-8 lg:p-9">

              <h3 className="text-2xl font-bold text-white">
                Saadhana Physiotherapy & Laser Clinic
              </h3>

              <p className="mt-3 text-sm sm:text-base leading-7 text-slate-300">
                Physiotherapy and rehabilitation care with clinic and
                home-visit options based on availability.
              </p>

              {/* Contact Details */}
              <div className="mt-7 space-y-5">

                {/* Phone */}
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-blue-300">
                    <Phone className="h-5 w-5" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-white">
                      Call Us
                    </p>

                    <a
                      href="tel:+919908919220"
                      className="mt-1 block text-sm text-slate-300 transition hover:text-white"
                    >
                      99089 19220
                    </a>
                  </div>
                </div>

                {/* Main Address */}
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-blue-300">
                    <MapPin className="h-5 w-5" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-white">
                      Main Clinic
                    </p>

                    <p className="mt-1 text-sm leading-6 text-slate-300">
                      Simhachalam Main Road, Beside Government Hospital,
                      Simhachalam, Visakhapatnam - 530028
                    </p>
                  </div>
                </div>

                {/* Home Visits */}
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-blue-300">
                    <Stethoscope className="h-5 w-5" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-white">
                      Home Visits
                    </p>

                    <p className="mt-1 text-sm leading-6 text-slate-300">
                      Home inspection and physiotherapy treatment are
                      available based on doctor and visit availability.
                    </p>
                  </div>
                </div>

                {/* Timing */}
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-blue-300">
                    <Clock3 className="h-5 w-5" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-white">
                      Clinic Hours
                    </p>

                    <p className="mt-1 text-sm text-slate-300">
                      Please contact the clinic for current timings.
                    </p>
                  </div>
                </div>

              </div>

              {/* Buttons */}
              <div className="mt-7 flex flex-col sm:flex-row gap-3">

                <a
                  href="tel:+919908919220"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  <Phone className="h-4 w-4" />
                  Call Clinic
                </a>

                <a
                  href="https://wa.me/919908919220"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>

              </div>
            </div>

            {/* Right */}
            <div className="border-t border-white/10 bg-white/5 p-6 sm:p-8 lg:border-l lg:border-t-0 lg:p-9">

              <p className="text-sm font-semibold uppercase tracking-wider text-blue-300">
                Our Locations
              </p>

              <h3 className="mt-3 text-2xl font-bold text-white">
                Three branches
              </h3>

              <div className="mt-6 space-y-3">

                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="font-semibold text-white">
                    Simhachalam
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Main Branch
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="font-semibold text-white">
                    Prahaladhapuram
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Branch
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="font-semibold text-white">
                    Kothapalem
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Branch
                  </p>
                </div>

              </div>

              <p className="mt-6 text-sm leading-6 text-slate-400">
                Visit the Branches section above to view individual
                locations and open their Google Maps directions.
              </p>

            </div>

          </div>
        </motion.div>

      </div>
    </section>
  )
}

export default Contact