import express from "express";
const router = express.Router();

import { authMiddleware } from "../middleware/authMiddleware";
import {
  addRecipeToCollection,
  createCollection,
  deleteCollection,
  getCollectionDetails,
  getMyCollections,
  removeRecipeFromCollection,
  updateCollection,
} from "../controllers/collectionControllers";

router.post("/", authMiddleware, createCollection);
router.get("/", authMiddleware, getMyCollections);
router.get("/:collectionId", authMiddleware, getCollectionDetails);
router.patch("/:collectionId", authMiddleware, updateCollection);
router.delete("/:collectionId", authMiddleware, deleteCollection);
router.post(
  "/:collectionId/recipes/:recipeId",
  authMiddleware,
  addRecipeToCollection,
);
router.delete(
  "/:collectionId/recipes/:recipeId",
  authMiddleware,
  removeRecipeFromCollection,
);

export default router;
