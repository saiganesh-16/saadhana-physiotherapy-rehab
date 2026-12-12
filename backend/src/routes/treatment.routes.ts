import { Router } from "express"

import {
  getTreatments,
  createTreatment,
  updateTreatment,
} from "../controllers/treatment.controller"

import {
  requireAuth,
  requireRoles,
} from "../middleware/auth.middleware"

const router = Router()

/*
 * Treatment catalog operations require an active clinic session.
 */
router.use(requireAuth)

/*
 * All clinic doctors and staff can retrieve the treatment catalog.
 */
router.get("/", getTreatments)

/*
 * Only Master Doctor can create new treatment modalities or edit prices.
 */
router.post(
  "/",
  requireRoles("MASTER_DOCTOR"),
  createTreatment,
)

router.put(
  "/:id",
  requireRoles("MASTER_DOCTOR"),
  updateTreatment,
)

export default router