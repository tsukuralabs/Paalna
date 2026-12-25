const express = require('express');
const router = express.Router();

import { filterRecipe } from "../controllers/recipeControllers";
import { authMiddleware } from "../middleware/authMiddleware";

router.get('/recipes', authMiddleware, filterRecipe);

export default router;