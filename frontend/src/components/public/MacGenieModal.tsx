import { useEffect, type ReactNode } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { X } from "lucide-react"

interface MacGenieModalProps {
  isOpen: boolean
  originRect?: DOMRect | null
  onClose: () => void
  ariaLabelledBy?: string
  maxWidthClass?: string
  headerBadge?: ReactNode
  closeAriaLabel?: string
  children: ReactNode
}

export function MacGenieModal({
  isOpen,
  onClose,
  ariaLabelledBy,
  maxWidthClass = "max-w-xl",
  headerBadge,
  closeAriaLabel = "Close dialog",
  children,
}: MacGenieModalProps) {
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby={ariaLabelledBy}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          style={{ perspective: 1200 }}
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/50 p-4"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={
              prefersReducedMotion
                ? { opacity: 0, scale: 0.96 }
                : { opacity: 0, scale: 0.88, y: 28, rotateX: 12 }
            }
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              rotateX: 0,
              transition: prefersReducedMotion
                ? { duration: 0.16 }
                : {
                    type: "spring",
                    stiffness: 340,
                    damping: 26,
                    mass: 0.8,
                  },
            }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, scale: 0.96, transition: { duration: 0.14 } }
                : {
                    opacity: 0,
                    scale: 0.92,
                    y: 18,
                    rotateX: -8,
                    transition: { duration: 0.2, ease: [0.4, 0, 0.2, 1] as const },
                  }
            }
            style={{
              willChange: "transform, opacity",
              contain: "layout paint",
            }}
            className={`relative max-h-[90vh] w-full ${maxWidthClass} overflow-y-auto rounded-3xl border border-slate-200/95 bg-white/95 shadow-[0_24px_70px_-18px_rgba(15,23,42,0.34)] dark:border-sky-400/30 dark:bg-slate-900/95 dark:shadow-[0_24px_70px_-18px_rgba(2,132,199,0.34)]`}
          >
            {/* Clean Clinical Modal Header Bar */}
            <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50 px-6 py-3.5 dark:border-sky-400/20 dark:bg-slate-950/90">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#1D4ED8] uppercase dark:text-sky-400">
                {headerBadge}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={closeAriaLabel}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#475569] transition hover:bg-slate-100 hover:text-[#0F172A] dark:border-sky-400/30 dark:bg-slate-800 dark:text-[#DCEBFF] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

export default MacGenieModal
