import type { Request } from "express";
import ErrorHandler from "../utils/errorHandler";

export const getPagination = (req: Request) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;

  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limit) ||
    page <= 0 ||
    limit <= 0 ||
    limit > 100
  ) {
    throw new ErrorHandler(400, "Invalid pagination parameters.");
  }

  return { page, limit, offset: (page - 1) * limit };
};
