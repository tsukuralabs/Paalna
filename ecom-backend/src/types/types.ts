import type { NextFunction, Request, Response } from "express";

export type ControllerType = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<void | Response<any, Record<string, any>>>;

export interface SignupBody {
  username: string;
  email: string;
  password: string;
  phoneNumber: string;
}

export interface LoginBody {
  email?: string;
  phoneNumber?: string;
  password: string;
}

export interface UserPayload {
  userId: number;
  email: string;
}

export interface AuthenticatedUser {
  userId: number;
  username: string;
  email: string;
  phoneNumber?: string | null;
  isLoggedIn: boolean;
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
}
