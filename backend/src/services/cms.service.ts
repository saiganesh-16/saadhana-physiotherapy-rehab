import crypto from "node:crypto"
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { z } from "zod"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DATA_DIR = path.resolve(__dirname, "../../data")
export const CMS_UPLOADS_DIR = path.resolve(__dirname, "../../uploads/cms")
const CMS_FILE_PATH = path.join(DATA_DIR, "website-cms.json")
const CMS_AUDIT_FILE_PATH = path.join(DATA_DIR, "website-cms-audit.json")

const CLINIC_TIMEZONE = "Asia/Kolkata"

function isValidCalendarDate(dateString: string): boolean {
  if (typeof dateString !== "string") return false
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString.trim())
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return false
  const d = new Date(Date.UTC(year, month - 1, day))
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  )
}

function isSafeLinkOrEmpty(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) return true
  if (
    trimmed.startsWith("#") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("tel:")
  ) {
    return true
  }
  return false
}

const safeUrlField = (max = 500) =>
  z
    .string()
    .trim()
    .max(max)
    .refine(isSafeLinkOrEmpty, "URL must start with https://, http://, /, #, tel:, or be empty")

export const cmsHeroStatSchema = z.object({
  label: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(30),
})

export const cmsHeroSchema = z.object({
  badge: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(160),
  highlightText: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(600),
  primaryCtaText: z.string().trim().min(1).max(60),
  secondaryCtaText: z.string().trim().min(1).max(60),
  bannerImageUrl: safeUrlField(500),
  stats: z.array(cmsHeroStatSchema).min(1).max(6),
})

export const cmsAboutSchema = z.object({
  title: z.string().trim().min(1).max(160),
  subtitle: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(1200),
  highlights: z.array(z.string().trim().min(1).max(160)).min(1).max(10),
})

export const cmsServiceSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(120),
  shortDescription: z.string().trim().min(1).max(300),
  detailedDescription: z.string().trim().min(1).max(1500),
  duration: z.string().trim().min(1).max(80),
  idealFor: z.string().trim().min(1).max(300),
  icon: z.string().trim().min(1).max(60),
})

export const cmsEquipmentSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(100),
  shortDescription: z.string().trim().min(1).max(300),
  detailedDescription: z.string().trim().min(1).max(1500),
  benefits: z.array(z.string().trim().min(1).max(200)).min(1).max(10),
  icon: z.string().trim().min(1).max(60),
  imageUrl: safeUrlField(500),
})

export const cmsDoctorSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(120),
  qualification: z.string().trim().min(1).max(160),
  specialization: z.string().trim().min(1).max(160),
  experience: z.string().trim().min(1).max(100),
  bio: z.string().trim().min(1).max(800),
  branchLabel: z.string().trim().min(1).max(120),
  photoUrl: safeUrlField(500),
})

export const cmsHomeVisitSchema = z.object({
  enabled: z.boolean(),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(800),
  areasCovered: z.string().trim().min(1).max(300),
  phone: z.string().trim().min(5).max(30),
})

export const cmsPromotionSchema = z
  .object({
    id: z.string().trim().min(1).max(80),
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().min(1).max(600),
    badge: z.string().trim().max(60),
    imageUrl: safeUrlField(500),
    startDate: z
      .string()
      .trim()
      .refine(isValidCalendarDate, "Promotion startDate must be a valid YYYY-MM-DD date"),
    endDate: z
      .string()
      .trim()
      .refine(isValidCalendarDate, "Promotion endDate must be a valid YYYY-MM-DD date"),
    branchCodes: z.array(z.string().trim().min(1).max(20)).max(20),
    terms: z.string().trim().max(500),
    ctaLabel: z.string().trim().min(1).max(60),
    ctaHref: safeUrlField(300),
    status: z.enum(["DRAFT", "PUBLISHED"]),
  })
  .refine((p) => p.startDate <= p.endDate, {
    message: "Promotion startDate cannot be after endDate",
    path: ["endDate"],
  })

export const cmsContactSchema = z.object({
  primaryPhone: z.string().trim().min(5).max(40),
  whatsappNumber: z.string().trim().min(5).max(40),
  email: z.string().trim().email().max(160),
  workingHours: z.string().trim().min(1).max(300),
  emergencyNote: z.string().trim().max(500),
})

export const cmsClinicPhotoSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(120),
  branchLabel: z.string().trim().min(1).max(120),
  imageUrl: safeUrlField(500),
})

export const DEFAULT_CLINIC_PHOTOS: z.infer<typeof cmsClinicPhotoSchema>[] = [
  {
    id: "clinic-reception-simhachalam",
    title: "Consultation & Assessment Suite",
    branchLabel: "Simhachalam Main Branch",
    imageUrl: "",
  },
  {
    id: "clinic-laser-therapy-bay",
    title: "Laser & Electrotherapy Unit",
    branchLabel: "PEMF • IFT • Ultrasound",
    imageUrl: "",
  },
  {
    id: "clinic-active-rehab-zone",
    title: "Active Exercise & Mobility Zone",
    branchLabel: "Supervised Rehab Floor",
    imageUrl: "",
  },
  {
    id: "clinic-traction-spine-care",
    title: "Cervical & Lumbar Traction Care",
    branchLabel: "Spinal Decompression",
    imageUrl: "",
  },
  {
    id: "clinic-prahaladhapuram-wing",
    title: "Prahaladhapuram Treatment Wing",
    branchLabel: "Prahaladhapuram Branch",
    imageUrl: "",
  },
  {
    id: "clinic-kothapalem-wing",
    title: "Kothapalem Physiotherapy Center",
    branchLabel: "Kothapalem Branch",
    imageUrl: "",
  },
]

export const websiteCmsSchema = z.object({
  hero: cmsHeroSchema,
  about: cmsAboutSchema,
  services: z.array(cmsServiceSchema).min(1).max(30),
  equipment: z.array(cmsEquipmentSchema).min(1).max(40),
  doctors: z.array(cmsDoctorSchema).min(1).max(30),
  clinicPhotos: z
    .array(cmsClinicPhotoSchema)
    .max(8)
    .default(DEFAULT_CLINIC_PHOTOS),
  homeVisit: cmsHomeVisitSchema,
  promotions: z.array(cmsPromotionSchema).max(50),
  contact: cmsContactSchema,
})

export type WebsiteCmsData = z.infer<typeof websiteCmsSchema>

export interface CmsAuditEntry {
  id: string
  timestamp: string
  userId: string
  role: string
  changedSections: string[]
  promotionCount: number
}

export const DEFAULT_WEBSITE_CMS: WebsiteCmsData = {
  hero: {
    badge: "Saadhana Physiotherapy & Laser Clinic",
    title: "Helping You Move Better.",
    highlightText: "Live Better.",
    description:
      "Evidence-guided physiotherapy, laser rehabilitation, therapeutic modalities, and personalized exercise recovery across Visakhapatnam — helping patients regain pain-free strength and mobility.",
    primaryCtaText: "Book Appointment",
    secondaryCtaText: "Call Clinic",
    bannerImageUrl: "",
    stats: [
      { label: "Years of experience", value: "8+" },
      { label: "Experienced staff", value: "10+" },
      { label: "Clinic branches", value: "3" },
    ],
  },
  about: {
    title: "Care focused on helping you move forward",
    subtitle: "Why Saadhana Physiotherapy & Laser Clinic",
    description:
      "Physiotherapy is a guided recovery journey across every stage of healing. Saadhana combines hands-on manual therapy, modern therapeutic equipment, exercise-based rehabilitation, and supportive follow-up care tailored to each patient's goals.",
    highlights: [
      "8+ years of dedicated orthopaedic, neurological, sports, and spinal rehabilitation care",
      "10+ trained clinical and support staff across 3 accessible Visakhapatnam branches",
      "Individualized assessment combining therapeutic modalities with active recovery exercise",
      "Home inspection and doorstep physiotherapy visits available on doctor schedule",
    ],
  },
  services: [
    {
      id: "orthopaedic-care",
      name: "Orthopaedic Care",
      shortDescription:
        "Targeted physiotherapy for joint pain, arthritis, fractures, neck and back stiffness, and post-surgical recovery.",
      detailedDescription:
        "Structured orthopaedic rehabilitation focused on restoring joint range of motion, reducing pain and inflammation, and rebuilding muscle stability after fractures, ligament sprains, joint replacements, or chronic wear-and-tear conditions.",
      duration: "30 – 45 mins per session",
      idealFor: "Knee osteoarthritis, frozen shoulder, cervical/lumbar spondylosis, post-fracture stiffness",
      icon: "Bone",
    },
    {
      id: "neurological-care",
      name: "Neurological Care",
      shortDescription:
        "Progressive movement retraining, balance therapy, and functional independence support for neurological conditions.",
      detailedDescription:
        "Patient-paced neuro-rehabilitation designed to improve balance, gait coordination, posture control, and daily functional tasks through repetitive task-oriented exercise and guided sensory-motor stimulation.",
      duration: "45 – 60 mins per session",
      idealFor: "Stroke recovery, Bell's palsy, peripheral neuropathy, sciatica, balance impairment",
      icon: "Brain",
    },
    {
      id: "cardiac-rehabilitation",
      name: "Cardiac Rehabilitation",
      shortDescription:
        "Safe, monitored breathing exercises and graded endurance conditioning tailored to recovery capacity.",
      detailedDescription:
        "Guided breathing retraining, chest expansion exercises, and carefully paced physical conditioning protocols to support stamina, posture, and safe return to everyday mobility.",
      duration: "30 – 40 mins per session",
      idealFor: "Post-cardiac recovery conditioning, breathlessness management, supervised endurance building",
      icon: "HeartPulse",
    },
    {
      id: "sports-physiotherapy",
      name: "Sports Physiotherapy",
      shortDescription:
        "Injury recovery, muscle strain management, agility retraining, and safe return-to-sport conditioning.",
      detailedDescription:
        "Comprehensive biomechanical assessment and active rehab targeting tendonitis, ACL/MCL sprains, rotator cuff injuries, and ankle instability to restore athletic performance and prevent re-injury.",
      duration: "40 – 50 mins per session",
      idealFor: "Ligament sprains, muscle tears, tennis elbow, runner's knee, shoulder impingement",
      icon: "Dumbbell",
    },
    {
      id: "spinal-rehabilitation",
      name: "Spinal Rehabilitation",
      shortDescription:
        "Core stabilization, postural correction, and traction-assisted relief for disc and spinal pain.",
      detailedDescription:
        "Focused spinal decompression, deep core strengthening, and ergonomic posture training to relieve radiating nerve compression, chronic lower back pain, and postural neck strain.",
      duration: "35 – 45 mins per session",
      idealFor: "Disc bulge, lumbar radiculopathy, chronic low back pain, postural neck strain",
      icon: "Accessibility",
    },
    {
      id: "exercise-rehabilitation",
      name: "Exercise & Rehabilitation",
      shortDescription:
        "Supervised active movement therapy combining resistance, flexibility, and functional strengthening.",
      detailedDescription:
        "Customized progressive exercise programs using clinical strength and mobility equipment to rebuild functional independence, prevent recurrence, and keep patients active and confident.",
      duration: "30 – 45 mins per session",
      idealFor: "Post-operative mobility, muscle weakness, age-related deconditioning, ergonomic recovery",
      icon: "Activity",
    },
  ],
  equipment: [
    {
      id: "pemf",
      name: "PEMF",
      category: "Electromagnetic Therapy",
      shortDescription:
        "Pulsed Electromagnetic Field therapy supporting cellular recovery, circulation, and chronic pain relief.",
      detailedDescription:
        "PEMF delivers gentle pulsed electromagnetic waves deep into tissues to support local blood flow, calm inflammatory discomfort, and assist natural tissue recovery in bone and soft-tissue rehabilitation.",
      benefits: [
        "Non-invasive and painless deep-tissue stimulation",
        "Supports joint comfort and soft-tissue recovery",
        "Complements active physiotherapy exercise plans",
      ],
      icon: "Zap",
      imageUrl: "",
    },
    {
      id: "tens",
      name: "TENS",
      category: "Electrotherapy",
      shortDescription:
        "Transcutaneous Electrical Nerve Stimulation for targeted, drug-free modulation of acute and chronic pain.",
      detailedDescription:
        "TENS uses controlled low-voltage electrical pulses delivered via surface electrodes to soothe nerve irritation and reduce pain signals, helping patients participate comfortably in movement therapy.",
      benefits: [
        "Gentle sensory stimulation for pain relief",
        "Helps relax guarding muscles before stretching",
        "Adjustable intensity tailored to patient comfort",
      ],
      icon: "Radio",
      imageUrl: "",
    },
    {
      id: "ift",
      name: "IFT",
      category: "Electrotherapy",
      shortDescription:
        "Interferential Therapy targeting deeper muscle spasms, joint swelling, and localized musculoskeletal pain.",
      detailedDescription:
        "IFT intersects medium-frequency currents beneath the skin surface to reach deeper muscle groups and joints comfortably, aiding in reducing localized edema and easing deep muscular tension.",
      benefits: [
        "Reaches deeper tissues comfortably without surface irritation",
        "Supports reduction of swelling and muscle spasm",
        "Widely used for back, shoulder, and knee rehabilitation",
      ],
      icon: "Waves",
      imageUrl: "",
    },
    {
      id: "ultrasound",
      name: "Ultrasound",
      category: "Therapeutic Ultrasound",
      shortDescription:
        "High-frequency acoustic therapy promoting soft-tissue healing, tendon flexibility, and scar mobility.",
      detailedDescription:
        "Therapeutic ultrasound applies gentle high-frequency sound waves to tendons, ligaments, and soft-tissue adhesions, providing targeted micro-massage and thermal warmth to accelerate tissue extensibility.",
      benefits: [
        "Focused care for tendinitis, bursitis, and sprains",
        "Improves collagen extensibility prior to stretching",
        "Short, comfortable, localized application",
      ],
      icon: "ScanLine",
      imageUrl: "",
    },
    {
      id: "longwave",
      name: "Longwave",
      category: "Longwave Diathermy",
      shortDescription:
        "Deep-heating diathermy modality designed to ease chronic stiffness, deep joint tightness, and muscle soreness.",
      detailedDescription:
        "Longwave diathermy provides controlled deep tissue warming across stiff joints and tight myofascial structures, helping restore tissue pliability and comfort in chronic musculoskeletal conditions.",
      benefits: [
        "Deep, uniform thermal comfort without overheating skin",
        "Prepares stiff joints for manual mobilization",
        "Helpful for chronic osteoarthritis and frozen shoulder",
      ],
      icon: "Activity",
      imageUrl: "",
    },
    {
      id: "massager",
      name: "Massager",
      category: "Therapeutic Massager",
      shortDescription:
        "Percussive and oscillatory mechanical therapy to release myofascial knots and post-activity soreness.",
      detailedDescription:
        "Clinical therapeutic massagers deliver rhythmic percussion and vibration to loosen tight fascia, stimulate local circulation, and reduce muscular fatigue around the neck, shoulders, and lower back.",
      benefits: [
        "Relieves tight trigger points and muscle knots",
        "Improves pre-exercise muscle readiness",
        "Supports faster recovery from postural fatigue",
      ],
      icon: "Move3D",
      imageUrl: "",
    },
    {
      id: "traction",
      name: "Traction",
      category: "Stretch / Traction Bed",
      shortDescription:
        "Controlled cervical and lumbar spinal traction to relieve disc pressure and nerve root irritation.",
      detailedDescription:
        "Motorized stretch and traction beds apply calibrated, intermittent decompression along the cervical or lumbar spine, helping create gentle intervertebral space and reduce radiating stiffness.",
      benefits: [
        "Calibrated tension matched to patient tolerance",
        "Relieves nerve compression symptoms in neck and back",
        "Combined with core stability exercises for lasting results",
      ],
      icon: "Bed",
      imageUrl: "",
    },
    {
      id: "exercise-equipment",
      name: "Exercise Equipment",
      category: "Active Rehabilitation",
      shortDescription:
        "Clinical strengthening, pulley, resistance, and balance equipment for guided functional recovery.",
      detailedDescription:
        "Purpose-built rehabilitation stations including shoulder wheels, finger ladders, resistance bands, wobble boards, and progressive weights used under physiotherapist supervision to rebuild real-world strength.",
      benefits: [
        "Progressive resistance tailored to recovery stage",
        "Improves balance, joint stability, and endurance",
        "Empowers long-term pain-free movement habits",
      ],
      icon: "Dumbbell",
      imageUrl: "",
    },
    {
      id: "needle-therapy",
      name: "Needle Therapy",
      category: "Precision Dry Needling",
      shortDescription:
        "Targeted myofascial trigger-point needling offered where clinically appropriate for stubborn knots.",
      detailedDescription:
        "Performed strictly by trained clinicians after assessment, precision needle therapy targets persistent myofascial trigger points to release deep muscular tension and restore pain-free range of motion.",
      benefits: [
        "Targets deep myofascial trigger points directly",
        "Helps resolve stubborn tension resistant to stretching alone",
        "Integrated smoothly with corrective movement exercises",
      ],
      icon: "CircleDot",
      imageUrl: "",
    },
  ],
  doctors: [
    {
      id: "dr-rama-krishna-barre",
      name: "Dr. Rama Krishna Barre",
      qualification: "BPT, MIAP, CLT (USA) • Regd. No. L-50744",
      specialization: "Lead Physiotherapist & Rehabilitation Specialist",
      experience: "8+ Years Clinical Experience",
      bio: "Leads Saadhana Physiotherapy & Laser Clinic with a patient-centered focus on orthopaedic, lymphedema, spinal, and post-surgical functional rehabilitation.",
      branchLabel: "Simhachalam (Main Branch) & All Branches",
      photoUrl: "",
    },
    {
      id: "dr-ravi-teja-barre",
      name: "Dr. Ravi Teja Barre",
      qualification: "B.P.T",
      specialization: "Sports Physiotherapist",
      experience: "Sports & Musculoskeletal Rehab",
      bio: "Specializes in sports injury recovery, biomechanical movement retraining, and progressive strength conditioning for active patients.",
      branchLabel: "Simhachalam & Branch Operations",
      photoUrl: "",
    },
    {
      id: "dr-dinesh",
      name: "Dr. Dinesh",
      qualification: "Physiotherapy Clinical Team",
      specialization: "Clinical Physiotherapy & Mobility Care",
      experience: "Outpatient & Rehab Support",
      bio: "Works closely with patients across daily therapeutic sessions, guided exercise routines, and post-injury recovery follow-ups.",
      branchLabel: "Saadhana Clinical Team",
      photoUrl: "",
    },
  ],
  clinicPhotos: DEFAULT_CLINIC_PHOTOS,
  homeVisit: {
    enabled: true,
    title: "Physiotherapy support without leaving home",
    description:
      "For patients who find travel difficult due to post-surgical recovery, neurological conditions, or severe pain, Saadhana arranges home inspection and doorstep physiotherapy visits based on therapist availability.",
    areasCovered: "Simhachalam, Prahaladhapuram, Kothapalem & nearby Visakhapatnam areas",
    phone: "99089 19220",
  },
  promotions: [],
  contact: {
    primaryPhone: "99089 19220",
    whatsappNumber: "919908919220",
    email: "contact@saadhanaphysio.in",
    workingHours: "Mon – Sat: 9:00 AM – 9:00 PM | Sunday: Prior Appointment",
    emergencyNote:
      "Home inspection and physiotherapy treatment are available based on doctor and visit schedule availability.",
  },
}

let writeQueue: Promise<unknown> = Promise.resolve()

function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task)
  writeQueue = next.catch(() => undefined)
  return next
}

export function getClinicTodayDateString(): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CLINIC_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date())

  const year = parts.find((p) => p.type === "year")?.value || "2026"
  const month = parts.find((p) => p.type === "month")?.value || "01"
  const day = parts.find((p) => p.type === "day")?.value || "01"
  return `${year}-${month}-${day}`
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true })
}

async function atomicWriteJson(filePath: string, payload: unknown): Promise<void> {
  await ensureDataDir()
  const tmpPath = `${filePath}.${crypto.randomUUID()}.tmp`
  const serialized = `${JSON.stringify(payload, null, 2)}\n`
  await fs.writeFile(tmpPath, serialized, "utf8")
  await fs.rename(tmpPath, filePath)
}

async function readOrSeedCmsFile(): Promise<WebsiteCmsData> {
  await ensureDataDir()
  try {
    const raw = await fs.readFile(CMS_FILE_PATH, "utf8")
    const parsed = JSON.parse(raw)
    const validated = websiteCmsSchema.safeParse(parsed)
    if (validated.success) {
      return validated.data
    }
    console.warn("CMS JSON validation fallback to merged defaults:", validated.error.issues)
    const merged: WebsiteCmsData = {
      ...DEFAULT_WEBSITE_CMS,
      ...(typeof parsed === "object" && parsed !== null ? parsed : {}),
    }
    const revalidated = websiteCmsSchema.safeParse(merged)
    return revalidated.success ? revalidated.data : DEFAULT_WEBSITE_CMS
  } catch (err: any) {
    if (err?.code === "ENOENT") {
      return enqueueWrite(async () => {
        try {
          const retryRaw = await fs.readFile(CMS_FILE_PATH, "utf8")
          const retryParsed = websiteCmsSchema.safeParse(JSON.parse(retryRaw))
          if (retryParsed.success) return retryParsed.data
        } catch {
          // Seed cleanly on first read
        }
        await atomicWriteJson(CMS_FILE_PATH, DEFAULT_WEBSITE_CMS)
        return DEFAULT_WEBSITE_CMS
      })
    }
    console.error("Failed reading CMS data file:", err)
    return DEFAULT_WEBSITE_CMS
  }
}

async function readAuditLogs(): Promise<CmsAuditEntry[]> {
  await ensureDataDir()
  try {
    const raw = await fs.readFile(CMS_AUDIT_FILE_PATH, "utf8")
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (err: any) {
    if (err?.code === "ENOENT") {
      return []
    }
    console.error("Failed reading CMS audit file:", err)
    return []
  }
}

export async function getPublicCmsData(): Promise<{
  clinicDate: string
  cms: WebsiteCmsData
}> {
  const cms = await readOrSeedCmsFile()
  const clinicDate = getClinicTodayDateString()

  const activePromotions = cms.promotions.filter((promo) => {
    if (promo.status !== "PUBLISHED") return false
    return promo.startDate <= clinicDate && clinicDate <= promo.endDate
  })

  return {
    clinicDate,
    cms: {
      ...cms,
      promotions: activePromotions,
    },
  }
}

export async function getAdminCmsData(): Promise<{
  clinicDate: string
  cms: WebsiteCmsData
  auditLogs: CmsAuditEntry[]
}> {
  const [cms, auditLogs] = await Promise.all([readOrSeedCmsFile(), readAuditLogs()])
  const clinicDate = getClinicTodayDateString()

  return {
    clinicDate,
    cms,
    auditLogs: [...auditLogs].sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
  }
}

export async function updateCmsData(
  rawPayload: unknown,
  actor: { userId: string; role: string },
): Promise<{
  cms: WebsiteCmsData
  auditEntry: CmsAuditEntry
}> {
  const validated = websiteCmsSchema.parse(rawPayload)

  return enqueueWrite(async () => {
    const previous = await readOrSeedCmsFile()

    const changedSections: string[] = []
    const keys: Array<keyof WebsiteCmsData> = [
      "hero",
      "about",
      "services",
      "equipment",
      "doctors",
      "clinicPhotos",
      "homeVisit",
      "promotions",
      "contact",
    ]
    for (const key of keys) {
      if (JSON.stringify(previous[key]) !== JSON.stringify(validated[key])) {
        changedSections.push(key)
      }
    }

    await atomicWriteJson(CMS_FILE_PATH, validated)

    const existingLogs = await readAuditLogs()
    const auditEntry: CmsAuditEntry = {
      id: `cms_audit_${crypto.randomUUID()}`,
      timestamp: new Date().toISOString(),
      userId: actor.userId,
      role: actor.role,
      changedSections: changedSections.length > 0 ? changedSections : ["no-op"],
      promotionCount: validated.promotions.length,
    }

    const updatedLogs = [auditEntry, ...existingLogs].slice(0, 200)
    await atomicWriteJson(CMS_AUDIT_FILE_PATH, updatedLogs)

    return {
      cms: validated,
      auditEntry,
    }
  })
}

const MAX_CMS_IMAGE_BYTES = 4 * 1024 * 1024 // 4 MB

const MIME_TO_EXT: Record<string, ".png" | ".jpg" | ".webp"> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
}

const cmsUploadPayloadSchema = z.object({
  filename: z.string().trim().min(1).max(160),
  dataUrl: z.string().trim().min(10).max(7_000_000),
})

function hasValidImageMagicBytes(buffer: Buffer, ext: ".png" | ".jpg" | ".webp"): boolean {
  if (ext === ".png") {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    )
  }
  if (ext === ".jpg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    )
  }
  // WEBP: RIFF....WEBP
  return (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  )
}

export async function saveCmsUploadedImage(
  rawPayload: unknown,
): Promise<{ url: string; filename: string; sizeBytes: number; mimeType: string }> {
  const { filename, dataUrl } = cmsUploadPayloadSchema.parse(rawPayload)

  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(
    dataUrl,
  )
  if (!match) {
    throw new Error("INVALID_IMAGE_FORMAT: Only PNG, JPG, and WEBP base64 images are allowed")
  }

  const mimeType = match[1].toLowerCase()
  const ext = MIME_TO_EXT[mimeType]
  if (!ext) {
    throw new Error("INVALID_IMAGE_FORMAT: Unsupported image MIME type")
  }

  const cleanBase64 = match[2].replace(/\s+/g, "")
  const buffer = Buffer.from(cleanBase64, "base64")
  if (buffer.length === 0) {
    throw new Error("INVALID_IMAGE_DATA: Uploaded image is empty")
  }
  if (buffer.length > MAX_CMS_IMAGE_BYTES) {
    throw new Error("IMAGE_TOO_LARGE: Image size cannot exceed 4 MB")
  }
  if (!hasValidImageMagicBytes(buffer, ext)) {
    throw new Error("INVALID_IMAGE_BYTES: File content does not match declared image type")
  }

  const rawStem = path.basename(filename, path.extname(filename))
  const safeStem =
    rawStem
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "clinic-photo"

  const storedFilename = `${safeStem}-${crypto.randomUUID()}${ext}`
  await fs.mkdir(CMS_UPLOADS_DIR, { recursive: true })

  const targetPath = path.join(CMS_UPLOADS_DIR, storedFilename)
  const tmpPath = `${targetPath}.${crypto.randomUUID()}.tmp`
  await fs.writeFile(tmpPath, buffer)
  await fs.rename(tmpPath, targetPath)

  return {
    url: `/uploads/cms/${storedFilename}`,
    filename: storedFilename,
    sizeBytes: buffer.length,
    mimeType,
  }
}
