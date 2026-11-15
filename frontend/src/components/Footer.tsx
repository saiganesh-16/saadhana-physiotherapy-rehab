import {
  ArrowUp,
  CalendarDays,
  MapPin,
  Phone,
  LockKeyhole,
} from "lucide-react"

function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-slate-950 text-white">

      {/* Main Footer */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">

          {/* Clinic */}
          <div className="lg:col-span-2">

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600">
                <span className="text-lg font-bold">
                  S
                </span>
              </div>

              <div>
                <h2 className="text-lg font-bold">
                  SAADHANA
                </h2>

                <p className="text-xs font-medium tracking-wider text-slate-400">
                  PHYSIOTHERAPY & LASER CLINIC
                </p>
              </div>
            </div>

            <p className="mt-5 max-w-md text-sm leading-6 text-slate-400">
              Helping patients move better and live better through
              personalized physiotherapy and rehabilitation care.
              Clinic and home-visit services are available based on
              availability.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">

              <a
                href="#appointment"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                <CalendarDays className="h-4 w-4" />
                Book Appointment
              </a>

              <a
                href="tel:+919908919220"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                <Phone className="h-4 w-4" />
                Call Clinic
              </a>

            </div>

          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Quick Links
            </h3>

            <ul className="mt-4 space-y-3 text-sm">

              <li>
                <a
                  href="#home"
                  className="text-slate-400 transition hover:text-white"
                >
                  Home
                </a>
              </li>

              <li>
                <a
                  href="#about"
                  className="text-slate-400 transition hover:text-white"
                >
                  About
                </a>
              </li>

              <li>
                <a
                  href="#services"
                  className="text-slate-400 transition hover:text-white"
                >
                  Services
                </a>
              </li>

              <li>
                <a
                  href="#doctors"
                  className="text-slate-400 transition hover:text-white"
                >
                  Doctors
                </a>
              </li>

              <li>
                <a
                  href="#branches"
                  className="text-slate-400 transition hover:text-white"
                >
                  Branches
                </a>
              </li>

              <li>
                <a
                  href="#contact"
                  className="text-slate-400 transition hover:text-white"
                >
                  Contact
                </a>
              </li>

            </ul>
          </div>

          {/* Locations */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Our Locations
            </h3>

            <div className="mt-4 space-y-4">

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />

                <div>
                  <p className="text-sm font-semibold text-white">
                    Simhachalam
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    Main Branch
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />

                <div>
                  <p className="text-sm font-semibold text-white">
                    Prahaladhapuram
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    Branch
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />

                <div>
                  <p className="text-sm font-semibold text-white">
                    Kothapalem
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    Branch
                  </p>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10">

        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">

          <div className="flex flex-col gap-3 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">

            <p className="text-xs text-slate-500">
              © {currentYear} Saadhana Physiotherapy & Laser Clinic.
              All rights reserved.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-5">

              <a
                href="#appointment"
                className="text-xs text-slate-500 transition hover:text-white"
              >
                Book Appointment
              </a>

              <a
                href="#contact"
                className="text-xs text-slate-500 transition hover:text-white"
              >
                Contact
              </a>

              {/* Internal Clinic Login */}
              <a
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 transition hover:text-blue-400"
              >
              <LockKeyhole className="h-3.5 w-3.5" />
                Clinic Login
              </a>

              <a
                href="#home"
                aria-label="Back to top"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                <ArrowUp className="h-4 w-4" />
              </a>

            </div>

          </div>

        </div>
      </div>

    </footer>
  )
}

export default Footer