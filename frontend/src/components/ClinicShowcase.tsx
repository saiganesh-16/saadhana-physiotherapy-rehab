import { useEffect, useRef, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"
import {
  Building2,
  Camera,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Sparkles,
} from "lucide-react"
import { DEFAULT_WEBSITE_CMS, type CmsClinicPhotoItem } from "../lib/cmsDefaultData"
import MacGenieModal from "./public/MacGenieModal"

interface ClinicShowcaseProps {
  clinicPhotos?: CmsClinicPhotoItem[]
}

function ClinicalPlaceholderArtwork({
  index,
  title,
}: {
  index: number
  title: string
}) {
  const accentColors = [
    ["#1D4ED8", "#0284C7", "#E0EEFF"],
    ["#0284C7", "#0EA5E9", "#E0F2FE"],
    ["#1E40AF", "#3B82F6", "#DBEAFE"],
    ["#0369A1", "#38BDF8", "#E0F2FE"],
    ["#1D4ED8", "#2563EB", "#EFF6FF"],
    ["#0284C7", "#1D4ED8", "#F0F9FF"],
  ]
  const [primary, secondary, tint] = accentColors[index % accentColors.length]

  return (
    <div
      style={{
        background: `linear-gradient(135deg, ${tint} 0%, #FFFFFF 55%, ${tint} 100%)`,
      }}
      className="relative flex h-full w-full items-center justify-center overflow-hidden dark:from-slate-800 dark:via-slate-900 dark:to-blue-950"
    >
      <svg
        viewBox="0 0 320 180"
        aria-label={title}
        className="h-full w-full opacity-90"
      >
        <defs>
          <linearGradient id={`showcaseGrad-${index}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={primary} stopOpacity="0.22" />
            <stop offset="100%" stopColor={secondary} stopOpacity="0.08" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill={`url(#showcaseGrad-${index})`} />
        <rect
          x="28"
          y="28"
          width="264"
          height="124"
          rx="14"
          fill="#FFFFFF"
          fillOpacity="0.55"
          stroke={primary}
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />
        <line
          x1="48"
          y1="126"
          x2="272"
          y2="126"
          stroke={primary}
          strokeOpacity="0.25"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M68 92 Q 110 56, 152 92 T 248 84"
          fill="none"
          stroke={primary}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeOpacity="0.7"
        />
        <circle cx="160" cy="68" r="18" fill={primary} fillOpacity="0.14" />
        <rect x="157" y="59" width="6" height="18" rx="2" fill={primary} fillOpacity="0.72" />
        <rect x="151" y="65" width="18" height="6" rx="2" fill={primary} fillOpacity="0.72" />
      </svg>
    </div>
  )
}

export function ClinicShowcase({
  clinicPhotos = DEFAULT_WEBSITE_CMS.clinicPhotos,
}: ClinicShowcaseProps) {
  const prefersReducedMotion = useReducedMotion()
  const photos = clinicPhotos.slice(0, 8)
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)
  const isPausedRef = useRef(false)
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({})
  const [lightboxState, setLightboxState] = useState<{
    index: number
    originRect: DOMRect
  } | null>(null)

  useEffect(() => {
    const el = scrollContainerRef.current
    if (!el || prefersReducedMotion || photos.length <= 1) return

    let frameId = 0
    let lastTime = performance.now()

    const step = (now: number) => {
      const dt = Math.min(48, now - lastTime)
      lastTime = now

      if (!isPausedRef.current && !lightboxState) {
        const halfWidth = el.scrollWidth / 2
        if (halfWidth > 0) {
          el.scrollLeft += (dt * 28) / 1000
          if (el.scrollLeft >= halfWidth) {
            el.scrollLeft -= halfWidth
          }
        }
      }
      frameId = window.requestAnimationFrame(step)
    }

    frameId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(frameId)
  }, [prefersReducedMotion, photos.length, lightboxState])

  useEffect(() => {
    if (!lightboxState) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        setLightboxState((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % photos.length } : null,
        )
      } else if (e.key === "ArrowLeft") {
        setLightboxState((prev) =>
          prev
            ? {
                ...prev,
                index: (prev.index - 1 + photos.length) % photos.length,
              }
            : null,
        )
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [lightboxState, photos.length])

  if (photos.length === 0) {
    return null
  }

  const displayTrack = photos.length > 1 ? [...photos, ...photos] : photos

  const handleStepScroll = (direction: -1 | 1) => {
    const el = scrollContainerRef.current
    if (!el) return
    const halfWidth = el.scrollWidth / 2
    if (direction === -1 && el.scrollLeft < 340 && halfWidth > 0) {
      el.scrollLeft += halfWidth
    }
    el.scrollBy({ left: direction * 340, behavior: "smooth" })
  }

  const handleOpenLightbox = (
    photoIndex: number,
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setLightboxState({
      index: photoIndex % photos.length,
      originRect: rect,
    })
  }

  const activePhoto = lightboxState ? photos[lightboxState.index] : null

  return (
    <section
      id="clinic-showcase"
      aria-label="Inside Saadhana Physiotherapy Clinic Spaces"
      className="relative px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        {/* Header Row + Arrow Controls */}
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/95 px-3.5 py-1 text-xs font-semibold text-[#1D4ED8] shadow-sm dark:border-sky-400/30 dark:bg-slate-900/95 dark:text-sky-400">
              <Camera className="h-3.5 w-3.5" />
              <span>Inside Our Clinic Spaces</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
              Clean, well-equipped treatment &amp; rehabilitation environments
            </h2>
            <p className="text-sm text-[#475569] sm:text-base dark:text-[#DCEBFF]">
              Browse our clinical assessment suites, electrotherapy bays, and active rehabilitation zones across Visakhapatnam.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-end">
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => handleStepScroll(-1)}
              aria-label="Scroll clinic photos left"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/90 bg-white/95 text-[#0F172A] shadow-sm transition hover:border-blue-300 hover:bg-blue-50 hover:text-[#1D4ED8] dark:border-sky-400/30 dark:bg-slate-900/95 dark:text-white dark:hover:bg-sky-500/20"
            >
              <ChevronLeft className="h-5 w-5" />
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => handleStepScroll(1)}
              aria-label="Scroll clinic photos right"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/90 bg-white/95 text-[#0F172A] shadow-sm transition hover:border-blue-300 hover:bg-blue-50 hover:text-[#1D4ED8] dark:border-sky-400/30 dark:bg-slate-900/95 dark:text-white dark:hover:bg-sky-500/20"
            >
              <ChevronRight className="h-5 w-5" />
            </motion.button>
          </div>
        </div>

        {/* Horizontal Auto-Scrolling + Swipeable Showcase Rail */}
        <div
          ref={scrollContainerRef}
          onMouseEnter={() => {
            isPausedRef.current = true
          }}
          onMouseLeave={() => {
            isPausedRef.current = false
          }}
          onTouchStart={() => {
            isPausedRef.current = true
          }}
          onTouchEnd={() => {
            window.setTimeout(() => {
              isPausedRef.current = false
            }, 1500)
          }}
          className="flex gap-5 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {displayTrack.map((photo, idx) => {
            const hasPhoto = Boolean(photo.imageUrl?.trim()) && !failedImages[photo.id]
            return (
              <motion.button
                key={`${photo.id}-${idx}`}
                type="button"
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.985 }}
                onClick={(e) => handleOpenLightbox(idx, e)}
                aria-label={`Preview ${photo.title}`}
                className="group relative w-[290px] shrink-0 overflow-hidden rounded-2xl border border-slate-200/85 bg-white/95 text-left shadow-sm transition hover:border-blue-300 hover:shadow-[0_14px_34px_-12px_rgba(2,132,199,0.22)] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] sm:w-[325px] dark:border-sky-400/25 dark:bg-slate-900/95 dark:hover:border-sky-400/50"
              >
                <div className="relative h-44 w-full overflow-hidden">
                  {hasPhoto ? (
                    <img
                      src={photo.imageUrl}
                      alt={photo.title}
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [photo.id]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <ClinicalPlaceholderArtwork index={idx} title={photo.title} />
                  )}

                  {/* Top Branch Badge */}
                  <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] shadow-sm dark:border-sky-400/30 dark:bg-slate-950/85 dark:text-sky-300">
                    <Building2 className="h-3 w-3" />
                    <span>{photo.branchLabel}</span>
                  </div>

                  {/* Expand icon */}
                  <span className="absolute right-3 bottom-3 flex h-8 w-8 items-center justify-center rounded-lg border border-white/75 bg-white/90 text-[#0F172A] opacity-90 shadow-sm transition group-hover:bg-[#1D4ED8] group-hover:text-white dark:border-sky-400/30 dark:bg-slate-900/90 dark:text-sky-300">
                    <Maximize2 className="h-3.5 w-3.5" />
                  </span>
                </div>

                <div className="px-4 py-3.5">
                  <p className="truncate text-sm font-semibold text-[#0F172A] dark:text-white">
                    {photo.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#475569] dark:text-sky-200/80">
                    Click to inspect showcase
                  </p>
                </div>
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* True macOS Genie Lightbox */}
      <MacGenieModal
        isOpen={Boolean(lightboxState && activePhoto)}
        originRect={lightboxState?.originRect ?? null}
        onClose={() => setLightboxState(null)}
        ariaLabelledBy="showcase-modal-title"
        maxWidthClass="max-w-3xl"
        closeAriaLabel="Close photo preview"
        headerBadge={
          <>
            <Sparkles className="h-4 w-4 text-[#1D4ED8] dark:text-sky-400" />
            <span>{activePhoto?.branchLabel || "Clinic Showcase"}</span>
          </>
        }
      >
        {lightboxState && activePhoto ? (
          <div>
            <div className="relative aspect-[16/9] w-full bg-slate-100 dark:bg-slate-950">
              {Boolean(activePhoto.imageUrl?.trim()) && !failedImages[activePhoto.id] ? (
                <img
                  src={activePhoto.imageUrl}
                  alt={activePhoto.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ClinicalPlaceholderArtwork
                  index={lightboxState.index}
                  title={activePhoto.title}
                />
              )}
            </div>

            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <h3
                  id="showcase-modal-title"
                  className="text-base font-bold text-[#0F172A] sm:text-lg dark:text-white"
                >
                  {activePhoto.title}
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#DCEBFF]">
                  Photo {lightboxState.index + 1} of {photos.length} • Saadhana Physiotherapy &amp; Laser Clinic
                </p>
              </div>

              {photos.length > 1 ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxState((prev) =>
                        prev
                          ? {
                              ...prev,
                              index: (prev.index - 1 + photos.length) % photos.length,
                            }
                          : null,
                      )
                    }
                    aria-label="Previous photo"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0F172A] hover:bg-slate-100 dark:border-sky-400/30 dark:bg-slate-800 dark:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxState((prev) =>
                        prev
                          ? {
                              ...prev,
                              index: (prev.index + 1) % photos.length,
                            }
                          : null,
                      )
                    }
                    aria-label="Next photo"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0F172A] hover:bg-slate-100 dark:border-sky-400/30 dark:bg-slate-800 dark:text-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </MacGenieModal>
    </section>
  )
}

export default ClinicShowcase
