import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { motion } from "framer-motion"
import { HeartPulse, LogIn, Menu, Moon, Sun, X } from "lucide-react"
import { useTheme } from "../hooks/ThemeContext"

const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Services", href: "#services" },
  { label: "Equipment", href: "#equipment" },
  { label: "Doctors", href: "#doctors" },
  { label: "Branches", href: "#branches" },
  { label: "Appointments", href: "#appointment" },
  { label: "Contact", href: "#contact" },
]

function Navbar() {
  const { theme, toggleTheme } = useTheme()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [themeToast, setThemeToast] = useState<"Light" | "Dark" | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  const isDark = theme === "dark"

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  const handleToggleTheme = () => {
    const nextLabel = isDark ? "Light" : "Dark"
    toggleTheme()
    setThemeToast(nextLabel)
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = window.setTimeout(() => {
      setThemeToast(null)
    }, 2000)
  }

  const handleNavClick = (href: string) => {
    setMobileMenuOpen(false)
    if (href.startsWith("#")) {
      const target = document.getElementById(href.slice(1))
      if (target) {
        target.scrollIntoView({ behavior: "smooth" })
      }
    }
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 lg:px-8">
        <div
          className={`mx-auto max-w-7xl rounded-2xl border transition-all duration-300 ${
            scrolled
              ? "border-slate-200/90 bg-white/95 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.14)] backdrop-blur-sm dark:border-sky-400/25 dark:bg-slate-900/92 dark:shadow-[0_14px_34px_-12px_rgba(2,132,199,0.28)]"
              : "border-slate-200/75 bg-white/88 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-sm dark:border-sky-400/20 dark:bg-slate-900/82"
          }`}
        >
          <div className="flex h-[68px] items-center justify-between px-4 sm:px-6">
            {/* Refined Clinical Brand Lockup */}
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault()
                handleNavClick("#home")
              }}
              className="group flex items-center gap-3 focus:outline-none"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#0284C7] text-white shadow-sm ring-1 ring-white/80 transition-transform duration-200 group-hover:scale-105 dark:from-sky-400 dark:to-blue-600 dark:ring-sky-300/30">
                <HeartPulse className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <span className="block text-lg font-bold tracking-tight text-[#0F172A] sm:text-xl dark:text-white">
                  Saadhana
                </span>
                <span className="block text-[11px] font-semibold tracking-wide text-[#1D4ED8] uppercase dark:text-sky-400">
                  Physiotherapy &amp; Laser Clinic
                </span>
              </div>
            </a>

            {/* Desktop Navigation */}
            <nav
              aria-label="Primary clinic navigation"
              className="hidden items-center gap-1 xl:flex"
            >
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault()
                    handleNavClick(item.href)
                  }}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[#334155] transition hover:bg-blue-50/90 hover:text-[#1D4ED8] dark:text-slate-200 dark:hover:bg-sky-500/15 dark:hover:text-white"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              <Link
                to="/login"
                className="hidden items-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50/90 px-3.5 py-2 text-sm font-semibold text-[#0F172A] transition hover:border-blue-300 hover:bg-blue-50 sm:inline-flex dark:border-sky-400/30 dark:bg-slate-800/85 dark:text-white dark:hover:bg-sky-500/20"
              >
                <LogIn className="h-4 w-4 text-[#1D4ED8] dark:text-sky-400" />
                <span>Staff Login</span>
              </Link>

              {/* Circular Light / Dark Theme Toggle */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={handleToggleTheme}
                aria-label={isDark ? "Switch to Light theme" : "Switch to Dark theme"}
                title={isDark ? "Switch to Light theme" : "Switch to Dark theme"}
                className="flex h-9.5 w-9.5 items-center justify-center rounded-full border border-slate-200/90 bg-white text-[#1D4ED8] shadow-sm transition hover:border-blue-300 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:border-sky-400/35 dark:bg-slate-800 dark:text-sky-400 dark:focus:ring-sky-400"
              >
                {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </motion.button>

              {/* Mobile Menu Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileMenuOpen}
                className="flex h-9.5 w-9.5 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-[#0F172A] transition hover:bg-slate-50 xl:hidden dark:border-sky-400/25 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen ? (
            <div className="border-t border-slate-200/80 px-4 py-3 xl:hidden dark:border-sky-400/20">
              <div className="grid grid-cols-1 gap-1">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault()
                      handleNavClick(item.href)
                    }}
                    className="rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#0F172A] transition hover:bg-blue-50 hover:text-[#1D4ED8] dark:text-slate-200 dark:hover:bg-sky-500/15 dark:hover:text-white"
                  >
                    {item.label}
                  </a>
                ))}
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] px-4 py-2.5 text-sm font-semibold text-white shadow-sm dark:from-sky-400 dark:to-blue-600"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Staff Login</span>
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </header>

      {/* Brief floating bottom-center toast pill */}
      {themeToast ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full border border-slate-200/90 bg-white/95 px-4 py-2 text-xs font-semibold text-[#0F172A] shadow-md backdrop-blur-sm dark:border-sky-400/35 dark:bg-slate-900/95 dark:text-[#DCEBFF]"
        >
          <span className="inline-flex items-center gap-2">
            {themeToast === "Dark" ? (
              <Moon className="h-3.5 w-3.5 text-sky-400" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-[#1D4ED8]" />
            )}
            <span>Theme: {themeToast}</span>
          </span>
        </div>
      ) : null}
    </>
  )
}

export default Navbar