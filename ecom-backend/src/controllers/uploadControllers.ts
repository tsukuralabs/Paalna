import crypto from "node:crypto";
import path from "node:path";
import type { Response } from "express";
import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getS3BucketName, getS3Client } from "../config/s3";
import { TryCatch } from "../middleware/errorMiddleware";
import type { AuthRequest } from "../types/types";
import ErrorHandler from "../utils/errorHandler";

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const UPLOAD_EXPIRES_IN_SECONDS = 300;
const DOWNLOAD_EXPIRES_IN_SECONDS = 3600;

const sanitizeFileName = (rawName: string): string => {
  const baseName = path.basename(rawName).trim().toLowerCase();
  const cleaned = baseName.replace(/[^a-z0-9._-]/g, "-").replace(/-+/g, "-");
  return cleaned || "image.jpg";
};

export const generateUploadPresignedUrl = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const { fileName, contentType } = (req.body ?? {}) as {
      fileName?: unknown;
      contentType?: unknown;
    };

    if (typeof fileName !== "string" || !fileName.trim()) {
      throw new ErrorHandler(400, "fileName is required.");
    }

    if (typeof contentType !== "string" || !contentType.trim()) {
      throw new ErrorHandler(400, "contentType is required.");
    }

    const normalizedContentType = contentType.trim().toLowerCase();
    if (!ALLOWED_IMAGE_MIME_TYPES.has(normalizedContentType)) {
      throw new ErrorHandler(
        400,
        "Unsupported image contentType. Allowed types: jpeg, jpg, png, webp, gif, avif.",
      );
    }

    const bucket = getS3BucketName();
    const s3Client = getS3Client();

    const safeName = sanitizeFileName(fileName);
    const uniqueId = crypto.randomUUID().slice(0, 8);
    const key = `recipes/${req.user.userId}/${Date.now()}-${uniqueId}-${safeName}`;

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: normalizedContentType,
    });

    const uploadUrl = await getSignedUrl(s3Client, command, {
      expiresIn: UPLOAD_EXPIRES_IN_SECONDS,
    });

    return res.status(200).json({
      success: true,
      message: "Pre-signed upload URL generated successfully.",
      uploadUrl,
      key,
      expiresIn: UPLOAD_EXPIRES_IN_SECONDS,
    });
  },
);

export const generateDownloadPresignedUrl = TryCatch(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new ErrorHandler(401, "Authentication required.");
    }

    const rawKey = req.query.key;
    if (typeof rawKey !== "string" || !rawKey.trim()) {
      throw new ErrorHandler(400, "key query parameter is required.");
    }

    const cleanKey = rawKey.trim().replace(/^\/+/, "");
    if (
      cleanKey.includes("..") ||
      !cleanKey.startsWith("recipes/")
    ) {
      throw new ErrorHandler(400, "Invalid S3 object key.");
    }

    const bucket = getS3BucketName();
    const s3Client = getS3Client();

    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: cleanKey,
    });

    const downloadUrl = await getSignedUrl(s3Client, command, {
      expiresIn: DOWNLOAD_EXPIRES_IN_SECONDS,
    });

    return res.status(200).json({
      success: true,
      message: "Pre-signed download URL generated successfully.",
      downloadUrl,
      key: cleanKey,
      expiresIn: DOWNLOAD_EXPIRES_IN_SECONDS,
    });
  },
);
