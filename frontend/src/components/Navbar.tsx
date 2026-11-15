import { Menu, Moon, Sun, X } from "lucide-react"
import { useState } from "react"
import { useTheme } from "../hooks/ThemeContext"

function Navbar() {
  const [isOpen, setIsOpen] = useState(false)

  const { theme, toggleTheme } = useTheme()

  const navItems = [
    { name: "Home", href: "#home" },
    { name: "About", href: "#about" },
    { name: "Services", href: "#services" },
    { name: "Equipment", href: "#equipment" },
    { name: "Home Visits", href: "#home-visits" },
    { name: "Doctors", href: "#doctors" },
    { name: "Branches", href: "#branches" },
    { name: "Contact", href: "#contact" },
  ]

  return (
    <nav
      className="
        fixed top-0 left-0 right-0 z-50
        border-b
        border-slate-200 dark:border-slate-800
        bg-white/90 dark:bg-slate-950/90
        backdrop-blur-md
        transition-colors
      "
    >
      <div className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">

        {/* Logo */}
        <a
          href="#home"
          className="text-lg font-bold text-blue-950 dark:text-white sm:text-xl"
        >
          Saadhana
          <span className="ml-1 font-medium text-blue-600 dark:text-blue-400">
            Physiotherapy
          </span>
        </a>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-6 lg:flex">
          {navItems.map((item) => (
            <a
              key={item.name}
              href={item.href}
              className="
                text-sm font-medium
                text-slate-700 dark:text-slate-300
                transition-colors
                hover:text-blue-700 dark:hover:text-blue-400
              "
            >
              {item.name}
            </a>
          ))}
        </div>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 lg:flex">

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="
              rounded-full p-2
              text-slate-700 dark:text-slate-300
              transition
              hover:bg-slate-100 dark:hover:bg-slate-800
            "
            aria-label="Toggle theme"
            title={
              theme === "light"
                ? "Switch to dark mode"
                : "Switch to light mode"
            }
          >
            {theme === "dark" ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </button>

          {/* Appointment */}
          <a
            href="#appointment"
            className="
              rounded-full
              bg-blue-900 dark:bg-blue-600
              px-5 py-2.5
              text-sm font-semibold text-white
              transition
              hover:bg-blue-800 dark:hover:bg-blue-700
            "
          >
            Book Appointment
          </a>
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 lg:hidden">

          {/* Mobile Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="
              rounded-full p-2
              text-slate-700 dark:text-slate-300
              transition
              hover:bg-slate-100 dark:hover:bg-slate-800
            "
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </button>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="
              rounded-lg p-2
              text-slate-700 dark:text-slate-300
              transition
              hover:bg-slate-100 dark:hover:bg-slate-800
            "
            aria-label="Toggle menu"
          >
            {isOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </button>

        </div>

      </div>

      {/* Mobile Navigation */}
      {isOpen && (
        <div
          className="
            border-t
            border-slate-200 dark:border-slate-800
            bg-white dark:bg-slate-950
            px-4 py-4
            lg:hidden
          "
        >
          <div className="flex flex-col gap-2">

            {navItems.map((item) => (
              <a
                key={item.name}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className="
                  rounded-lg px-4 py-3
                  text-sm font-medium
                  text-slate-700 dark:text-slate-300
                  transition
                  hover:bg-blue-50 dark:hover:bg-slate-900
                  hover:text-blue-700 dark:hover:text-blue-400
                "
              >
                {item.name}
              </a>
            ))}

            <a
              href="#appointment"
              onClick={() => setIsOpen(false)}
              className="
                mt-2 rounded-lg
                bg-blue-900 dark:bg-blue-600
                px-4 py-3
                text-center
                text-sm font-semibold text-white
                transition
                hover:bg-blue-800 dark:hover:bg-blue-700
              "
            >
              Book Appointment
            </a>

          </div>
        </div>
      )}

    </nav>
  )
}

export default Navbar