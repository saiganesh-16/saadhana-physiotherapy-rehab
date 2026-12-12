import { useEffect, useRef, type ReactNode } from "react"

interface Tilt3DCardProps {
  children: ReactNode
  className?: string
  maxTilt?: number
  liftScale?: number
  liftY?: number
  onClick?: (rect: DOMRect) => void
  ariaLabel?: string
  asButton?: boolean
}

export function Tilt3DCard({
  children,
  className = "",
  maxTilt = 7,
  liftScale = 1.02,
  onClick,
  ariaLabel,
  asButton = false,
}: Tilt3DCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const isTiltingRef = useRef(false)
  const finePointerRef = useRef(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    const pointerQuery = window.matchMedia("(pointer: fine)")
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    const updateCapability = () => {
      finePointerRef.current = pointerQuery.matches && !motionQuery.matches
    }
    updateCapability()
    pointerQuery.addEventListener("change", updateCapability)
    motionQuery.addEventListener("change", updateCapability)
    return () => {
      pointerQuery.removeEventListener("change", updateCapability)
      motionQuery.removeEventListener("change", updateCapability)
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
      }
    }
  }, [])

  const applyRestTransform = () => {
    const el = cardRef.current
    if (!el) return
    el.style.transition = "transform 300ms ease-out"
    el.style.setProperty("--rx", "0deg")
    el.style.setProperty("--ry", "0deg")
    el.style.setProperty("--s", "1")
    el.style.setProperty("--glare-op", "0")
  }

  const handleMouseEnter = () => {
    if (!finePointerRef.current || !cardRef.current) return
    isTiltingRef.current = true
    cardRef.current.style.transition = "transform 120ms ease-out"
    cardRef.current.style.setProperty("--s", String(liftScale))
    cardRef.current.style.setProperty("--glare-op", "1")
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!finePointerRef.current || !cardRef.current) return
    const clientX = e.clientX
    const clientY = e.clientY

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
    }

    rafRef.current = window.requestAnimationFrame(() => {
      const el = cardRef.current
      if (!el || !isTiltingRef.current) return
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return

      const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
      const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))

      const nx = px * 2 - 1
      const ny = py * 2 - 1

      const rx = (-ny * maxTilt).toFixed(2)
      const ry = (nx * maxTilt).toFixed(2)
      const gx = (px * 100).toFixed(1)
      const gy = (py * 100).toFixed(1)

      // Keep tracking instant inside RAF so cursor tilt stays locked at 60fps
      el.style.transition = "transform 60ms linear"
      el.style.setProperty("--rx", `${rx}deg`)
      el.style.setProperty("--ry", `${ry}deg`)
      el.style.setProperty("--gx", `${gx}%`)
      el.style.setProperty("--gy", `${gy}%`)
      el.style.setProperty("--s", String(liftScale))
      el.style.setProperty("--glare-op", "1")
    })
  }

  const handleMouseLeave = () => {
    isTiltingRef.current = false
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    applyRestTransform()
  }

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onClick) return
    onClick(e.currentTarget.getBoundingClientRect())
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!onClick) return
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      onClick(e.currentTarget.getBoundingClientRect())
    }
  }

  return (
    <div
      ref={cardRef}
      role={asButton || onClick ? "button" : undefined}
      tabIndex={asButton || onClick ? 0 : undefined}
      aria-label={ariaLabel}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick ? handleClick : undefined}
      onKeyDown={onClick ? handleKeyDown : undefined}
      style={{
        transform:
          "perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateZ(0) scale3d(var(--s, 1), var(--s, 1), var(--s, 1))",
        willChange: "transform",
      }}
      className={`relative h-full overflow-hidden transition-transform duration-300 ease-out hover:shadow-xl ${
        onClick
          ? "cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:focus:ring-[#38BDF8]"
          : ""
      } ${className}`}
    >
      {/* Dynamic cursor-tracked blue specular glare strictly behind interactive children */}
      <div
        aria-hidden="true"
        style={{
          opacity: "var(--glare-op, 0)",
          background:
            "radial-gradient(340px circle at var(--gx, 50%) var(--gy, 50%), rgba(56, 189, 248, 0.2), rgba(29, 78, 216, 0.06) 44%, transparent 74%)",
        }}
        className="pointer-events-none absolute inset-0 z-0 rounded-[inherit] transition-opacity duration-200"
      />

      <div className="relative z-10 h-full">{children}</div>
    </div>
  )
}

export default Tilt3DCard
