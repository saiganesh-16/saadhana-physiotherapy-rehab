import { useEffect, useRef, type ReactNode } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { useTheme } from "../../hooks/ThemeContext"

interface ClinicDayNightBackdropProps {
  children: ReactNode
}

const STAR_GROUP_A = [
  { cx: 130, cy: 52, r: 1.4 },
  { cx: 300, cy: 84, r: 1.7 },
  { cx: 490, cy: 44, r: 1.3 },
  { cx: 660, cy: 108, r: 1.6 },
  { cx: 850, cy: 64, r: 1.5 },
  { cx: 1040, cy: 120, r: 1.8 },
  { cx: 1240, cy: 72, r: 1.5 },
  { cx: 210, cy: 175, r: 1.4 },
]

const STAR_GROUP_B = [
  { cx: 440, cy: 190, r: 1.5 },
  { cx: 790, cy: 150, r: 1.4 },
  { cx: 960, cy: 210, r: 1.6 },
  { cx: 1180, cy: 185, r: 1.5 },
  { cx: 1340, cy: 235, r: 1.7 },
  { cx: 115, cy: 245, r: 1.3 },
  { cx: 590, cy: 268, r: 1.6 },
]

export function ClinicDayNightBackdrop({ children }: ClinicDayNightBackdropProps) {
  const { theme } = useTheme()
  const isDark = theme === "dark"
  const prefersReducedMotion = useReducedMotion()
  const glowRef = useRef<HTMLDivElement | null>(null)
  const glowRafRef = useRef<number | null>(null)

  useEffect(() => {
    if (typeof window === "undefined") return
    const pointerQuery = window.matchMedia("(pointer: fine)")
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    if (!pointerQuery.matches || motionQuery.matches) return

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      const x = e.clientX
      const y = e.clientY

      if (glowRafRef.current !== null) {
        window.cancelAnimationFrame(glowRafRef.current)
      }

      glowRafRef.current = window.requestAnimationFrame(() => {
        const el = glowRef.current
        if (!el) return
        el.style.setProperty("--mx", `${x}px`)
        el.style.setProperty("--my", `${y}px`)
        if (el.style.opacity !== "1") {
          el.style.opacity = "1"
        }
      })
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true })
    return () => {
      window.removeEventListener("pointermove", handlePointerMove)
      if (glowRafRef.current !== null) {
        window.cancelAnimationFrame(glowRafRef.current)
      }
    }
  }, [])

  const orbitalTransition = prefersReducedMotion
    ? { duration: 0.15 }
    : { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const }

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-[#F1F7FF] text-[#0F172A] transition-colors duration-200 dark:bg-[#040B1A] dark:text-slate-100">
      <style>{`
        @keyframes starTwinkleA {
          0%, 100% { opacity: 0.32; }
          50% { opacity: 0.92; }
        }
        @keyframes starTwinkleB {
          0%, 100% { opacity: 0.85; }
          50% { opacity: 0.28; }
        }
        .clinic-stars-a {
          animation: starTwinkleA 4.2s ease-in-out infinite;
          will-change: opacity;
        }
        .clinic-stars-b {
          animation: starTwinkleB 5.1s ease-in-out infinite;
          will-change: opacity;
        }
        @media (prefers-reduced-motion: reduce) {
          .clinic-stars-a,
          .clinic-stars-b {
            animation: none;
          }
        }
      `}</style>

      {/* Fixed Lightweight CSS Sky Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-gradient-to-b from-[#E0EEFF] via-[#F1F7FF] to-[#F8FAFC]"
      >
        {/* Dark Mode Night Sky Overlay (GPU opacity only) */}
        <div
          style={{ willChange: "opacity" }}
          className={`absolute inset-0 bg-gradient-to-b from-[#040B1A] via-[#091836] to-[#0E244D] transition-opacity duration-200 ${
            isDark ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Desktop Subtle RAF CSS-Var Ambient Cursor Radial Glow (Zero React Re-renders) */}
        <div
          ref={glowRef}
          style={{
            opacity: 0,
            background: isDark
              ? "radial-gradient(460px circle at var(--mx, 50vw) var(--my, 35vh), rgba(56, 189, 248, 0.12), rgba(37, 99, 235, 0.05) 45%, transparent 72%)"
              : "radial-gradient(460px circle at var(--mx, 50vw) var(--my, 35vh), rgba(29, 78, 216, 0.08), rgba(56, 189, 248, 0.04) 45%, transparent 72%)",
            transition: "opacity 250ms ease-out",
          }}
          className="hidden lg:block pointer-events-none absolute inset-0"
        />

        {/* Static Crisp SVG Night Stars with max 2 CSS opacity keyframes */}
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="xMidYMin slice"
          style={{ willChange: "opacity" }}
          className={`absolute inset-x-0 top-0 h-[420px] w-full transition-opacity duration-200 ${
            isDark ? "opacity-100" : "opacity-0"
          }`}
        >
          <g className={isDark ? "clinic-stars-a" : ""} fill="#E0F2FE">
            {STAR_GROUP_A.map((s, idx) => (
              <circle key={idx} cx={s.cx} cy={s.cy} r={s.r} />
            ))}
          </g>
          <g className={isDark ? "clinic-stars-b" : ""} fill="#BAE6FD">
            {STAR_GROUP_B.map((s, idx) => (
              <circle key={idx} cx={s.cx} cy={s.cy} r={s.r} />
            ))}
          </g>
        </svg>

        {/* Smooth GPU-only Sun <-> Crescent Moon Orbital Arc in Upper-Right Sky */}
        <div className="absolute top-16 right-[4%] z-[1] h-52 w-64 sm:top-20 sm:right-[8%] sm:h-60 sm:w-80">
          <svg
            viewBox="0 0 320 200"
            className="h-full w-full overflow-visible opacity-25 dark:opacity-35"
          >
            <path
              d="M 28 182 A 145 145 0 0 1 292 182"
              fill="none"
              stroke={isDark ? "#38BDF8" : "#0284C7"}
              strokeWidth="1.25"
              strokeDasharray="4 6"
            />
          </svg>

          {/* SUN */}
          <motion.div
            initial={false}
            animate={{
              rotate: isDark ? 68 : 0,
              opacity: isDark ? 0 : 1,
            }}
            transition={orbitalTransition}
            style={{
              transformOrigin: "50% 185px",
              willChange: "transform, opacity",
            }}
            className="transform-gpu absolute top-4 left-1/2 -translate-x-1/2"
          >
            <div className="relative flex h-20 w-20 items-center justify-center sm:h-24 sm:w-24">
              <div
                style={{
                  background:
                    "radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(56,189,248,0.12) 55%, transparent 72%)",
                }}
                className="absolute inset-0 rounded-full"
              />
              <div className="relative h-12 w-12 rounded-full bg-gradient-to-br from-amber-200 via-amber-300 to-orange-400 ring-2 ring-white/75 sm:h-14 sm:w-14" />
            </div>
          </motion.div>

          {/* CRESCENT MOON */}
          <motion.div
            initial={false}
            animate={{
              rotate: isDark ? 0 : -68,
              opacity: isDark ? 1 : 0,
            }}
            transition={orbitalTransition}
            style={{
              transformOrigin: "50% 185px",
              willChange: "transform, opacity",
            }}
            className="transform-gpu absolute top-4 left-1/2 -translate-x-1/2"
          >
            <div className="relative flex h-20 w-20 items-center justify-center sm:h-24 sm:w-24">
              <div
                style={{
                  background:
                    "radial-gradient(circle, rgba(56,189,248,0.28) 0%, rgba(37,99,235,0.12) 55%, transparent 72%)",
                }}
                className="absolute inset-0 rounded-full"
              />
              <svg viewBox="0 0 72 72" className="relative h-14 w-14 sm:h-16 sm:w-16">
                <defs>
                  <linearGradient id="clinicalCrescentMoon" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="55%" stopColor="#E0F2FE" />
                    <stop offset="100%" stopColor="#7DD3FC" />
                  </linearGradient>
                </defs>
                <path
                  d="M42 11 C26 13 15 26 17 42 C19 56 32 65 46 62 C52 61 57 58 60 53 C49 55 39 48 38 37 C36 27 41 17 50 13 C47 11 44 11 42 11 Z"
                  fill="url(#clinicalCrescentMoon)"
                />
                <circle cx="29" cy="31" r="1.9" fill="#BAE6FD" opacity="0.65" />
                <circle cx="26" cy="44" r="2.4" fill="#BAE6FD" opacity="0.5" />
              </svg>
            </div>
          </motion.div>
        </div>

        {/* Calm Static Layered Physiotherapy Clinic + Exercise & Happy Patients Horizon Silhouette */}
        <svg
          viewBox="0 0 1440 240"
          preserveAspectRatio="xMidYMax slice"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[155px] w-full opacity-35 sm:h-[190px] lg:h-[215px] dark:opacity-45"
        >
          <defs>
            <linearGradient id="horizonHillBack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDark ? "#0F2752" : "#BFDBFE"} stopOpacity="0.85" />
              <stop offset="100%" stopColor={isDark ? "#081736" : "#93C5FD"} stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="horizonHillFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDark ? "#0A1D42" : "#93C5FD"} stopOpacity="0.9" />
              <stop offset="100%" stopColor={isDark ? "#040B1A" : "#60A5FA"} stopOpacity="1" />
            </linearGradient>
            <linearGradient id="horizonClinicWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDark ? "#0F2A5C" : "#FFFFFF"} />
              <stop offset="100%" stopColor={isDark ? "#091A3C" : "#E0EEFF"} />
            </linearGradient>
            <linearGradient id="horizonClinicWindow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDark ? "#7DD3FC" : "#BAE6FD"} />
              <stop offset="100%" stopColor={isDark ? "#38BDF8" : "#60A5FA"} />
            </linearGradient>
          </defs>

          <path
            d="M0,152 C210,104 420,140 680,120 C920,102 1180,130 1440,108 L1440,240 L0,240 Z"
            fill="url(#horizonHillBack)"
          />

          <g transform="translate(150, 62)">
            <rect
              x="0"
              y="32"
              width="250"
              height="104"
              rx="10"
              fill="url(#horizonClinicWall)"
              stroke={isDark ? "#38BDF8" : "#0284C7"}
              strokeOpacity={isDark ? "0.55" : "0.4"}
              strokeWidth="2"
            />
            <rect
              x="44"
              y="4"
              width="162"
              height="36"
              rx="8"
              fill={isDark ? "#13326B" : "#F0F7FF"}
              stroke={isDark ? "#38BDF8" : "#1D4ED8"}
              strokeOpacity={isDark ? "0.6" : "0.4"}
              strokeWidth="2"
            />
            <circle cx="125" cy="22" r="10.5" fill={isDark ? "#38BDF8" : "#1D4ED8"} />
            <rect x="122" y="15.5" width="6" height="13" rx="1.5" fill="#FFFFFF" />
            <rect x="118.5" y="19" width="13" height="6" rx="1.5" fill="#FFFFFF" />

            {[20, 62, 104, 146, 188].map((wx) => (
              <rect
                key={wx}
                x={wx}
                y="50"
                width="32"
                height="24"
                rx="4"
                fill="url(#horizonClinicWindow)"
                opacity={isDark ? 0.92 : 0.72}
              />
            ))}

            <rect
              x="92"
              y="88"
              width="66"
              height="48"
              rx="6"
              fill={isDark ? "#1E40AF" : "#BFDBFE"}
              opacity={isDark ? 0.9 : 0.8}
            />
            <rect
              x="80"
              y="84"
              width="90"
              height="7"
              rx="3.5"
              fill={isDark ? "#38BDF8" : "#1D4ED8"}
            />
          </g>

          <path
            d="M0,180 C320,156 640,186 960,168 C1180,156 1330,170 1440,176 L1440,240 L0,240 Z"
            fill="url(#horizonHillFront)"
          />

          {[
            { x: 92, y: 138, s: 1.0 },
            { x: 446, y: 148, s: 0.9 },
            { x: 1185, y: 142, s: 1.05 },
            { x: 1320, y: 150, s: 0.85 },
          ].map((tree, idx) => (
            <g key={idx} transform={`translate(${tree.x}, ${tree.y}) scale(${tree.s})`}>
              <rect
                x="-4"
                y="18"
                width="8"
                height="28"
                rx="3"
                fill={isDark ? "#1E3A8A" : "#0F172A"}
              />
              <circle cx="0" cy="8" r="21" fill={isDark ? "#1D4ED8" : "#0284C7"} opacity="0.85" />
              <circle cx="-11" cy="14" r="14" fill="#38BDF8" opacity="0.52" />
            </g>
          ))}

          {[560, 895, 1110].map((lx) => (
            <g key={lx} transform={`translate(${lx}, 134)`}>
              <rect x="-2" y="8" width="4" height="44" fill={isDark ? "#60A5FA" : "#1E3A8A"} />
              <circle
                cx="0"
                cy="6"
                r={isDark ? 10 : 5}
                fill={isDark ? "#7DD3FC" : "#FFFFFF"}
                opacity={isDark ? 0.35 : 0.75}
              />
              <circle cx="0" cy="6" r="4" fill={isDark ? "#E0F2FE" : "#DBEAFE"} />
            </g>
          ))}

          <g transform="translate(650, 144)" fill={isDark ? "#7DD3FC" : "#0F172A"} opacity="0.86">
            <circle cx="0" cy="-16" r="6" />
            <path d="M-4,-8 L4,-8 L6,12 L10,30 L4,30 L0,14 L-4,30 L-10,30 L-6,12 Z" />
            <path
              d="M-4,-6 L-15,-22 M4,-6 L15,-22"
              stroke={isDark ? "#7DD3FC" : "#0F172A"}
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>

          <g transform="translate(770, 146)" fill={isDark ? "#BAE6FD" : "#0F172A"} opacity="0.88">
            <circle cx="-14" cy="-16" r="5.5" />
            <path d="M-18,-8 L-10,-8 L-9,12 L-6,30 L-11,30 L-14,15 L-18,30 L-23,30 L-20,12 Z" />
            <path
              d="M-10,-4 L6,2"
              stroke={isDark ? "#BAE6FD" : "#0F172A"}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx="14" cy="-15" r="5.5" />
            <path d="M10,-7 L18,-7 L20,12 L25,30 L19,30 L14,15 L9,30 L3,30 L8,12 Z" />
          </g>

          <g transform="translate(995, 142)" fill={isDark ? "#7DD3FC" : "#0F172A"} opacity="0.86">
            <circle cx="2" cy="-16" r="5.8" />
            <path
              d="M1,-8 L-2,10 L-14,28 M-2,10 L12,20 L18,31 M1,-4 L-12,6 M2,-4 L15,-12"
              stroke={isDark ? "#7DD3FC" : "#0F172A"}
              strokeWidth="4.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </g>
        </svg>
      </div>

      {/* Foreground Content above z-0 sky backdrop */}
      <div className="relative z-10">{children}</div>
    </div>
  )
}

export default ClinicDayNightBackdrop
