import express from "express";
const router = express.Router();

import { getUserFavorite, getUserRecipe, login, signup } from "../controllers/userControllers";
import { authMiddleware } from "../middleware/authMiddleware";

router.post("/signup", signup);
router.post("/login", login);

router.get("/:userId/recipes", authMiddleware, getUserRecipe);

router.get("/:userId/favorites", authMiddleware, getUserFavorite);

export default router;
