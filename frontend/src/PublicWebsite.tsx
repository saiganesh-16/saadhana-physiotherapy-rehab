import { useEffect, useState } from "react"
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion"
import About from "./components/About"
import Appointment from "./components/Appointment"
import Branches from "./components/Branches"
import ClinicShowcase from "./components/ClinicShowcase"
import Contact from "./components/Contact"
import Doctors from "./components/Doctors"
import Equipment from "./components/Equipment"
import Footer from "./components/Footer"
import Hero from "./components/Hero"
import HomeVisit from "./components/HomeVisit"
import Navbar from "./components/Navbar"
import ClinicDayNightBackdrop from "./components/public/ClinicDayNightBackdrop"
import PromotionsBanner from "./components/public/PromotionsBanner"
import Services from "./components/Services"
import {
  branchesApi,
  cmsApi,
  getCachedBranches,
  type Branch,
  type WebsiteCmsData,
} from "./lib/api"
import { DEFAULT_BRANCHES, DEFAULT_WEBSITE_CMS } from "./lib/cmsDefaultData"

function PublicWebsite() {
  const prefersReducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  })

  const [cms, setCms] = useState<WebsiteCmsData>(DEFAULT_WEBSITE_CMS)
  const [branches, setBranches] = useState<Branch[]>(() => {
    const cached = getCachedBranches()
    return cached.length > 0 ? cached : DEFAULT_BRANCHES
  })
  const [branchesLoading, setBranchesLoading] = useState<boolean>(false)

  useEffect(() => {
    let isMounted = true

    const loadPublicData = async () => {
      const [cmsResult, branchesResult] = await Promise.allSettled([
        cmsApi.getPublic(),
        branchesApi.getAll(),
      ])

      if (!isMounted) return

      if (
        cmsResult.status === "fulfilled" &&
        cmsResult.value.success &&
        cmsResult.value.cms
      ) {
        setCms({
          ...DEFAULT_WEBSITE_CMS,
          ...cmsResult.value.cms,
          clinicPhotos: Array.isArray(cmsResult.value.cms.clinicPhotos)
            ? cmsResult.value.cms.clinicPhotos
            : DEFAULT_WEBSITE_CMS.clinicPhotos,
        })
      }

      if (
        branchesResult.status === "fulfilled" &&
        branchesResult.value.success &&
        Array.isArray(branchesResult.value.branches) &&
        branchesResult.value.branches.length > 0
      ) {
        setBranches(branchesResult.value.branches)
      } else {
        setBranches((current) =>
          current.length > 0 ? current : DEFAULT_BRANCHES,
        )
      }

      setBranchesLoading(false)
    }

    loadPublicData()

    return () => {
      isMounted = false
    }
  }, [])

  return (
    <ClinicDayNightBackdrop>
      {/* Top Scroll Progress Indicator */}
      {!prefersReducedMotion ? (
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="fixed inset-x-0 top-0 z-[80] h-[2.5px] origin-left bg-gradient-to-r from-[#1D4ED8] via-[#0284C7] to-[#38BDF8]"
        />
      ) : null}

      <Navbar />
      <main>
        <Hero
          hero={cms.hero}
          primaryPhone={cms.contact.primaryPhone}
          homeVisitEnabled={cms.homeVisit.enabled}
          branches={branches}
        />
        <PromotionsBanner promotions={cms.promotions} />
        <About about={cms.about} />
        <ClinicShowcase clinicPhotos={cms.clinicPhotos} />
        <Services services={cms.services} />
        <Equipment equipment={cms.equipment} />
        <Doctors doctors={cms.doctors} />
        <HomeVisit homeVisit={cms.homeVisit} />
        <Branches
          branches={branches}
          loading={branchesLoading}
          primaryPhone={cms.contact.primaryPhone}
        />
        <Appointment
          primaryPhone={cms.contact.primaryPhone}
          workingHours={cms.contact.workingHours}
        />
        <Contact contact={cms.contact} branches={branches} />
      </main>
      <Footer contact={cms.contact} branches={branches} />
    </ClinicDayNightBackdrop>
  )
}

export default PublicWebsite