import express from "express";
const router = express.Router();

import { authMiddleware } from "../middleware/authMiddleware";
import { createRecipe } from "../controllers/recipeControllers";

router.post('/create', authMiddleware, createRecipe);

export default router;