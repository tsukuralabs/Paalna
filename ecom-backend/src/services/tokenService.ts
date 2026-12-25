import jwt from "jsonwebtoken";
import type { UserPayload } from "../types/types";
import ErrorHandler from "../utils/errorHandler";

export const generateJwtToken = (payload: UserPayload): string => {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new ErrorHandler(500, "JWT_SECRET is not configured.");
  }

  return jwt.sign(payload, secret, { expiresIn: "7d" });
};
