import { Response } from "express";
import { UniqueConstraintError } from "sequelize";
import { TryCatch } from "../middleware/errorMiddleware";
import { AuthRequest } from "../types/types";
import ErrorHandler from "../utils/errorHandler";
import { getPagination } from "../helpers/pagination";
import {
  validateIdParam,
  validateReviewInput,
  validateReviewUpdate,
} from "../helpers/validation";

const { Recipe, Review, User } = require("../models/associations");

export const createReview = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const recipeId = validateIdParam(req.params.recipeId, "recipe ID");
    const userId = req.user.userId;
    const { rating, comment } = validateReviewInput(req);

    const recipe = await Recipe.findByPk(recipeId);
    if (!recipe) {
      throw new ErrorHandler(404, "Recipe not found.");
    }

    const existingReview = await Review.findOne({
      where: { userId, recipeId },
    });

    if (existingReview) {
      throw new ErrorHandler(409, "You have already reviewed this recipe.");
    }

    try {
      const review = await Review.create({
        userId,
        recipeId,
        rating,
        comment,
      });

      return res.status(201).json({
        success: true,
        message: "Review submitted successfully.",
        review,
      });
    } catch (err) {
      if (err instanceof UniqueConstraintError) {
        throw new ErrorHandler(409, "You have already reviewed this recipe.");
      }

      throw err;
    }
  },
);

export const getRecipeReviews = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const recipeId = validateIdParam(req.params.recipeId, "recipe ID");

    const recipe = await Recipe.findByPk(recipeId);
    if (!recipe) {
      throw new ErrorHandler(404, "Recipe not found.");
    }

    const { page, limit, offset } = getPagination(req);

    const { count, rows: reviews } = await Review.findAndCountAll({
      where: { recipeId },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["userId", "username"],
        },
      ],
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      message: "Reviews fetched successfully.",
      pagination: {
        totalReviews: count,
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        pageSize: limit,
      },
      reviews,
    });
  },
);

export const updateReview = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const reviewId = validateIdParam(req.params.reviewId, "review ID");
    const updates = validateReviewUpdate(req);

    const review = await Review.findByPk(reviewId);
    if (!review) {
      throw new ErrorHandler(404, "Review not found.");
    }

    if (review.userId !== req.user.userId) {
      throw new ErrorHandler(403, "You are not authorized to update this review.");
    }

    await review.update(updates);

    return res.status(200).json({
      success: true,
      message: "Review updated successfully.",
      review,
    });
  },
);

export const deleteReview = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const reviewId = validateIdParam(req.params.reviewId, "review ID");

    const review = await Review.findByPk(reviewId);
    if (!review) {
      throw new ErrorHandler(404, "Review not found.");
    }

    if (review.userId !== req.user.userId) {
      throw new ErrorHandler(403, "You are not authorized to delete this review.");
    }

    await review.destroy();

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully.",
    });
  },
);
