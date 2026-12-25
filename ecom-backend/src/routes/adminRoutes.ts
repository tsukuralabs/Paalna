import express from "express";
const router = express.Router();

import { authMiddleware } from "../middleware/authMiddleware";
import { adminMiddleware } from "../middleware/adminMiddleware";
import {
  approveUser,
  banUser,
  deleteRecipeAdmin,
  deleteReviewAdmin,
  getAllRecipesAdmin,
  getAllUsers,
  getDashboardStats,
  getRecipeDetailsAdmin,
  getUserDetails,
  unapproveUser,
  unbanUser,
} from "../controllers/adminControllers";

router.use(authMiddleware, adminMiddleware);

router.get("/dashboard", getDashboardStats);
router.get("/users", getAllUsers);
router.get("/users/:userId", getUserDetails);
router.patch("/users/:userId/ban", banUser);
router.patch("/users/:userId/unban", unbanUser);
router.patch("/users/:userId/approve", approveUser);
router.patch("/users/:userId/unapprove", unapproveUser);
router.get("/recipes", getAllRecipesAdmin);
router.get("/recipes/:recipeId", getRecipeDetailsAdmin);
router.delete("/recipes/:recipeId", deleteRecipeAdmin);
router.delete("/reviews/:reviewId", deleteReviewAdmin);

export default router;
