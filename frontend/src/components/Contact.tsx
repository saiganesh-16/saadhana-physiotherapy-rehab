import { motion } from "framer-motion"
import {
  Clock,
  Info,
  Mail,
  MessageCircle,
  Phone,
  Sparkles,
} from "lucide-react"
import type { Branch } from "../lib/api"
import { DEFAULT_WEBSITE_CMS, type CmsContactData } from "../lib/cmsDefaultData"
import Tilt3DCard from "./public/Tilt3DCard"

interface ContactProps {
  contact?: CmsContactData
  branches?: Branch[]
}

function sanitizePhoneHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "")
  return digits ? `tel:${digits}` : "tel:9908919220"
}

function sanitizeWhatsAppHref(number: string): string {
  const digits = number.replace(/\D/g, "")
  return digits ? `https://wa.me/${digits}` : "https://wa.me/919908919220"
}

function Contact({
  contact = DEFAULT_WEBSITE_CMS.contact,
  branches = [],
}: ContactProps) {
  const activeBranches = branches.filter((b) => b.isActive !== false)

  return (
    <section id="contact" className="relative px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.4 }}
          className="space-y-8"
        >
          <div className="max-w-3xl space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/90 px-3.5 py-1 text-xs font-semibold text-[#1D4ED8] shadow-sm dark:border-sky-400/30 dark:bg-slate-900/85 dark:text-sky-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Contact Saadhana Clinic</span>
            </div>
            <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl dark:text-white">
              Reach our clinic team directly
            </h2>
            <p className="text-base text-[#475569] dark:text-[#DCEBFF]">
              Questions regarding therapy sessions, branch directions, or doctor schedules? Call or message us directly.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            <Tilt3DCard
              maxTilt={6}
              liftY={-5}
              className="rounded-3xl border border-slate-200/85 bg-white/90 p-6 shadow-sm hover:border-blue-300 dark:border-sky-400/25 dark:bg-slate-900/85"
            >
              <a href={sanitizePhoneHref(contact.primaryPhone)} className="group block h-full">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#0284C7] text-white shadow-sm dark:from-sky-400 dark:to-blue-600">
                  <Phone className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold tracking-wider text-[#475569] uppercase dark:text-sky-200/80">
                  Primary Phone
                </p>
                <p className="mt-1 text-lg font-bold text-[#0F172A] group-hover:text-[#1D4ED8] dark:text-white dark:group-hover:text-sky-400">
                  {contact.primaryPhone}
                </p>
              </a>
            </Tilt3DCard>

            <Tilt3DCard
              maxTilt={6}
              liftY={-5}
              className="rounded-3xl border border-slate-200/85 bg-white/90 p-6 shadow-sm hover:border-blue-300 dark:border-sky-400/25 dark:bg-slate-900/85"
            >
              <a
                href={sanitizeWhatsAppHref(contact.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="group block h-full"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#0284C7] to-[#1D4ED8] text-white shadow-sm dark:from-sky-400 dark:to-blue-600">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold tracking-wider text-[#475569] uppercase dark:text-sky-200/80">
                  WhatsApp Support
                </p>
                <p className="mt-1 text-lg font-bold text-[#0F172A] group-hover:text-[#0284C7] dark:text-white dark:group-hover:text-sky-400">
                  Chat on WhatsApp
                </p>
              </a>
            </Tilt3DCard>

            <Tilt3DCard
              maxTilt={6}
              liftY={-5}
              className="rounded-3xl border border-slate-200/85 bg-white/90 p-6 shadow-sm hover:border-blue-300 dark:border-sky-400/25 dark:bg-slate-900/85"
            >
              <a href={`mailto:${contact.email}`} className="group block h-full">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#0284C7] text-white shadow-sm dark:from-sky-400 dark:to-blue-600">
                  <Mail className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold tracking-wider text-[#475569] uppercase dark:text-sky-200/80">
                  Email Address
                </p>
                <p className="mt-1 break-all text-base font-bold text-[#0F172A] group-hover:text-[#1D4ED8] dark:text-white dark:group-hover:text-sky-400">
                  {contact.email}
                </p>
              </a>
            </Tilt3DCard>

            <Tilt3DCard
              maxTilt={6}
              liftY={-5}
              className="rounded-3xl border border-slate-200/85 bg-white/90 p-6 shadow-sm dark:border-sky-400/25 dark:bg-slate-900/85"
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#0284C7] to-[#1D4ED8] text-white shadow-sm dark:from-sky-400 dark:to-blue-600">
                <Clock className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold tracking-wider text-[#475569] uppercase dark:text-sky-200/80">
                Working Hours
              </p>
              <p className="mt-1 text-sm font-semibold leading-relaxed text-[#0F172A] dark:text-[#DCEBFF]">
                {contact.workingHours}
              </p>
            </Tilt3DCard>
          </div>

          {contact.emergencyNote || activeBranches.length > 0 ? (
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/85 bg-white/90 p-5 shadow-sm sm:flex-row sm:items-center dark:border-sky-400/25 dark:bg-slate-900/85">
              <div className="flex items-start gap-3">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#1D4ED8] dark:text-sky-400" />
                <p className="text-sm text-[#475569] dark:text-[#DCEBFF]">
                  {contact.emergencyNote}
                </p>
              </div>
              {activeBranches.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {activeBranches.map((b) => (
                    <span
                      key={b.id}
                      className="rounded-lg border border-blue-200/80 bg-blue-50/90 px-3 py-1 text-xs font-semibold text-[#1D4ED8] dark:border-sky-400/30 dark:bg-slate-800 dark:text-sky-300"
                    >
                      {b.name}: {b.phone || contact.primaryPhone}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </motion.div>
      </div>
    </section>
  )
}

export default Contact