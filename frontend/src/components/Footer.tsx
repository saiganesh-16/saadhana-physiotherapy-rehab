import { Link } from "react-router-dom"
import { HeartPulse, LogIn, Phone } from "lucide-react"
import type { Branch } from "../lib/api"
import { DEFAULT_WEBSITE_CMS, type CmsContactData } from "../lib/cmsDefaultData"

interface FooterProps {
  contact?: CmsContactData
  branches?: Branch[]
}

const FOOTER_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Services", href: "#services" },
  { label: "Equipment", href: "#equipment" },
  { label: "Doctors", href: "#doctors" },
  { label: "Branches", href: "#branches" },
  { label: "Appointments", href: "#appointment" },
  { label: "Contact", href: "#contact" },
]

function Footer({
  contact = DEFAULT_WEBSITE_CMS.contact,
  branches = [],
}: FooterProps) {
  const activeBranches = branches.filter((b) => b.isActive !== false)

  const handleScroll = (href: string) => {
    if (href.startsWith("#")) {
      document.getElementById(href.slice(1))?.scrollIntoView({ behavior: "smooth" })
    }
  }

  return (
    <footer className="relative px-4 pt-6 pb-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl rounded-3xl border border-slate-200/85 bg-white/90 p-6 shadow-sm sm:p-8 dark:border-sky-400/25 dark:bg-slate-900/85">
        <div className="grid gap-8 md:grid-cols-12">
          {/* Brand Summary */}
          <div className="space-y-3 md:col-span-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#0284C7] text-white shadow-sm dark:from-sky-400 dark:to-blue-600">
                <HeartPulse className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-bold text-[#0F172A] dark:text-white">
                  Saadhana Physiotherapy &amp; Laser Clinic
                </p>
                <p className="text-xs font-semibold text-[#1D4ED8] dark:text-sky-400">
                  Helping You Move Better. Live Better.
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[#475569] dark:text-[#DCEBFF]">
              Comprehensive orthopaedic, neurological, sports, cardiac, and spinal physiotherapy across Visakhapatnam.
            </p>
            <div className="inline-flex items-center gap-2 text-sm font-bold text-[#1D4ED8] dark:text-sky-400">
              <Phone className="h-4 w-4" />
              <span>{contact.primaryPhone}</span>
            </div>
          </div>

          {/* Quick Links matching Navbar strictly */}
          <div className="md:col-span-4">
            <h3 className="mb-3 text-xs font-semibold tracking-wider text-[#475569] uppercase dark:text-sky-200/80">
              Quick Navigation
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {FOOTER_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault()
                    handleScroll(link.href)
                  }}
                  className="text-sm font-medium text-[#0F172A] transition hover:text-[#1D4ED8] dark:text-[#DCEBFF] dark:hover:text-sky-400"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>

          {/* Branches & Portal */}
          <div className="space-y-3 md:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-[#475569] uppercase dark:text-sky-200/80">
              Clinic Branches
            </h3>
            <ul className="space-y-1 text-sm text-[#475569] dark:text-[#DCEBFF]">
              {(activeBranches.length > 0
                ? activeBranches.map((b) => `${b.name} (${b.branchCode})`)
                : ["Simhachalam", "Prahaladhapuram", "Kothapalem"]
              ).map((label) => (
                <li key={label}>{label}</li>
              ))}
            </ul>
            <Link
              to="/login"
              className="mt-2 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-[#1D4ED8] transition hover:border-blue-300 hover:bg-blue-50 dark:border-sky-400/30 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-sky-500/20 dark:hover:text-white"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Staff Login Portal</span>
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-200/80 pt-5 text-xs text-[#475569] sm:flex-row dark:border-sky-400/20 dark:text-sky-200/80">
          <p>
            © {new Date().getFullYear()} Saadhana Physiotherapy &amp; Laser Clinic. All rights reserved.
          </p>
          <p>Visakhapatnam, Andhra Pradesh</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer