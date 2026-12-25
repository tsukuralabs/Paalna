import express from "express";
const router = express.Router();

import { authMiddleware } from "../middleware/authMiddleware";
import {
  createRecipe,
  deleteRecipe,
  getAllRecipes,
  getRecipe,
  getRecipesByCategory,
  updateRecipe,
} from "../controllers/recipeControllers";

router.post('/create', authMiddleware, createRecipe);
router.get("/allRecipe", authMiddleware, getAllRecipes);
router.get("/category/:category", authMiddleware, getRecipesByCategory);
router.patch('/edit/:recipeId', authMiddleware, updateRecipe);
router.delete('/delete/:recipeId', authMiddleware, deleteRecipe);
router.get("/:recipeId", authMiddleware, getRecipe);

export default router;
