import type { NextFunction, Request, Response } from "express";

export type ControllerType = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<void | Response<any, Record<string, any>>>;

//* Auth Types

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
  isAdmin: boolean;
  isBan: boolean;
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
}

//* Recipe Types

export interface RecipeIngredient {
    name: string;
    quantity: string;
}

export interface RecipeInstruction {
    step: number;
    description: string;
}

export type RecipeDifficulty = "Easy" | "Medium" | "Hard";

export interface RecipeBody {
    recipeTitle: string;
    difficulty: RecipeDifficulty;
    servings: number;
    cuisine: string;
    ingredients: RecipeIngredient[];
    preparationTime: number;
    cookingTime: number;
    instructions: RecipeInstruction[];
    images?: string[];
    description?: string;
}