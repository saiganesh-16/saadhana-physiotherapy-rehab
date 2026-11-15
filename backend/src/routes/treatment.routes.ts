import { Router } from "express"

import {
  getTreatments,
  createTreatment,
  updateTreatment,
} from "../controllers/treatment.controller"

const router = Router()

router.get("/", getTreatments)

router.post("/", createTreatment)

router.put("/:id", updateTreatment)

export default router