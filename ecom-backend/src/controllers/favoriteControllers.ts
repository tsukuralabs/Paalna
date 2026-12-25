import { Response } from "express";
import { TryCatch } from "../middleware/errorMiddleware";
import { AuthRequest } from "../types/types";
import ErrorHandler from "../utils/errorHandler";
import { getPagination } from "../helpers/pagination";
import { validateFavorite } from "../helpers/validation";
import { UniqueConstraintError } from "sequelize";

const { Recipe, Favorite } = require("../models/associations");

export const addFavorite = TryCatch(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new ErrorHandler(401, "Authentication required.");
  }

  const recipeId = validateFavorite(req);
  const userId = req.user?.userId;

  const recipe = await Recipe.findByPk(recipeId);

  if (!recipe) {
    throw new ErrorHandler(404, "Recipe not found.");
  }

  const existingFavorite = await Favorite.findOne({
    where: {
      userId,
      recipeId,
    },
  });

  if (existingFavorite) {
    throw new ErrorHandler(409, "Recipe is already in your favorites.");
  }

  try {
    const favorite = await Favorite.create({
      userId,
      recipeId,
    });

    return res.status(201).json({
      success: true,
      message: "Recipe added to favorites successfully.",
      favorite,
    });
  } catch (err) {
    // Handle concurrent duplicate requests
    if (err instanceof UniqueConstraintError) {
      throw new ErrorHandler(409, "Recipe is already in your favorites.");
    }

    throw err;
  }
});

export const removeFavorite = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const recipeId = validateFavorite(req);
    const userId = req.user.userId;

    const favorite = await Favorite.findOne({
      where: {
        recipeId,
        userId,
      },
    });

    if (!favorite) {
      throw new ErrorHandler(404, "Favorite not found.");
    }

    await favorite.destroy();

    return res.status(200).json({
      success: true,
      message: "Recipe removed from favorites successfully.",
    });
  },
);

export const getFavoriteRecipes = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const userId = req.user.userId;
    const { page, limit, offset } = getPagination(req);

    const { count, rows: recipes } = await Recipe.findAndCountAll({
      include: [
        {
          model: Favorite,
          as: "favorites",
          attributes: ["recipeId"],
          where: { userId },
          required: true,
        },
      ],
      distinct: true,
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });

    const formattedRecipes = recipes.map((recipe: any) => {
      const { favorites, ...recipeData } = recipe.toJSON();

      return {
        ...recipeData,
        isFavorite: favorites.length > 0,
      };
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
      recipes: formattedRecipes,
    });
  },
);
