import express from "express";
const router = express.Router();

import { authMiddleware } from "../middleware/authMiddleware";
import {
  createReview,
  deleteReview,
  getRecipeReviews,
  updateReview,
} from "../controllers/reviewControllers";

router.post("/recipes/:recipeId", authMiddleware, createReview);
router.get("/recipes/:recipeId", authMiddleware, getRecipeReviews);
router.patch("/:reviewId", authMiddleware, updateReview);
router.delete("/:reviewId", authMiddleware, deleteReview);

export default router;
