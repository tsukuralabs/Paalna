import express from "express";
const router = express.Router();

import { authMiddleware } from "../middleware/authMiddleware";
import { searchRecipe } from "../controllers/searchControllers";

router.get("/search", authMiddleware, searchRecipe);

export default router;