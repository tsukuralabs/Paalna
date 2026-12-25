import type { Request } from "express";
import validator from "validator";
import type { RecipeBody, SignupBody } from "../types/types";
import ErrorHandler from "../utils/errorHandler";

export const validateUser = (req: Request): void => {
  const { username, email, password, phoneNumber } = (req.body ??
    {}) as Partial<SignupBody>;

  if (
    !username ||
    typeof username !== "string" ||
    validator.isEmpty(username.trim())
  ) {
    throw new ErrorHandler(400, "Username is required");
  }

  if (!email || typeof email !== "string" || !validator.isEmail(email.trim())) {
    throw new ErrorHandler(400, "Valid email is required");
  }

  if (
    !password ||
    typeof password !== "string" ||
    !validator.isStrongPassword(password)
  ) {
    throw new ErrorHandler(
      400,
      "Password must be at least 8 characters long and include uppercase, lowercase, number, and symbol",
    );
  }

  if (
    !phoneNumber ||
    typeof phoneNumber !== "string" ||
    validator.isEmpty(phoneNumber.trim())
  ) {
    throw new ErrorHandler(400, "Phone number is required");
  }
};

export const VALID_DIETARY_PREFERENCES = [
  "Vegetarian",
  "Non-vegetarian",
  "Vegan",
  "Gluten-Free",
  "Dairy-Free",
  "Paleo",
  "Keto",
  "Other",
] as const;

export const validateRecipe = (req: Request): void => {
  const {
    recipeTitle,
    difficulty,
    servings,
    cuisine,
    ingredients,
    preparationTime,
    cookingTime,
    instructions,
    images,
    description,
    dietaryPreference,
  } = (req.body ?? {}) as Partial<RecipeBody>;

  if (
    !recipeTitle ||
    typeof recipeTitle !== "string" ||
    validator.isEmpty(recipeTitle.trim())
  ) {
    throw new ErrorHandler(400, "Recipe title is required");
  }

  if (!difficulty || !["Easy", "Medium", "Hard"].includes(difficulty)) {
    throw new ErrorHandler(400, "Valid recipe difficulty is required");
  }

  if (typeof servings !== "number" || !Number.isInteger(servings) || servings <= 0) {
    throw new ErrorHandler(400, "Servings must be a positive integer");
  }

  if (
    !cuisine ||
    typeof cuisine !== "string" ||
    validator.isEmpty(cuisine.trim())
  ) {
    throw new ErrorHandler(400, "Cuisine is required");
  }

  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    throw new ErrorHandler(400, "At least one ingredient is required");
  }

  if (
    typeof preparationTime !== "number" ||
    !Number.isInteger(preparationTime) ||
    preparationTime < 0
  ) {
    throw new ErrorHandler(400, "Valid preparation time is required");
  }

  if (typeof cookingTime !== "number" || !Number.isInteger(cookingTime) || cookingTime < 0) {
    throw new ErrorHandler(400, "Valid cooking time is required");
  }

  if (!Array.isArray(instructions) || instructions.length === 0) {
    throw new ErrorHandler(400, "At least one instruction is required");
  }

  if (
    images !== undefined &&
    (!Array.isArray(images) ||
      !images.every((image) => typeof image === "string"))
  ) {
    throw new ErrorHandler(400, "Images must be an array of strings");
  }

  if (description !== undefined && typeof description !== "string") {
    throw new ErrorHandler(400, "Description must be a string");
  }

  if (
    dietaryPreference !== undefined &&
    !VALID_DIETARY_PREFERENCES.includes(dietaryPreference)
  ) {
    throw new ErrorHandler(400, "Valid dietary preference is required");
  }
};

export const allowedEditRecipe = (req: Request) => {
  const allowedFields = [
    "recipeTitle",
    "difficulty",
    "servings",
    "cuisine",
    "ingredients",
    "preparationTime",
    "cookingTime",
    "instructions",
    "images",
    "description",
    "dietaryPreference",
  ];

  const updates = Object.keys(req.body ?? {});

  // check if field is allowed or map through each field -> it is exist or not
  const isValidField = updates.every((f) => allowedFields.includes(f));

  return isValidField;
};

export const validateRecipeUpdate = (updates: Partial<RecipeBody>): void => {
  if (
    "recipeTitle" in updates &&
    (typeof updates.recipeTitle !== "string" ||
      validator.isEmpty(updates.recipeTitle.trim()))
  ) {
    throw new ErrorHandler(400, "Recipe title is required");
  }

  if (
    "difficulty" in updates &&
    (!updates.difficulty ||
      !["Easy", "Medium", "Hard"].includes(updates.difficulty))
  ) {
    throw new ErrorHandler(400, "Valid recipe difficulty is required");
  }

  if (
    "servings" in updates &&
    (typeof updates.servings !== "number" ||
      !Number.isInteger(updates.servings) ||
      updates.servings <= 0)
  ) {
    throw new ErrorHandler(400, "Servings must be a positive integer");
  }

  if (
    "cuisine" in updates &&
    (typeof updates.cuisine !== "string" ||
      validator.isEmpty(updates.cuisine.trim()))
  ) {
    throw new ErrorHandler(400, "Cuisine is required");
  }

  if (
    "ingredients" in updates &&
    (!Array.isArray(updates.ingredients) || updates.ingredients.length === 0)
  ) {
    throw new ErrorHandler(400, "At least one ingredient is required");
  }

  if (
    "preparationTime" in updates &&
    (typeof updates.preparationTime !== "number" ||
      !Number.isInteger(updates.preparationTime) ||
      updates.preparationTime < 0)
  ) {
    throw new ErrorHandler(400, "Valid preparation time is required");
  }

  if (
    "cookingTime" in updates &&
    (typeof updates.cookingTime !== "number" ||
      !Number.isInteger(updates.cookingTime) ||
      updates.cookingTime < 0)
  ) {
    throw new ErrorHandler(400, "Valid cooking time is required");
  }

  if (
    "instructions" in updates &&
    (!Array.isArray(updates.instructions) || updates.instructions.length === 0)
  ) {
    throw new ErrorHandler(400, "At least one instruction is required");
  }

  if (
    "images" in updates &&
    (!Array.isArray(updates.images) ||
      !updates.images.every((image) => typeof image === "string"))
  ) {
    throw new ErrorHandler(400, "Images must be an array of strings");
  }

  if ("description" in updates && typeof updates.description !== "string") {
    throw new ErrorHandler(400, "Description must be a string");
  }

  if (
    "dietaryPreference" in updates &&
    (!updates.dietaryPreference ||
      !VALID_DIETARY_PREFERENCES.includes(updates.dietaryPreference))
  ) {
    throw new ErrorHandler(400, "Valid dietary preference is required");
  }
};


export const validateSearch = (req: Request): string => {
  const { q } = req.query;

  if (!q || typeof q !== "string" || validator.isEmpty(q.trim())) {
    throw new ErrorHandler(400, "Search query is required");
  }

  const searchQuery = q.trim();

  if (searchQuery.length < 2) {
    throw new ErrorHandler(
      400,
      "Search query must be at least 2 characters long",
    );
  }

  if (searchQuery.length > 100) {
    throw new ErrorHandler(
      400,
      "Search query cannot exceed 100 characters",
    );
  }

  return searchQuery;
};


export const validateFavorite = (req: Request): number => {
  const { recipeId } = req.params;

  if (
    typeof recipeId !== "string" ||
    !validator.isInt(recipeId, { min: 1 }) ||
    !Number.isSafeInteger(Number(recipeId))
  ) {
    throw new ErrorHandler(400, "Invalid recipe ID.");
  }

  return Number(recipeId);
};

export const validateProfileUpdate = (req: Request) => {
  const body = req.body ?? {};
  const allowedFields = ["username", "email", "phoneNumber"];
  const keys = Object.keys(body);

  const invalidFields = keys.filter((key) => !allowedFields.includes(key));
  if (invalidFields.length > 0) {
    throw new ErrorHandler(400, "Invalid fields provided.");
  }

  if (keys.length === 0) {
    throw new ErrorHandler(400, "Please provide at least one field to update.");
  }

  const updates: {
    username?: string;
    email?: string;
    phoneNumber?: string;
  } = {};

  if ("username" in body) {
    if (
      typeof body.username !== "string" ||
      validator.isEmpty(body.username.trim())
    ) {
      throw new ErrorHandler(400, "Username must be a non-empty string.");
    }
    updates.username = body.username.trim();
  }

  if ("email" in body) {
    if (
      typeof body.email !== "string" ||
      !validator.isEmail(body.email.trim())
    ) {
      throw new ErrorHandler(400, "Valid email is required.");
    }
    updates.email = body.email.trim().toLowerCase();
  }

  if ("phoneNumber" in body) {
    if (
      typeof body.phoneNumber !== "string" ||
      validator.isEmpty(body.phoneNumber.trim())
    ) {
      throw new ErrorHandler(400, "Phone number must be a non-empty string.");
    }
    updates.phoneNumber = body.phoneNumber.trim();
  }

  return updates;
};

export const validateIdParam = (
  value: string | string[] | undefined,
  label: string,
): number => {
  if (
    !value ||
    typeof value !== "string" ||
    !validator.isInt(value, { min: 1 })
  ) {
    throw new ErrorHandler(400, `Invalid ${label}.`);
  }

  return Number(value);
};

export const validateReviewInput = (req: Request) => {
  const { rating, comment } = req.body ?? {};

  if (
    typeof rating !== "number" ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5
  ) {
    throw new ErrorHandler(400, "Rating must be an integer between 1 and 5.");
  }

  if (comment !== undefined && typeof comment !== "string") {
    throw new ErrorHandler(400, "Comment must be a string.");
  }

  return {
    rating,
    comment: typeof comment === "string" ? comment.trim() : undefined,
  };
};

export const validateReviewUpdate = (req: Request) => {
  const body = req.body ?? {};
  const allowedFields = ["rating", "comment"];
  const keys = Object.keys(body);

  const invalidFields = keys.filter((key) => !allowedFields.includes(key));
  if (invalidFields.length > 0) {
    throw new ErrorHandler(400, "Invalid fields provided.");
  }

  if (keys.length === 0) {
    throw new ErrorHandler(400, "Please provide at least one field to update.");
  }

  const updates: { rating?: number; comment?: string | null } = {};

  if ("rating" in body) {
    if (
      typeof body.rating !== "number" ||
      !Number.isInteger(body.rating) ||
      body.rating < 1 ||
      body.rating > 5
    ) {
      throw new ErrorHandler(400, "Rating must be an integer between 1 and 5.");
    }
    updates.rating = body.rating;
  }

  if ("comment" in body) {
    if (body.comment !== null && typeof body.comment !== "string") {
      throw new ErrorHandler(400, "Comment must be a string.");
    }
    updates.comment =
      typeof body.comment === "string" ? body.comment.trim() : null;
  }

  return updates;
};
