import type { NextFunction, Response } from "express";
import type { AuthRequest } from "../types/types";

export const adminMiddleware = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  if (!req.user?.isAdmin) {
    return res.status(403).json({
      success: false,
      message: "Forbidden. Admin access required.",
    });
  }

  return next();
};
