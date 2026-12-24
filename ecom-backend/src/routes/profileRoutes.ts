import express from "express";
const router = express.Router();

import { getProfile, updateProfile } from "../controllers/profileControllers";
import { authMiddleware } from "../middleware/authMiddleware";

router.get("/get/profile", authMiddleware, getProfile);
router.patch("/update/profile", authMiddleware, updateProfile);

export default router;
