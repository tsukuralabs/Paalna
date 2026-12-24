import type { Response } from "express";
import { validateRecipe } from "../helpers/validation";
import type { AuthRequest, RecipeBody } from "../types/types";
import ErrorHandler from "../utils/errorHandler";

import { isDeepStrictEqual } from "node:util";

const { Recipe } = require("../models/associations");

export const createRecipe = async (req: AuthRequest, res: Response) => {
  try {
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
  } catch (err) {
    if (err instanceof ErrorHandler) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }

    console.log("Recipe creation Error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error during recipe creation.",
    });
  }
};
