import express from "express";
const router = express.Router();

import { authMiddleware } from "../middleware/authMiddleware";
import {
  discoverCreators,
  followUser,
  getActivityFeed,
  getFollowers,
  getFollowing,
  getFollowStatus,
  unfollowUser,
} from "../controllers/socialControllers";

router.use(authMiddleware);

router.post("/follow/:userId", followUser);
router.delete("/follow/:userId", unfollowUser);
router.get("/status/:userId", getFollowStatus);
router.get("/users/:userId/profile", getFollowStatus);

router.get("/following", getFollowing);
router.get("/followers", getFollowers);
router.get("/users/:userId/following", getFollowing);
router.get("/users/:userId/followers", getFollowers);

router.get("/creators", discoverCreators);
router.get("/feed", getActivityFeed);

export default router;
