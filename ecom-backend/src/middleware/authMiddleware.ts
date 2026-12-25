const jwt = require("jsonwebtoken");
import type { NextFunction, Response } from "express";
const User = require("../models/userModels");
import type { AuthRequest, UserPayload } from "../types/types";

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is required.",
      });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is required.",
      });
    }

    const secret = process.env.JWT_SECRET?.trim();
    if (!secret) {
      return res.status(500).json({
        success: false,
        message: "JWT_SECRET is not configured.",
      });
    }

    const decoded = jwt.verify(token, secret) as UserPayload;

    const user = await User.findByPk(decoded.userId, {
      attributes: { exclude: ["password"] },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.isBan) {
      return res.status(403).json({
        success: false,
        message: "Your account has been banned.",
      });
    }

    if (user.isApproved === false) {
      return res.status(403).json({
        success: false,
        message: "Your account is pending admin approval.",
      });
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return res.status(401).json({
        success: false,
        message: "Token has expired.",
      });
    }

    if (err instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        success: false,
        message: "Invalid token.",
      });
    }

    console.log("Auth Middleware Error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error during authentication.",
    });
  }
};

