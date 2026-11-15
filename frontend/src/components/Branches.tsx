import { motion } from "framer-motion"
import {
  ArrowUpRight,
  Building2,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  Star,
} from "lucide-react"

function Branches() {
  const branches = [
    {
      name: "Simhachalam",
      label: "Main Branch",
      address:
        "Simhachalam main road, Beside Government hospital, opp. Simha grand, Old Adavivaram, Sri Sai Nagar, Simhachalam, Adavivaram, Andhra Pradesh 530028",
      phone: "9908919220",
      mapUrl:
        "https://maps.app.goo.gl/dksFfHWRPR3wShWR9",
      featured: true,
    },
    {
      name: "Prahaladhapuram",
      label: "Branch",
      address:
        "Opposite Simhadri Women & Child Hospital, Simhachalam Road, Prahaladhapuram, Visakhapatnam",
      phone: "",
      mapUrl:
        "https://maps.app.goo.gl/DDVdUNPt6NaHK9hv9",
      featured: false,
    },
    {
      name: "Kothapalem",
      label: "Branch",
      address:
        "Sadhana physiotherapy clinic, near Apollo pharmacy, beside rehman biryani, Appala Narasimha Colony, Chandra Nagar, Kothapalem, Visakhapatnam, Pullambotlapalem, Andhra Pradesh 530027",
      phone: "",
      mapUrl:
        "https://maps.app.goo.gl/6aYn8L4dA6trrmGS6",
      featured: false,
    },
  ]

  return (
    <section
      id="branches"
      className="relative overflow-hidden bg-slate-50 py-14 sm:py-16 lg:py-20"
    >
      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-40 top-20 h-80 w-80 rounded-full bg-blue-100/50 blur-3xl" />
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
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
            <MapPin className="h-7 w-7" />
          </div>

          <p className="mt-5 text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
            Our Locations
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight text-blue-950 sm:text-4xl lg:text-5xl">
            Find a Saadhana clinic near you
          </h2>

          <p className="mt-5 text-base leading-7 text-slate-600 sm:text-lg">
            Visit one of our three clinic locations for physiotherapy care and
            rehabilitation support.
          </p>
        </motion.div>

        {/* Branch cards */}
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {branches.map((branch, index) => (
            <motion.article
              key={branch.name}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.5,
                delay: index * 0.08,
              }}
              className={`group relative overflow-hidden rounded-[2rem] border bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/5 sm:p-7 ${
                branch.featured
                  ? "border-blue-200 ring-1 ring-blue-100"
                  : "border-slate-200"
              }`}
            >
              {/* Main branch badge */}
              {branch.featured && (
                <div className="absolute right-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  Main Branch
                </div>
              )}

              {/* Icon */}
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 transition duration-300 group-hover:bg-blue-900 group-hover:text-white">
                <Building2 className="h-7 w-7" />
              </div>

              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
                {branch.label}
              </p>

              <h3 className="mt-2 text-2xl font-bold text-blue-950">
                {branch.name}
              </h3>

              {/* Address */}
              <div className="mt-5 flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />

                <p className="text-sm leading-6 text-slate-600">
                  {branch.address}
                </p>
              </div>

              {/* Phone */}
              {branch.phone ? (
                <a
                  href={`tel:+91${branch.phone}`}
                  className="mt-4 flex items-center gap-3 text-sm font-medium text-slate-700 transition hover:text-blue-700"
                >
                  <Phone className="h-5 w-5 text-blue-600" />
                  +91 {branch.phone}
                </a>
              ) : (
                <div className="mt-4 flex items-center gap-3 text-sm text-slate-500">
                  <Phone className="h-5 w-5 text-slate-400" />
                  Contact clinic for branch details
                </div>
              )}

              {/* Map button */}
              <a
                href={branch.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-3 text-sm font-semibold text-white transition duration-300 hover:bg-blue-800"
              >
                <Navigation className="h-4 w-4" />
                Open in Google Maps
                <ExternalLink className="h-4 w-4" />
              </a>

              {/* Bottom accent */}
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-xs text-slate-500">
                  Saadhana Physiotherapy & Laser Clinic
                </span>

                <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-blue-600" />
              </div>
            </motion.article>
          ))}
        </div>

        {/* Location CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mt-10 rounded-2xl border border-blue-100 bg-blue-50 p-5 text-center sm:p-6"
        >
          <p className="text-sm font-semibold text-blue-950">
            Need help finding the right branch?
          </p>

          <p className="mt-2 text-sm text-slate-600">
            Contact the clinic team and we can help you with the appropriate
            location and appointment information.
          </p>

          <a
            href="tel:+919908919220"
            className="mt-4 inline-flex items-center gap-2 font-semibold text-blue-700 hover:text-blue-900"
          >
            <Phone className="h-4 w-4" />
            Call the clinic
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </motion.div>
      </div>
    </section>
  )
}

export default Branches