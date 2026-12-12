import {
  Accessibility,
  Activity,
  Bed,
  Bone,
  Brain,
  CircleDot,
  Dumbbell,
  HeartPulse,
  Move3D,
  Radio,
  ScanLine,
  Sparkles,
  Stethoscope,
  Waves,
  Zap,
  type LucideIcon,
} from "lucide-react"

const CMS_ICON_MAP: Record<string, LucideIcon> = {
  Accessibility,
  Activity,
  Bed,
  Bone,
  Brain,
  CircleDot,
  Dumbbell,
  HeartPulse,
  Move3D,
  Radio,
  ScanLine,
  Sparkles,
  Stethoscope,
  Waves,
  Zap,
}

export function resolveCmsIcon(
  iconName: string,
  fallback: LucideIcon = Activity,
): LucideIcon {
  if (iconName && CMS_ICON_MAP[iconName]) {
    return CMS_ICON_MAP[iconName]
  }
  return fallback
}
