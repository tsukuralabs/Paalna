import type { Response } from "express";
import { Op, UniqueConstraintError } from "sequelize";
import { getPagination } from "../helpers/pagination";
import { validateIdParam } from "../helpers/validation";
import { TryCatch } from "../middleware/errorMiddleware";
import type { AuthRequest } from "../types/types";
import ErrorHandler from "../utils/errorHandler";

const sequelize = require("../config/db");
const {
  Recipe,
  Collection,
  CollectionRecipe,
} = require("../models/associations");

const requireUserId = (req: AuthRequest): number => {
  if (!req.user) {
    throw new ErrorHandler(401, "Authentication required.");
  }
  return req.user.userId;
};

const parseCollectionName = (rawName: unknown): string => {
  if (typeof rawName !== "string" || !rawName.trim()) {
    throw new ErrorHandler(400, "Collection name is required.");
  }
  return rawName.trim();
};

const parseOptionalRecipeId = (rawRecipeId: unknown): number | undefined => {
  if (rawRecipeId === undefined || rawRecipeId === null || rawRecipeId === "") {
    return undefined;
  }

  const recipeId =
    typeof rawRecipeId === "number"
      ? rawRecipeId
      : typeof rawRecipeId === "string" && /^\d+$/.test(rawRecipeId.trim())
        ? Number(rawRecipeId.trim())
        : NaN;

  if (!Number.isSafeInteger(recipeId) || recipeId <= 0) {
    throw new ErrorHandler(400, "Valid recipe ID is required.");
  }

  return recipeId;
};

const findOwnedCollection = async (
  collectionId: number,
  userId: number,
  action: string,
  includeRecipes = false,
) => {
  const options = includeRecipes
    ? {
        include: [
          {
            model: Recipe,
            as: "recipes",
            through: { attributes: [] },
          },
        ],
      }
    : undefined;

  const collection = await Collection.findByPk(collectionId, options);
  if (!collection) {
    throw new ErrorHandler(404, "Collection not found.");
  }

  if (collection.userId !== userId) {
    throw new ErrorHandler(
      403,
      `You are not authorized to ${action} this collection.`,
    );
  }

  return collection;
};

export const createCollection = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const userId = requireUserId(req);
    const collectionName = parseCollectionName(req.body?.collectionName);
    const recipeId = parseOptionalRecipeId(req.body?.recipeId);

    if (recipeId !== undefined) {
      const recipe = await Recipe.findByPk(recipeId);
      if (!recipe) {
        throw new ErrorHandler(404, "Recipe not found.");
      }
    }

    const existingCollection = await Collection.findOne({
      where: { userId, collectionName },
    });

    if (existingCollection) {
      throw new ErrorHandler(409, "Collection with this name already exists.");
    }

    try {
      if (recipeId === undefined) {
        const collection = await Collection.create({
          userId,
          collectionName,
        });

        return res.status(201).json({
          success: true,
          message: "Collection created successfully.",
          collection,
        });
      }

      const result = await sequelize.transaction(async (t: any) => {
        const collection = await Collection.create(
          { userId, collectionName },
          { transaction: t },
        );

        try {
          const collectionRecipe = await CollectionRecipe.create(
            {
              collectionId: collection.collectionId,
              recipeId,
            },
            { transaction: t },
          );

          return { collection, collectionRecipe };
        } catch (err) {
          if (err instanceof UniqueConstraintError) {
            throw new ErrorHandler(
              409,
              "Recipe is already in this collection.",
            );
          }
          throw err;
        }
      });

      return res.status(201).json({
        success: true,
        message: "Collection created successfully.",
        collection: result.collection,
        collectionRecipe: result.collectionRecipe,
      });
    } catch (err) {
      if (err instanceof UniqueConstraintError) {
        throw new ErrorHandler(
          409,
          "Collection with this name already exists.",
        );
      }
      throw err;
    }
  },
);

export const getMyCollections = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const userId = requireUserId(req);
    const { page, limit, offset } = getPagination(req);

    const { count, rows: collections } = await Collection.findAndCountAll({
      where: { userId },
      include: [
        {
          model: Recipe,
          as: "recipes",
          through: { attributes: [] },
        },
      ],
      distinct: true,
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      message: "Collections fetched successfully.",
      pagination: {
        totalCollections: count,
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        pageSize: limit,
      },
      collections,
    });
  },
);

export const getCollectionDetails = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const userId = requireUserId(req);
    const collectionId = validateIdParam(
      req.params.collectionId,
      "collection ID",
    );

    const collection = await findOwnedCollection(
      collectionId,
      userId,
      "view",
      true,
    );

    return res.status(200).json({
      success: true,
      message: "Collection fetched successfully.",
      collection,
    });
  },
);

export const updateCollection = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const userId = requireUserId(req);
    const collectionId = validateIdParam(
      req.params.collectionId,
      "collection ID",
    );

    const body = req.body ?? {};
    const keys = Object.keys(body);
    if (keys.length === 0) {
      throw new ErrorHandler(400, "Please provide collectionName to update.");
    }
    if (keys.some((key) => key !== "collectionName")) {
      throw new ErrorHandler(400, "Invalid fields provided.");
    }

    const collectionName = parseCollectionName(body.collectionName);
    const collection = await findOwnedCollection(collectionId, userId, "update");

    const duplicate = await Collection.findOne({
      where: {
        userId,
        collectionName,
        collectionId: { [Op.ne]: collectionId },
      },
    });

    if (duplicate) {
      throw new ErrorHandler(409, "Collection with this name already exists.");
    }

    try {
      await collection.update({ collectionName });

      return res.status(200).json({
        success: true,
        message: "Collection updated successfully.",
        collection,
      });
    } catch (err) {
      if (err instanceof UniqueConstraintError) {
        throw new ErrorHandler(
          409,
          "Collection with this name already exists.",
        );
      }
      throw err;
    }
  },
);

export const deleteCollection = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const userId = requireUserId(req);
    const collectionId = validateIdParam(
      req.params.collectionId,
      "collection ID",
    );

    const collection = await findOwnedCollection(collectionId, userId, "delete");
    await collection.destroy();

    return res.status(200).json({
      success: true,
      message: "Collection deleted successfully.",
    });
  },
);

export const addRecipeToCollection = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const userId = requireUserId(req);
    const collectionId = validateIdParam(
      req.params.collectionId,
      "collection ID",
    );
    const recipeId = validateIdParam(req.params.recipeId, "recipe ID");

    await findOwnedCollection(collectionId, userId, "modify");

    const recipe = await Recipe.findByPk(recipeId);
    if (!recipe) {
      throw new ErrorHandler(404, "Recipe not found.");
    }

    const existingEntry = await CollectionRecipe.findOne({
      where: { collectionId, recipeId },
    });

    if (existingEntry) {
      throw new ErrorHandler(409, "Recipe is already in this collection.");
    }

    try {
      const collectionRecipe = await CollectionRecipe.create({
        collectionId,
        recipeId,
      });

      return res.status(201).json({
        success: true,
        message: "Recipe added to collection successfully.",
        collectionRecipe,
      });
    } catch (err) {
      if (err instanceof UniqueConstraintError) {
        throw new ErrorHandler(409, "Recipe is already in this collection.");
      }
      throw err;
    }
  },
);

export const removeRecipeFromCollection = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const userId = requireUserId(req);
    const collectionId = validateIdParam(
      req.params.collectionId,
      "collection ID",
    );
    const recipeId = validateIdParam(req.params.recipeId, "recipe ID");

    await findOwnedCollection(collectionId, userId, "modify");

    const entry = await CollectionRecipe.findOne({
      where: { collectionId, recipeId },
    });

    if (!entry) {
      throw new ErrorHandler(404, "Recipe not found in this collection.");
    }

    await entry.destroy();

    return res.status(200).json({
      success: true,
      message: "Recipe removed from collection successfully.",
    });
  },
);
