import type { Response } from "express";
import { TryCatch } from "../middleware/errorMiddleware";
import ErrorHandler from "../utils/errorHandler";
import { getPagination } from "../helpers/pagination";
import { validateIdParam } from "../helpers/validation";
import type { AuthRequest } from "../types/types";

const { User, Recipe, Review, Favorite } = require("../models/associations");

export const getDashboardStats = TryCatch(
  async (_req: AuthRequest, res: Response) => {
    const [
      totalUsers,
      bannedUsers,
      pendingUsers,
      totalRecipes,
      totalReviews,
      totalFavorites,
    ] = await Promise.all([
      User.count(),
      User.count({ where: { isBan: true } }),
      User.count({ where: { isApproved: false } }),
      Recipe.count(),
      Review.count(),
      Favorite.count(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Dashboard statistics fetched successfully.",
      stats: {
        totalUsers,
        activeUsers: totalUsers - bannedUsers,
        bannedUsers,
        pendingUsers,
        totalRecipes,
        totalReviews,
        totalFavorites,
      },
    });
  },
);

export const getAllUsers = TryCatch(async (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);

  const { count, rows: users } = await User.findAndCountAll({
    attributes: { exclude: ["password"] },
    limit,
    offset,
    order: [["createdAt", "DESC"]],
  });

  return res.status(200).json({
    success: true,
    message: "Users fetched successfully.",
    pagination: {
      totalUsers: count,
      currentPage: page,
      totalPages: Math.ceil(count / limit),
      pageSize: limit,
    },
    users,
  });
});

export const getUserDetails = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const userId = validateIdParam(req.params.userId, "user ID");

    const user = await User.findByPk(userId, {
      attributes: { exclude: ["password"] },
      include: [
        {
          model: Recipe,
          as: "recipes",
          order: [["createdAt", "DESC"]],
        },
      ],
    });

    if (!user) {
      throw new ErrorHandler(404, "User not found.");
    }

    return res.status(200).json({
      success: true,
      message: "User details fetched successfully.",
      user,
    });
  },
);

export const getAllRecipesAdmin = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const { page, limit, offset } = getPagination(req);

    const { count, rows: recipes } = await Recipe.findAndCountAll({
      include: [
        {
          model: User,
          as: "author",
          attributes: ["userId", "username", "email"],
        },
      ],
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

export const getRecipeDetailsAdmin = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const recipeId = validateIdParam(req.params.recipeId, "recipe ID");

    const recipe = await Recipe.findByPk(recipeId, {
      include: [
        {
          model: User,
          as: "author",
          attributes: ["userId", "username", "email"],
        },
        {
          model: Review,
          as: "reviews",
          include: [
            {
              model: User,
              as: "user",
              attributes: ["userId", "username", "email"],
            },
          ],
        },
      ],
    });

    if (!recipe) {
      throw new ErrorHandler(404, "Recipe not found.");
    }

    return res.status(200).json({
      success: true,
      message: "Recipe details fetched successfully.",
      recipe,
    });
  },
);

export const banUser = TryCatch(async (req: AuthRequest, res: Response) => {
  const userId = validateIdParam(req.params.userId, "user ID");

  if (req.user?.userId === userId) {
    throw new ErrorHandler(400, "You cannot ban your own account.");
  }

  const user = await User.findByPk(userId, {
    attributes: { exclude: ["password"] },
  });

  if (!user) {
    throw new ErrorHandler(404, "User not found.");
  }

  if (user.isBan) {
    throw new ErrorHandler(400, "User is already banned.");
  }

  await user.update({ isBan: true, isLoggedIn: false });

  return res.status(200).json({
    success: true,
    message: "User banned successfully.",
    user,
  });
});

export const unbanUser = TryCatch(async (req: AuthRequest, res: Response) => {
  const userId = validateIdParam(req.params.userId, "user ID");

  const user = await User.findByPk(userId, {
    attributes: { exclude: ["password"] },
  });

  if (!user) {
    throw new ErrorHandler(404, "User not found.");
  }

  if (!user.isBan) {
    throw new ErrorHandler(400, "User is not banned.");
  }

  await user.update({ isBan: false });

  return res.status(200).json({
    success: true,
    message: "User unbanned successfully.",
    user,
  });
});

export const approveUser = TryCatch(async (req: AuthRequest, res: Response) => {
  const userId = validateIdParam(req.params.userId, "user ID");

  const user = await User.findByPk(userId, {
    attributes: { exclude: ["password"] },
  });

  if (!user) {
    throw new ErrorHandler(404, "User not found.");
  }

  await user.update({ isApproved: true, isBan: false });

  return res.status(200).json({
    success: true,
    message: "User approved successfully.",
    user,
  });
});

export const unapproveUser = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const userId = validateIdParam(req.params.userId, "user ID");

    if (req.user?.userId === userId) {
      throw new ErrorHandler(400, "You cannot unapprove your own account.");
    }

    const user = await User.findByPk(userId, {
      attributes: { exclude: ["password"] },
    });

    if (!user) {
      throw new ErrorHandler(404, "User not found.");
    }

    if (user.isAdmin) {
      throw new ErrorHandler(400, "Cannot unapprove an administrator account.");
    }

    await user.update({ isApproved: false, isLoggedIn: false });

    return res.status(200).json({
      success: true,
      message: "User approval revoked successfully.",
      user,
    });
  },
);

export const deleteRecipeAdmin = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const recipeId = validateIdParam(req.params.recipeId, "recipe ID");

    const recipe = await Recipe.findByPk(recipeId);

    if (!recipe) {
      throw new ErrorHandler(404, "Recipe not found.");
    }

    await recipe.destroy();

    return res.status(200).json({
      success: true,
      message: "Recipe removed successfully.",
    });
  },
);

export const deleteReviewAdmin = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const reviewId = validateIdParam(req.params.reviewId, "review ID");

    const review = await Review.findByPk(reviewId);

    if (!review) {
      throw new ErrorHandler(404, "Review not found.");
    }

    await review.destroy();

    return res.status(200).json({
      success: true,
      message: "Review removed successfully.",
    });
  },
);
