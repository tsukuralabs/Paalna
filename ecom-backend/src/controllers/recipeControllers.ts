import type { Response } from "express";
import {
  allowedEditRecipe,
  validateRecipe,
  validateRecipeUpdate,
} from "../helpers/validation";
import { getPagination } from "../helpers/pagination";
import type { AuthRequest, RecipeBody } from "../types/types";
import ErrorHandler from "../utils/errorHandler";

import { isDeepStrictEqual } from "node:util";
import { TryCatch } from "../middleware/errorMiddleware";
import { Op, Sequelize } from "sequelize";

const { Recipe, User, Review, Favorite } = require("../models/associations");

const recipeIncludes = [
  {
    model: User,
    as: "author",
    attributes: ["userId", "username"],
  },
  {
    model: Review,
    as: "reviews",
    attributes: ["rating"],
  },
  {
    model: Favorite,
    as: "favorites",
    attributes: ["userId"],
  },
];

export const formatRecipeWithMeta = (recipeInstance: any, currentUserId?: number) => {
  const raw = typeof recipeInstance.toJSON === "function" ? recipeInstance.toJSON() : recipeInstance;
  const reviewsList = Array.isArray(raw.reviews) ? raw.reviews : [];
  const favoritesList = Array.isArray(raw.favorites) ? raw.favorites : [];

  const reviewsCount = reviewsList.length;
  const rating =
    reviewsCount > 0
      ? Number(
          (
            reviewsList.reduce((acc: number, r: any) => acc + Number(r.rating || 0), 0) /
            reviewsCount
          ).toFixed(1),
        )
      : undefined;

  const { reviews, favorites, ...rest } = raw;

  return {
    ...rest,
    user: raw.author ?? raw.user ?? undefined,
    rating,
    reviewsCount,
    likesCount: favoritesList.length,
    isFavorite:
      currentUserId !== undefined
        ? favoritesList.some((fav: any) => Number(fav.userId) === Number(currentUserId))
        : false,
  };
};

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
      dietaryPreference,
    } = (req.body ?? {}) as Partial<RecipeBody>;

    // Check existing recipe made by the same user
    const existingRecipe = await Recipe.findAll({
      where: {
        userId,
        recipeTitle,
      },
      attributes: ["ingredients", "instructions"],
    });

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
      images: images ?? [],
      description,
      dietaryPreference: dietaryPreference ?? "Other",
      userId,
    });

    const hydrated = await Recipe.findByPk(newRecipe.recipeId, {
      include: recipeIncludes,
    });

    return res.status(201).json({
      success: true,
      message: "Recipe created successfully.",
      recipe: formatRecipeWithMeta(hydrated ?? newRecipe, userId),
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

    const hydrated = await Recipe.findByPk(recipe.recipeId, {
      include: recipeIncludes,
    });

    return res.status(200).json({
      success: true,
      message: "Recipe updated successfully.",
      recipe: formatRecipeWithMeta(hydrated ?? recipe, req.user.userId),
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

  const recipe = await Recipe.findByPk(recipeId, {
    include: recipeIncludes,
  });

  if (!recipe) {
    throw new ErrorHandler(404, "Recipe not found.");
  }

  return res.status(200).json({
    success: true,
    message: "Recipe fetched successfully.",
    recipe: formatRecipeWithMeta(recipe, req.user.userId),
  });
});

export const getAllRecipes = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const { page, limit, offset } = getPagination(req);

    const { count, rows: recipes } = await Recipe.findAndCountAll({
      include: recipeIncludes,
      distinct: true,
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
      recipes: recipes.map((r: any) => formatRecipeWithMeta(r, req.user?.userId)),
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
    cuisine,
    category,
    q,
    mine,
  } = req.query;

  const { page, limit, offset } = getPagination(req);

  const where: any = {};

  if (mine === "true") {
    where.userId = req.user.userId;
  }

  // Dietary preference filter
  if (
    dietaryPreference &&
    typeof dietaryPreference === "string" &&
    dietaryPreference.trim() !== "" &&
    dietaryPreference !== "All"
  ) {
    where.dietaryPreference = dietaryPreference.trim();
  }

  // Difficulty filter
  if (
    difficulty &&
    typeof difficulty === "string" &&
    difficulty.trim() !== "" &&
    difficulty !== "All"
  ) {
    where.difficulty = difficulty.trim();
  }

  // Category / Cuisine filter
  const resolvedCategory =
    typeof category === "string" && category.trim()
      ? category.trim()
      : typeof cuisine === "string" && cuisine.trim()
        ? cuisine.trim()
        : "";

  if (resolvedCategory && resolvedCategory !== "All") {
    where.cuisine = {
      [Op.like]: `%${resolvedCategory}%`,
    };
  }

  // Max preparation time filter (<= specified minutes)
  if (preparationTime !== undefined && preparationTime !== "") {
    const maxPrep = Number(preparationTime);
    if (!Number.isFinite(maxPrep) || maxPrep < 0) {
      throw new ErrorHandler(400, "Invalid preparation time filter.");
    }
    where.preparationTime = { [Op.lte]: maxPrep };
  }

  // Optional keyword search across title, description, cuisine, and ingredients
  if (typeof q === "string" && q.trim().length > 0) {
    const term = q.trim().toLowerCase();
    where[Op.or] = [
      { recipeTitle: { [Op.like]: `%${q.trim()}%` } },
      { description: { [Op.like]: `%${q.trim()}%` } },
      { cuisine: { [Op.like]: `%${q.trim()}%` } },
      Sequelize.where(
        Sequelize.fn("LOWER", Sequelize.cast(Sequelize.col("Recipe.ingredients"), "CHAR")),
        { [Op.like]: `%${term}%` },
      ),
    ];
  }

  const { count, rows } = await Recipe.findAndCountAll({
    where,
    include: recipeIncludes,
    distinct: true,
    limit,
    offset,
    order: [["createdAt", "DESC"]],
  });

  return res.status(200).json({
    success: true,
    message: "Recipes filtered successfully.",
    totalRecipes: count,
    pagination: {
      totalRecipes: count,
      currentPage: page,
      totalPages: Math.ceil(count / limit),
      pageSize: limit,
    },
    recipes: rows.map((r: any) => formatRecipeWithMeta(r, req.user?.userId)),
  });
});

export const getRecipesByCategory = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const rawCategory = req.params.category;
    const category =
      typeof rawCategory === "string" ? decodeURIComponent(rawCategory).trim() : "";

    if (!category) {
      throw new ErrorHandler(400, "Category is required.");
    }

    const { page, limit, offset } = getPagination(req);

    const { count, rows } = await Recipe.findAndCountAll({
      where: {
        cuisine: {
          [Op.like]: `%${category}%`,
        },
      },
      include: recipeIncludes,
      distinct: true,
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      message: "Category recipes fetched successfully.",
      category,
      pagination: {
        totalRecipes: count,
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        pageSize: limit,
      },
      recipes: rows.map((r: any) => formatRecipeWithMeta(r, req.user?.userId)),
    });
  },
);
