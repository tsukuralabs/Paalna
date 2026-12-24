const express = require('express');
const router = express.Router();

import { addFavorite, getFavoriteRecipes, removeFavorite } from "../controllers/favoriteControllers";
import { authMiddleware } from "../middleware/authMiddleware";

router.get("/", authMiddleware, getFavoriteRecipes);
router.post("/add/:recipeId", authMiddleware, addFavorite);
router.delete("/remove/:recipeId", authMiddleware, removeFavorite);

export default router;
