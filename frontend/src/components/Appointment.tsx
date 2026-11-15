import { motion } from "framer-motion"
import {
  CalendarDays,
  Clock3,
  MapPin,
  Phone,
  UserRound,
} from "lucide-react"

function Appointment() {
  return (
    <section
      id="appointment"
      className="bg-slate-50 py-10 sm:py-12 lg:py-14"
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
            <CalendarDays className="h-4 w-4" />
            APPOINTMENTS
          </div>

          <h2 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Book Your Appointment
          </h2>

          <p className="mt-3 text-base sm:text-lg leading-7 text-slate-600">
            Choose your preferred branch, date, and time. Our clinic team
            will contact you to confirm your appointment.
          </p>
        </motion.div>

        {/* Appointment Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-8 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200"
        >
          <div className="grid lg:grid-cols-[1fr_300px]">

            {/* Form */}
            <form className="p-6 sm:p-8 lg:p-9">

              <div className="grid gap-5 sm:grid-cols-2">

                {/* Name */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="patientName"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Patient Name
                  </label>

                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

                    <input
                      id="patientName"
                      name="patientName"
                      type="text"
                      placeholder="Enter patient name"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                {/* Age */}
                <div>
                  <label
                    htmlFor="age"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Age
                  </label>

                  <input
                    id="age"
                    name="age"
                    type="number"
                    min="1"
                    max="120"
                    placeholder="Enter age"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Gender */}
                <div>
                  <label
                    htmlFor="gender"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Gender
                  </label>

                  <select
                    id="gender"
                    name="gender"
                    required
                    defaultValue=""
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="" disabled>
                      Select gender
                    </option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                    <option value="prefer-not-to-say">
                      Prefer not to say
                    </option>
                  </select>
                </div>

                {/* Phone */}
                <div>
                  <label
                    htmlFor="phone"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Phone Number
                  </label>

                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    placeholder="Enter phone number"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Branch */}
                <div>
                  <label
                    htmlFor="branch"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Preferred Branch
                  </label>

                  <select
                    id="branch"
                    name="branch"
                    required
                    defaultValue=""
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="" disabled>
                      Select branch
                    </option>
                    <option value="simhachalam">
                      Simhachalam — Main Branch
                    </option>
                    <option value="prahaladhapuram">
                      Prahaladhapuram
                    </option>
                    <option value="kothapalem">
                      Kothapalem
                    </option>
                  </select>
                </div>

                {/* Date */}
                <div>
                  <label
                    htmlFor="appointmentDate"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Preferred Date
                  </label>

                  <div className="relative">
                    <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

                    <input
                      id="appointmentDate"
                      name="appointmentDate"
                      type="date"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                {/* Time */}
                <div>
                  <label
                    htmlFor="appointmentTime"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Preferred Time
                  </label>

                  <div className="relative">
                    <Clock3 className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

                    <select
                      id="appointmentTime"
                      name="appointmentTime"
                      required
                      defaultValue=""
                      className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="" disabled>
                        Select time
                      </option>
                      <option value="morning">
                        Morning
                      </option>
                      <option value="afternoon">
                        Afternoon
                      </option>
                      <option value="evening">
                        Evening
                      </option>
                    </select>
                  </div>
                </div>

                {/* Doctor Referral */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="doctorReferral"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Doctor Referral
                  </label>

                  <input
                    id="doctorReferral"
                    name="doctorReferral"
                    type="text"
                    placeholder="Enter referring doctor name, if applicable"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Problem */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="problem"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Reason for Appointment
                  </label>

                  <textarea
                    id="problem"
                    name="problem"
                    rows={3}
                    placeholder="Briefly describe the problem or reason for your visit"
                    className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

              </div>

              {/* Submit */}
              <div className="mt-6">
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 hover:shadow-md sm:w-auto"
                >
                  <CalendarDays className="h-4 w-4" />
                  Request Appointment
                </button>
              </div>

              <p className="mt-3 text-xs leading-5 text-slate-500">
                Your appointment request will be checked by the clinic
                team before confirmation.
              </p>

            </form>

            {/* Right Information Panel */}
            <div className="bg-slate-900 p-6 sm:p-8 lg:p-7">

              <p className="text-sm font-semibold uppercase tracking-wider text-blue-300">
                Appointment Process
              </p>

              <h3 className="mt-3 text-2xl font-bold text-white">
                Simple & Easy
              </h3>

              <div className="mt-6 space-y-5">

                {/* Step 1 */}
                <div className="flex gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                    1
                  </div>

                  <div>
                    <p className="font-semibold text-white">
                      Send your request
                    </p>

                    <p className="mt-1 text-sm leading-6 text-slate-400">
                      Fill in your details and preferred appointment time.
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                    2
                  </div>

                  <div>
                    <p className="font-semibold text-white">
                      Clinic contacts you
                    </p>

                    <p className="mt-1 text-sm leading-6 text-slate-400">
                      Our team will contact you and check availability.
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                    3
                  </div>

                  <div>
                    <p className="font-semibold text-white">
                      Appointment confirmed
                    </p>

                    <p className="mt-1 text-sm leading-6 text-slate-400">
                      Your appointment will be confirmed after availability
                      is checked.
                    </p>
                  </div>
                </div>

              </div>

              {/* Quick Contact */}
              <div className="mt-7 rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-5 w-5 text-blue-300" />

                  <div>
                    <p className="text-sm font-semibold text-white">
                      Need help?
                    </p>

                    <a
                      href="tel:+919908919220"
                      className="mt-1 block text-sm text-slate-400 transition hover:text-white"
                    >
                      Call 99089 19220
                    </a>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-3 text-sm text-slate-400">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" />

                <span>
                  Simhachalam • Prahaladhapuram • Kothapalem
                </span>
              </div>

            </div>

          </div>
        </motion.div>

      </div>
    </section>
  )
}

export default Appointment