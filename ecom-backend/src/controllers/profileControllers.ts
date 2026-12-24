import type { Response } from "express";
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

    const { username, email, phoneNumber } = req.body;

    // Only allow these fields to be updated
    const allowedFields = ["username", "email", "phoneNumber"];

    const invalidFields = Object.keys(req.body).filter(
      (key) => !allowedFields.includes(key),
    );

    if (invalidFields.length > 0) {
      throw new ErrorHandler(400, "Invalid fields provided.");
    }

    // Check whether at least one field is provided
    if (Object.keys(req.body).length === 0) {
      throw new ErrorHandler(
        400,
        "Please provide at least one field to update.",
      );
    }

    const user = await User.findByPk(req.user.userId);

    if (!user) {
      throw new ErrorHandler(404, "User not found.");
    }

    // Update only the provided fields
    await user.update({
      ...(username !== undefined && { username }),
      ...(email !== undefined && { email }),
      ...(phoneNumber !== undefined && { phoneNumber }),
    });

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
