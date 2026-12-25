import { Response } from "express";
import { TryCatch } from "../middleware/errorMiddleware";
import { AuthRequest } from "../types/types";
import { getPagination } from "../helpers/pagination";
import { validateSearch } from "../helpers/validation";
import { Op, Sequelize } from "sequelize";
import ErrorHandler from "../utils/errorHandler";
import { formatRecipeWithMeta } from "./recipeControllers";

const { Recipe, User, Review, Favorite } = require("../models/associations");

export const searchRecipe = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const searchQuery = validateSearch(req);
    const { page, limit, offset } = getPagination(req);
    const lowerQuery = searchQuery.toLowerCase();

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
          {
            cuisine: {
              [Op.like]: `%${searchQuery}%`,
            },
          },
          Sequelize.where(
            Sequelize.fn(
              "LOWER",
              Sequelize.cast(Sequelize.col("Recipe.ingredients"), "CHAR"),
            ),
            {
              [Op.like]: `%${lowerQuery}%`,
            },
          ),
        ],
      },
      include: [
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
      ],
      distinct: true,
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
      recipes: recipes.map((r: any) =>
        formatRecipeWithMeta(r, req.user?.userId),
      ),
    });
  },
);
