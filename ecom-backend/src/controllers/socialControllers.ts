import type { Response } from "express";
import { Op, Sequelize, UniqueConstraintError } from "sequelize";
import { getPagination } from "../helpers/pagination";
import { validateIdParam } from "../helpers/validation";
import { TryCatch } from "../middleware/errorMiddleware";
import type { AuthRequest } from "../types/types";
import ErrorHandler from "../utils/errorHandler";
import { formatRecipeWithMeta } from "./recipeControllers";

const {
  User,
  Recipe,
  Review,
  Favorite,
  Follow,
} = require("../models/associations");

const requireUserId = (req: AuthRequest): number => {
  if (!req.user) {
    throw new ErrorHandler(401, "Authentication required.");
  }
  return req.user.userId;
};

const ensureActiveUser = async (userId: number) => {
  const user = await User.findByPk(userId, {
    attributes: ["userId", "username", "isBan", "createdAt"],
  });
  if (!user || user.isBan) {
    throw new ErrorHandler(404, "User not found.");
  }
  return user;
};

const buildUserStatsMap = async (
  userIds: number[],
  currentUserId: number,
): Promise<{
  recipesCountMap: Map<number, number>;
  followersCountMap: Map<number, number>;
  followingSet: Set<number>;
}> => {
  if (userIds.length === 0) {
    return {
      recipesCountMap: new Map(),
      followersCountMap: new Map(),
      followingSet: new Set(),
    };
  }

  const [recipeCounts, followerCounts, myFollows] = await Promise.all([
    Recipe.findAll({
      where: { userId: { [Op.in]: userIds } },
      attributes: [
        "userId",
        [Sequelize.fn("COUNT", Sequelize.col("recipeId")), "count"],
      ],
      group: ["userId"],
      raw: true,
    }),
    Follow.findAll({
      where: { followingId: { [Op.in]: userIds } },
      attributes: [
        "followingId",
        [Sequelize.fn("COUNT", Sequelize.col("followId")), "count"],
      ],
      group: ["followingId"],
      raw: true,
    }),
    Follow.findAll({
      where: {
        followerId: currentUserId,
        followingId: { [Op.in]: userIds },
      },
      attributes: ["followingId"],
      raw: true,
    }),
  ]);

  const recipesCountMap = new Map<number, number>(
    recipeCounts.map((row: any) => [Number(row.userId), Number(row.count)]),
  );
  const followersCountMap = new Map<number, number>(
    followerCounts.map((row: any) => [
      Number(row.followingId),
      Number(row.count),
    ]),
  );
  const followingSet = new Set<number>(
    myFollows.map((row: any) => Number(row.followingId)),
  );

  return { recipesCountMap, followersCountMap, followingSet };
};

const formatUserSummary = (
  user: any,
  stats: Awaited<ReturnType<typeof buildUserStatsMap>>,
  extra?: Record<string, unknown>,
) => {
  const uid = Number(user.userId);
  return {
    userId: uid,
    username: user.username,
    createdAt: user.createdAt,
    recipesCount: stats.recipesCountMap.get(uid) ?? 0,
    followersCount: stats.followersCountMap.get(uid) ?? 0,
    isFollowing: stats.followingSet.has(uid),
    ...extra,
  };
};

export const followUser = TryCatch(async (req: AuthRequest, res: Response) => {
  const followerId = requireUserId(req);
  const followingId = validateIdParam(req.params.userId, "user ID");

  if (followerId === followingId) {
    throw new ErrorHandler(400, "You cannot follow yourself.");
  }

  const targetUser = await ensureActiveUser(followingId);

  const existing = await Follow.findOne({
    where: { followerId, followingId },
  });

  if (existing) {
    throw new ErrorHandler(409, "You are already following this user.");
  }

  try {
    const follow = await Follow.create({ followerId, followingId });
    const followersCount = await Follow.count({ where: { followingId } });

    return res.status(201).json({
      success: true,
      message: `You are now following ${targetUser.username}.`,
      follow,
      isFollowing: true,
      followersCount,
    });
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      throw new ErrorHandler(409, "You are already following this user.");
    }
    throw err;
  }
});

export const unfollowUser = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const followerId = requireUserId(req);
    const followingId = validateIdParam(req.params.userId, "user ID");

    if (followerId === followingId) {
      throw new ErrorHandler(400, "You cannot unfollow yourself.");
    }

    const deleted = await Follow.destroy({
      where: { followerId, followingId },
    });

    if (deleted === 0) {
      throw new ErrorHandler(404, "You are not following this user.");
    }

    const followersCount = await Follow.count({ where: { followingId } });

    return res.status(200).json({
      success: true,
      message: "Unfollowed user successfully.",
      isFollowing: false,
      followersCount,
    });
  },
);

export const getFollowStatus = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const currentUserId = requireUserId(req);
    const targetUserId = validateIdParam(req.params.userId, "user ID");

    const targetUser = await ensureActiveUser(targetUserId);

    const [followRecord, followersCount, followingCount, recipesCount] =
      await Promise.all([
        currentUserId === targetUserId
          ? Promise.resolve(null)
          : Follow.findOne({
              where: { followerId: currentUserId, followingId: targetUserId },
            }),
        Follow.count({ where: { followingId: targetUserId } }),
        Follow.count({ where: { followerId: targetUserId } }),
        Recipe.count({ where: { userId: targetUserId } }),
      ]);

    return res.status(200).json({
      success: true,
      message: "Follow status fetched successfully.",
      user: {
        userId: Number(targetUser.userId),
        username: targetUser.username,
        createdAt: targetUser.createdAt,
        recipesCount,
        followersCount,
        followingCount,
      },
      isFollowing: Boolean(followRecord),
      followersCount,
      followingCount,
    });
  },
);

export const getFollowing = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const currentUserId = requireUserId(req);
    const targetUserId = req.params.userId
      ? validateIdParam(req.params.userId, "user ID")
      : currentUserId;

    if (targetUserId !== currentUserId) {
      await ensureActiveUser(targetUserId);
    }

    const { page, limit, offset } = getPagination(req);

    const { count, rows } = await Follow.findAndCountAll({
      where: { followerId: targetUserId },
      include: [
        {
          model: User,
          as: "followingUser",
          attributes: ["userId", "username", "createdAt"],
          where: { isBan: false },
          required: true,
        },
      ],
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });

    const users = rows.map((row: any) => row.followingUser).filter(Boolean);
    const stats = await buildUserStatsMap(
      users.map((u: any) => Number(u.userId)),
      currentUserId,
    );

    const following = rows
      .filter((row: any) => row.followingUser)
      .map((row: any) =>
        formatUserSummary(row.followingUser, stats, {
          followedAt: row.createdAt,
        }),
      );

    return res.status(200).json({
      success: true,
      message: "Following users fetched successfully.",
      pagination: {
        totalFollowing: count,
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        pageSize: limit,
      },
      following,
    });
  },
);

export const getFollowers = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const currentUserId = requireUserId(req);
    const targetUserId = req.params.userId
      ? validateIdParam(req.params.userId, "user ID")
      : currentUserId;

    if (targetUserId !== currentUserId) {
      await ensureActiveUser(targetUserId);
    }

    const { page, limit, offset } = getPagination(req);

    const { count, rows } = await Follow.findAndCountAll({
      where: { followingId: targetUserId },
      include: [
        {
          model: User,
          as: "follower",
          attributes: ["userId", "username", "createdAt"],
          where: { isBan: false },
          required: true,
        },
      ],
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });

    const users = rows.map((row: any) => row.follower).filter(Boolean);
    const stats = await buildUserStatsMap(
      users.map((u: any) => Number(u.userId)),
      currentUserId,
    );

    const followers = rows
      .filter((row: any) => row.follower)
      .map((row: any) =>
        formatUserSummary(row.follower, stats, {
          followedAt: row.createdAt,
        }),
      );

    return res.status(200).json({
      success: true,
      message: "Followers fetched successfully.",
      pagination: {
        totalFollowers: count,
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        pageSize: limit,
      },
      followers,
    });
  },
);

export const discoverCreators = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const currentUserId = requireUserId(req);
    const { page, limit, offset } = getPagination(req);
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";

    const where: Record<string | symbol, unknown> = {
      userId: { [Op.ne]: currentUserId },
      isBan: false,
    };

    if (q) {
      where.username = { [Op.like]: `%${q}%` };
    }

    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: ["userId", "username", "createdAt"],
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });

    const stats = await buildUserStatsMap(
      rows.map((u: any) => Number(u.userId)),
      currentUserId,
    );

    const creators = rows.map((u: any) => formatUserSummary(u, stats));

    return res.status(200).json({
      success: true,
      message: "Creators fetched successfully.",
      pagination: {
        totalCreators: count,
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        pageSize: limit,
      },
      creators,
    });
  },
);

export const getActivityFeed = TryCatch(
  async (req: AuthRequest, res: Response) => {
    const currentUserId = requireUserId(req);
    const { page, limit, offset } = getPagination(req);

    const rawType =
      typeof req.query.type === "string"
        ? req.query.type.trim().toLowerCase()
        : "all";

    if (!["all", "recipes", "reviews"].includes(rawType)) {
      throw new ErrorHandler(
        400,
        "Invalid feed type. Use 'all', 'recipes', or 'reviews'.",
      );
    }

    const followRows = await Follow.findAll({
      where: { followerId: currentUserId },
      include: [
        {
          model: User,
          as: "followingUser",
          attributes: ["userId"],
          where: { isBan: false },
          required: true,
        },
      ],
      attributes: ["followingId"],
    });

    const followingIds: number[] = followRows.map((row: any) =>
      Number(row.followingId),
    );

    if (followingIds.length === 0) {
      return res.status(200).json({
        success: true,
        message: "Activity feed fetched successfully.",
        followingCount: 0,
        pagination: {
          totalActivities: 0,
          currentPage: page,
          totalPages: 0,
          pageSize: limit,
        },
        activities: [],
      });
    }

    const includeRecipes = rawType === "all" || rawType === "recipes";
    const includeReviews = rawType === "all" || rawType === "reviews";
    const fetchWindow = offset + limit;

    const [recipeCount, reviewCount, recipeRows, reviewRows] = await Promise.all([
      includeRecipes
        ? Recipe.count({ where: { userId: { [Op.in]: followingIds } } })
        : Promise.resolve(0),
      includeReviews
        ? Review.count({ where: { userId: { [Op.in]: followingIds } } })
        : Promise.resolve(0),
      includeRecipes
        ? Recipe.findAll({
            where: { userId: { [Op.in]: followingIds } },
            include: [
              {
                model: User,
                as: "author",
                attributes: ["userId", "username"],
              },
              {
                model: Review,
                as: "reviews",
                attributes: ["rating"],
              },
              {
                model: Favorite,
                as: "favorites",
                attributes: ["userId"],
              },
            ],
            order: [["createdAt", "DESC"]],
            limit: fetchWindow,
          })
        : Promise.resolve([]),
      includeReviews
        ? Review.findAll({
            where: { userId: { [Op.in]: followingIds } },
            include: [
              {
                model: User,
                as: "user",
                attributes: ["userId", "username"],
              },
              {
                model: Recipe,
                as: "recipe",
                required: true,
                include: [
                  {
                    model: User,
                    as: "author",
                    attributes: ["userId", "username"],
                  },
                  {
                    model: Review,
                    as: "reviews",
                    attributes: ["rating"],
                  },
                  {
                    model: Favorite,
                    as: "favorites",
                    attributes: ["userId"],
                  },
                ],
              },
            ],
            order: [["createdAt", "DESC"]],
            limit: fetchWindow,
          })
        : Promise.resolve([]),
    ]);

    const recipeActivities = recipeRows.map((recipeInstance: any) => {
      const formattedRecipe = formatRecipeWithMeta(
        recipeInstance,
        currentUserId,
      );
      return {
        id: `recipe-${formattedRecipe.recipeId}`,
        type: "recipe" as const,
        createdAt: formattedRecipe.createdAt,
        actor: formattedRecipe.user ?? {
          userId: formattedRecipe.userId,
          username: `Chef #${formattedRecipe.userId}`,
        },
        recipe: formattedRecipe,
      };
    });

    const reviewActivities = reviewRows.map((reviewInstance: any) => {
      const raw =
        typeof reviewInstance.toJSON === "function"
          ? reviewInstance.toJSON()
          : reviewInstance;
      const formattedRecipe = raw.recipe
        ? formatRecipeWithMeta(raw.recipe, currentUserId)
        : null;

      return {
        id: `review-${raw.reviewId}`,
        type: "review" as const,
        createdAt: raw.createdAt,
        actor: raw.user ?? {
          userId: raw.userId,
          username: `Chef #${raw.userId}`,
        },
        review: {
          reviewId: raw.reviewId,
          rating: raw.rating,
          comment: raw.comment,
          createdAt: raw.createdAt,
          updatedAt: raw.updatedAt,
        },
        recipe: formattedRecipe,
      };
    });

    const merged = [...recipeActivities, ...reviewActivities].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    const totalActivities = Number(recipeCount) + Number(reviewCount);
    const activities = merged.slice(offset, offset + limit);

    return res.status(200).json({
      success: true,
      message: "Activity feed fetched successfully.",
      followingCount: followingIds.length,
      pagination: {
        totalActivities,
        currentPage: page,
        totalPages: Math.ceil(totalActivities / limit),
        pageSize: limit,
      },
      activities,
    });
  },
);
