import { Router } from "express"

import {
  getAllBranches,
} from "../controllers/branch.controller"

const router = Router()

router.get(
  "/",
  getAllBranches,
)

export default router