import type { Response } from "express";
import {
  allowedEditRecipe,
  validateRecipe,
  validateRecipeUpdate,
} from "../helpers/validation";
import type { AuthRequest, RecipeBody } from "../types/types";
import ErrorHandler from "../utils/errorHandler";

import { isDeepStrictEqual } from "node:util";
import { TryCatch } from "../middleware/errorMiddleware";
import { Op } from "sequelize";

const { Recipe } = require("../models/associations");

export const createRecipe = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const userId = req.user.userId;

    validateRecipe(req);

    const {
      recipeTitle,
      difficulty,
      servings,
      cuisine,
      ingredients,
      preparationTime,
      cookingTime,
      instructions,
      images,
      description,
    } = (req.body ?? {}) as Partial<RecipeBody>;

    // here i have to check the existing recipe made by the same user.
    const existingRecipe = await Recipe.findAll({
      where: {
        userId,
        recipeTitle,
      },
      attributes: ["ingredients", "instructions"],
    });

    //*  using the isDeepStrictEqual to check the nested json arrays data.
    const isDuplicate = existingRecipe.some((recipe: any) => {
      return (
        isDeepStrictEqual(recipe.ingredients, ingredients) &&
        isDeepStrictEqual(recipe.instructions, instructions)
      );
    });

    if (isDuplicate) {
      throw new ErrorHandler(409, "You have already created this recipe.");
    }

    const newRecipe = await Recipe.create({
      recipeTitle,
      difficulty,
      servings,
      cuisine,
      ingredients,
      preparationTime,
      cookingTime,
      instructions,
      images,
      description,
      userId,
    });

    return res.status(201).json({
      success: true,
      message: "Recipe created successfully.",
      recipe: newRecipe,
    });
  },
);

export const updateRecipe = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    if (!allowedEditRecipe(req)) {
      throw new ErrorHandler(400, "Invalid fields provided.");
    }

    const { recipeId } = req.params;

    if (
      !recipeId ||
      !Number.isInteger(Number(recipeId)) ||
      Number(recipeId) <= 0
    ) {
      throw new ErrorHandler(400, "Invalid recipe ID.");
    }

    const updates = req.body ?? {};

    if (Object.keys(updates).length === 0) {
      throw new ErrorHandler(
        400,
        "Please provide at least one field to update.",
      );
    }

    validateRecipeUpdate(updates);

    const recipe = await Recipe.findByPk(recipeId);

    if (!recipe) {
      throw new ErrorHandler(404, "Recipe not found.");
    }

    if (recipe.userId !== req.user.userId) {
      throw new ErrorHandler(
        403,
        "You are not authorized to update this recipe.",
      );
    }

    await recipe.update(updates);

    return res.status(200).json({
      success: true,
      message: "Recipe updated successfully.",
      recipe,
    });
  },
);

export const deleteRecipe = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const { recipeId } = req.params;

    if (
      !recipeId ||
      !Number.isInteger(Number(recipeId)) ||
      Number(recipeId) <= 0
    ) {
      throw new ErrorHandler(400, "Invalid recipe ID.");
    }

    const recipe = await Recipe.findByPk(recipeId);

    if (!recipe) {
      throw new ErrorHandler(404, "Recipe not found.");
    }

    if (recipe.userId !== req.user.userId) {
      throw new ErrorHandler(
        403,
        "You are not authorized to delete this recipe.",
      );
    }

    await recipe.destroy();

    return res.status(200).json({
      success: true,
      message: "Recipe deleted successfully.",
    });
  },
);

export const getRecipe = TryCatch(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new ErrorHandler(401, "Authentication required.");
  }

  const { recipeId } = req.params;

  if (
    !recipeId ||
    !Number.isInteger(Number(recipeId)) ||
    Number(recipeId) <= 0
  ) {
    throw new ErrorHandler(400, "Invalid recipe ID.");
  }

  const recipe = await Recipe.findByPk(recipeId);

  if (!recipe) {
    throw new ErrorHandler(404, "Recipe not found.");
  }

  return res.status(200).json({
    success: true,
    message: "Recipe fetched successfully.",
    recipe,
  });
});

export const getAllRecipes = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page <= 0 ||
      limit <= 0 ||
      limit > 100
    ) {
      throw new ErrorHandler(400, "Invalid pagination parameters.");
    }

    const offset = (page - 1) * limit;

    const { count, rows: recipes } = await Recipe.findAndCountAll({
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      message: "Recipes fetched successfully.",
      pagination: {
        totalRecipes: count,
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        pageSize: limit,
      },
      recipes,
    });
  },
);

export const filterRecipe = TryCatch(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new ErrorHandler(401, "Authentication required.");
  }

  const {
    dietaryPreference,
    difficulty,
    preparationTime,
  } = req.query;

  const where: any = {
    userId: req.user?.userId,
  };

  // Dietary preference filter
  if (dietaryPreference && typeof dietaryPreference === "string") {
    where.dietaryPreference = dietaryPreference;
  }

  // Difficulty filter
  if (difficulty && typeof difficulty === "string") {
    where.difficulty = difficulty;
  }

  // Preparation time filter
  if (preparationTime) {
    where.preparationTime = Number(preparationTime);
  }

  const { count, rows } = await Recipe.findAndCountAll({
    where,
    order: [["createdAt", "DESC"]],
  });

  res.status(200).json({
    success: true,
    message: "Recipes filtered successfully.",
    totalRecipes: count,
    recipes: rows,
  });
});

