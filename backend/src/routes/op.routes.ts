import { Router } from "express"

import {
  createOPRecord,
  getOPByDate,
} from "../controllers/op.controller"

const router = Router()


router.post(
  "/",
  createOPRecord,
)


router.get(
  "/by-date",
  getOPByDate,
)


export default router