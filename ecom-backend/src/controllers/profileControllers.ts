import type { Response } from "express";
import { UniqueConstraintError } from "sequelize";
import { validateProfileUpdate } from "../helpers/validation";
import ErrorHandler from "../utils/errorHandler";
import { TryCatch } from "../middleware/errorMiddleware";
import { AuthRequest } from "../types/types";

const { User } = require("../models/associations");

export const getProfile = TryCatch(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new ErrorHandler(401, "Authentication required");
  }

  const user = await User.findByPk(req.user?.userId, {
    attributes: {
      exclude: ["password"],
    },
  });

  if (!user) {
    throw new ErrorHandler(404, "User not found.");
  }

  res.status(200).json({
    success: true,
    message: "Profile fetched successfully.",
    user,
  });
});

export const updateProfile = TryCatch(async (req: AuthRequest, res: Response) => {
    
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const updates = validateProfileUpdate(req);

    const user = await User.findByPk(req.user.userId);

    if (!user) {
      throw new ErrorHandler(404, "User not found.");
    }

    try {
      await user.update(updates);
    } catch (err) {
      if (err instanceof UniqueConstraintError) {
        throw new ErrorHandler(409, "Email or phone number is already in use.");
      }
      throw err;
    }

    // Return updated profile without password
    const updatedUser = await User.findByPk(req.user.userId, {
      attributes: {
        exclude: ["password"],
      },
    });

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: updatedUser,
    });
  },
);
