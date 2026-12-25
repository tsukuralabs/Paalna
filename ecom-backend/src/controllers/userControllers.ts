import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import { Op, type Transaction } from "sequelize";
import { getPagination } from "../helpers/pagination";
import { validateUser } from "../helpers/validation";
import { generateJwtToken } from "../services/tokenService";
import type { AuthRequest, LoginBody, SignupBody } from "../types/types";
import ErrorHandler from "../utils/errorHandler";
import { TryCatch } from "../middleware/errorMiddleware";
import { formatRecipeWithMeta } from "./recipeControllers";

const { Recipe, User, Favorite, Review } = require("../models/associations");

const sequelize = require("../config/db");

export const signup = async (req: Request, res: Response) => {
  try {
    validateUser(req);

    const { username, email, phoneNumber, password } = req.body as SignupBody;

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhoneNumber = phoneNumber.trim();

    const existingUser = await User.findOne({
      where: {
        [Op.or]: [
          { email: normalizedEmail },
          { phoneNumber: normalizedPhoneNumber },
        ],
      },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User with this email or phone number already exists.",
      });
    }

    // Hash the password using bcrypt + salt rounds
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user inside a database transaction
    const newUser = await sequelize.transaction(
      async (transaction: Transaction) => {
        const user = await User.create(
          {
            username: username.trim(),
            email: normalizedEmail,
            phoneNumber: normalizedPhoneNumber,
            password: hashedPassword,
          },
          { transaction },
        );

        return user;
      },
    );

    // Generate a JWT token after successful commit
    const token = generateJwtToken({
      userId: newUser.userId,
      email: newUser.email,
    });

    return res.status(201).json({
      success: true,
      message: "User registered successfully.",
      token,
      user: {
        userId: newUser.userId,
        username: newUser.username,
        email: newUser.email,
        phoneNumber: newUser.phoneNumber,
      },
    });
  } catch (err) {
    if (err instanceof ErrorHandler) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }

    console.log("Signup Error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error during signup.",
    });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, phoneNumber, password } = (req.body ??
      {}) as Partial<LoginBody>;

    if (!password) {
      return res.status(400).json({
        message:
          email || phoneNumber
            ? "Password is required."
            : "Email or phone number and password are required.",
      });
    }

    if (typeof password !== "string") {
      return res.status(400).json({
        message: "Password must be a string.",
      });
    }

    if (email !== undefined && email !== null && typeof email !== "string") {
      return res.status(400).json({
        message: "Email must be a string.",
      });
    }

    if (
      phoneNumber !== undefined &&
      phoneNumber !== null &&
      typeof phoneNumber !== "string"
    ) {
      return res.status(400).json({
        message: "Phone number must be a string.",
      });
    }

    const normalizedEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";
    const normalizedPhoneNumber =
      typeof phoneNumber === "string" ? phoneNumber.trim() : "";

    if (!normalizedEmail && !normalizedPhoneNumber) {
      return res.status(400).json({
        message: "Email or phone number is required.",
      });
    }

    const whereClause =
      normalizedEmail && normalizedPhoneNumber
        ? { email: normalizedEmail, phoneNumber: normalizedPhoneNumber }
        : normalizedEmail
          ? { email: normalizedEmail }
          : { phoneNumber: normalizedPhoneNumber };

    const user = await User.findOne({
      where: whereClause,
    });

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (user.isBan) {
      return res.status(403).json({
        message: "Your account has been banned.",
      });
    }

    if (user.isApproved === false) {
      return res.status(403).json({
        message: "Your account is pending admin approval.",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    const token = generateJwtToken({
      userId: user.userId,
      email: user.email,
    });

    return res.status(200).json({
      message: "Login successful",
      token,
    });
  } catch (err) {
    console.log("Login Error:", err);

    return res.status(500).json({
      message: "Internal server error during login.",
    });
  }
};

export const getUserRecipe = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const { userId } = req.params;

    if (!userId || !Number.isInteger(Number(userId)) || Number(userId) <= 0) {
      throw new ErrorHandler(400, "Invalid user ID.");
    }

    const { page, limit, offset } = getPagination(req);

    const { count, rows: recipes } = await Recipe.findAndCountAll({
      where: {
        userId: Number(userId),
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
      message: "User recipes fetched successfully.",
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

export const getUserFavorite = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const { userId } = req.params;

    // Validate user ID
    if (!userId || !Number.isInteger(Number(userId)) || Number(userId) <= 0) {
      throw new ErrorHandler(400, "Invalid user ID.");
    }

    const parsedUserId = Number(userId);

    // Check whether user exists
    const user = await User.findByPk(parsedUserId);

    if (!user) {
      throw new ErrorHandler(404, "User not found.");
    }

    const { page, limit, offset } = getPagination(req);

    // Fetch user's favorite recipes
    const { count, rows: favorites } = await Favorite.findAndCountAll({
      where: {
        userId: parsedUserId,
      },
      include: [
        {
          model: Recipe,
          as: "Recipe",
          required: true,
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
        },
      ],
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });

    const recipes = favorites.map((favorite: any) =>
      formatRecipeWithMeta(favorite.Recipe, req.user?.userId),
    );

    return res.status(200).json({
      success: true,
      message: "User favorites fetched successfully.",
      pagination: {
        totalFavorites: count,
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        pageSize: limit,
      },
      favorites: recipes,
    });

  },
);
