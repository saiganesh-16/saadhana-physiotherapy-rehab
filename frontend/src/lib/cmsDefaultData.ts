export interface CmsHeroStat {
  label: string
  value: string
}

export interface CmsHeroData {
  badge: string
  title: string
  highlightText: string
  description: string
  primaryCtaText: string
  secondaryCtaText: string
  bannerImageUrl: string
  stats: CmsHeroStat[]
}

export interface CmsAboutData {
  title: string
  subtitle: string
  description: string
  highlights: string[]
}

export interface CmsServiceItem {
  id: string
  name: string
  shortDescription: string
  detailedDescription: string
  duration: string
  idealFor: string
  icon: string
}

export interface CmsEquipmentItem {
  id: string
  name: string
  category: string
  shortDescription: string
  detailedDescription: string
  benefits: string[]
  icon: string
  imageUrl: string
}

export interface CmsDoctorItem {
  id: string
  name: string
  qualification: string
  specialization: string
  experience: string
  bio: string
  branchLabel: string
  photoUrl: string
}

export interface CmsClinicPhotoItem {
  id: string
  title: string
  branchLabel: string
  imageUrl: string
}

export interface CmsHomeVisitData {
  enabled: boolean
  title: string
  description: string
  areasCovered: string
  phone: string
}

export interface CmsPromotionItem {
  id: string
  title: string
  description: string
  badge: string
  imageUrl: string
  startDate: string
  endDate: string
  branchCodes: string[]
  terms: string
  ctaLabel: string
  ctaHref: string
  status: "DRAFT" | "PUBLISHED"
}

export interface CmsContactData {
  primaryPhone: string
  whatsappNumber: string
  email: string
  workingHours: string
  emergencyNote: string
}

export interface WebsiteCmsData {
  hero: CmsHeroData
  about: CmsAboutData
  services: CmsServiceItem[]
  equipment: CmsEquipmentItem[]
  doctors: CmsDoctorItem[]
  clinicPhotos: CmsClinicPhotoItem[]
  homeVisit: CmsHomeVisitData
  promotions: CmsPromotionItem[]
  contact: CmsContactData
}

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
      idealFor:
        "Knee osteoarthritis, frozen shoulder, cervical/lumbar spondylosis, post-fracture stiffness",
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
      idealFor:
        "Stroke recovery, Bell's palsy, peripheral neuropathy, sciatica, balance impairment",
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
      idealFor:
        "Post-cardiac recovery conditioning, breathlessness management, supervised endurance building",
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
      idealFor:
        "Ligament sprains, muscle tears, tennis elbow, runner's knee, shoulder impingement",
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
      idealFor:
        "Disc bulge, lumbar radiculopathy, chronic low back pain, postural neck strain",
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
      idealFor:
        "Post-operative mobility, muscle weakness, age-related deconditioning, ergonomic recovery",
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
  clinicPhotos: [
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
  ],
  homeVisit: {
    enabled: true,
    title: "Physiotherapy support without leaving home",
    description:
      "For patients who find travel difficult due to post-surgical recovery, neurological conditions, or severe pain, Saadhana arranges home inspection and doorstep physiotherapy visits based on therapist availability.",
    areasCovered:
      "Simhachalam, Prahaladhapuram, Kothapalem & nearby Visakhapatnam areas",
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

export interface DefaultBranchItem {
  id: string
  branchCode: string
  name: string
  address: string | null
  phone: string | null
  mapUrl: string | null
  openingTime: string | null
  closingTime: string | null
  isActive: boolean
}

export const DEFAULT_BRANCHES: DefaultBranchItem[] = [
  {
    id: "default-branch-sim",
    branchCode: "SIM",
    name: "Simhachalam",
    address:
      "Simhachalam Main Road, Beside Government Hospital, Simhachalam, Visakhapatnam - 530028",
    phone: "9908919220",
    mapUrl: "https://maps.app.goo.gl/Q9xSZds9ssAerPPG8",
    openingTime: "09:00",
    closingTime: "21:00",
    isActive: true,
  },
  {
    id: "default-branch-pra",
    branchCode: "PRA",
    name: "Prahaladhapuram",
    address:
      "Opposite Simhadri Women & Child Hospital, Simhachalam Road, Prahaladhapuram, Visakhapatnam",
    phone: "9908919220",
    mapUrl: null,
    openingTime: "09:00",
    closingTime: "21:00",
    isActive: true,
  },
  {
    id: "default-branch-kot",
    branchCode: "KOT",
    name: "Kothapalem",
    address: "Kothapalem, Visakhapatnam",
    phone: "9908919220",
    mapUrl: "https://maps.app.goo.gl/EjAim2WCcWzuc24x5",
    openingTime: "09:00",
    closingTime: "21:00",
    isActive: true,
  },
]

