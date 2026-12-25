import express from "express";
const router = express.Router();

import { authMiddleware } from "../middleware/authMiddleware";
import { adminMiddleware } from "../middleware/adminMiddleware";
import {
  banUser,
  deleteRecipeAdmin,
  getAllRecipesAdmin,
  getAllUsers,
  getDashboardStats,
  getRecipeDetailsAdmin,
  getUserDetails,
  unbanUser,
} from "../controllers/adminControllers";

router.use(authMiddleware, adminMiddleware);

router.get("/dashboard", getDashboardStats);
router.get("/users", getAllUsers);
router.get("/users/:userId", getUserDetails);
router.patch("/users/:userId/ban", banUser);
router.patch("/users/:userId/unban", unbanUser);
router.get("/recipes", getAllRecipesAdmin);
router.get("/recipes/:recipeId", getRecipeDetailsAdmin);
router.delete("/recipes/:recipeId", deleteRecipeAdmin);

export default router;
