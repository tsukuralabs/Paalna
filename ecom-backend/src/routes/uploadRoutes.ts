import express from "express";
const router = express.Router();

import { authMiddleware } from "../middleware/authMiddleware";
import {
  generateDownloadPresignedUrl,
  generateUploadPresignedUrl,
} from "../controllers/uploadControllers";

router.post("/presigned-url", authMiddleware, generateUploadPresignedUrl);
router.get(
  "/presigned-download-url",
  authMiddleware,
  generateDownloadPresignedUrl,
);

export default router;
