import { motion, useReducedMotion } from "framer-motion"

interface AnimatedDoctorAvatarProps {
  name: string
  variantIndex?: number
}

const AVATAR_ACCENTS = [
  { tie: "#1D4ED8", ring: "#0284C7", skin: "#F1C7A8", hair: "#1E293B" },
  { tie: "#0284C7", ring: "#2563EB", skin: "#ECC09E", hair: "#0F172A" },
  { tie: "#2563EB", ring: "#0EA5E9", skin: "#F3CCA9", hair: "#334155" },
]

export function AnimatedDoctorAvatar({
  name,
  variantIndex = 0,
}: AnimatedDoctorAvatarProps) {
  const prefersReducedMotion = useReducedMotion()
  const palette = AVATAR_ACCENTS[variantIndex % AVATAR_ACCENTS.length]

  return (
    <div
      aria-label={`${name} clinical avatar`}
      className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-blue-200/90 bg-gradient-to-br from-slate-50 via-blue-50 to-sky-100 shadow-sm dark:border-sky-400/35 dark:from-slate-800 dark:via-slate-900 dark:to-blue-950"
    >
      {/* Subtle calming blue clinical pulse halo */}
      {!prefersReducedMotion ? (
        <motion.div
          aria-hidden="true"
          animate={{ scale: [0.95, 1.08, 0.95], opacity: [0.35, 0.65, 0.35] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute inset-1 rounded-xl bg-sky-400/20 will-change-transform dark:bg-sky-400/25"
        />
      ) : null}

      <motion.svg
        viewBox="0 0 64 64"
        className="relative h-14 w-14 will-change-transform"
        animate={
          prefersReducedMotion
            ? undefined
            : { y: [0, -1.2, 0] }
        }
        transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
      >
        {/* Neck & collar shadow */}
        <rect x="27" y="34" width="10" height="7" rx="3" fill={palette.skin} />

        {/* Head */}
        <circle cx="32" cy="23" r="10.5" fill={palette.skin} />
        {/* Hair silhouette */}
        <path
          d="M21.5 22 C21.5 14.8 26.2 11.2 32 11.2 C37.8 11.2 42.5 14.8 42.5 22 C41 18.2 37.2 16.5 32 16.5 C26.8 16.5 23 18.2 21.5 22 Z"
          fill={palette.hair}
        />

        {/* Inner shirt & tie */}
        <path d="M23 40 L32 48 L41 40 Z" fill="#DBEAFE" />
        <path d="M30.5 40 L33.5 40 L34 49 L32 52 L30 49 Z" fill={palette.tie} />

        {/* Crisp white clinical doctor coat */}
        <path
          d="M14 59 C14 46.5 20 39 27 38.5 L32 51 L37 38.5 C44 39 50 46.5 50 59 Z"
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth="1.2"
        />
        {/* Coat lapels */}
        <path d="M27 38.5 L23.5 46 L29.5 48.5 L32 51 Z" fill="#F1F5F9" />
        <path d="M37 38.5 L40.5 46 L34.5 48.5 L32 51 Z" fill="#F1F5F9" />

        {/* Clinical coat chest ID badge */}
        <rect x="37" y="47" width="6.5" height="4" rx="1" fill="#0284C7" />
        <rect x="38" y="48.2" width="4.5" height="1.2" rx="0.5" fill="#E0F2FE" />

        {/* Stethoscope tubing */}
        <path
          d="M24 39 C22 44.5 24 51 28 53 C30.5 54 32 53 32 53"
          fill="none"
          stroke={palette.ring}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M40 39 C42 44 40 49.5 37 52"
          fill="none"
          stroke={palette.ring}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="27.5" cy="53.5" r="2.2" fill="#0F172A" stroke="#38BDF8" strokeWidth="1" />
      </motion.svg>
    </div>
  )
}

export default AnimatedDoctorAvatar
