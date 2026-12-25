import { Response } from "express";
import { TryCatch } from "../middleware/errorMiddleware";
import { AuthRequest } from "../types/types";
import { getPagination } from "../helpers/pagination";
import { validateSearch } from "../helpers/validation";
import { Op } from "sequelize";
import ErrorHandler from "../utils/errorHandler";

const { Recipe } = require("../models/associations");

/**
 * * What does % mean?
 * * %chicken% → Contains chicken anywhere.
 * * chicken% → Starts with chicken.
 * * %chicken → Ends with chicken.
 */

export const searchRecipe = TryCatch(
  async (req: AuthRequest, res: Response) => {

    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const searchQuery = validateSearch(req);
    const { page, limit, offset } = getPagination(req);

    const { count, rows: recipes } = await Recipe.findAndCountAll({
      where: {
        [Op.or]: [
          {
            recipeTitle: {
              [Op.like]: `%${searchQuery}%`,
            },
          },
          {
            description: {
              [Op.like]: `%${searchQuery}%`,
            },
          },
        ],
      },
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      message: "Recipes fetched successfully",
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
