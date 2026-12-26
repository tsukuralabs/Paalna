import { S3Client } from "@aws-sdk/client-s3";
import ErrorHandler from "../utils/errorHandler";

let cachedClient: S3Client | null = null;
let cachedRegion: string | null = null;

const isPlaceholderCredential = (value?: string): boolean => {
  if (!value) return true;
  const trimmed = value.trim();
  return !trimmed || trimmed.startsWith("your_");
};

export const getS3BucketName = (): string => {
  const bucket = (
    process.env.AWS_S3_BUCKET ||
    process.env.S3_BUCKET_NAME ||
    process.env.AWS_BUCKET_NAME ||
    ""
  ).trim();

  if (!bucket) {
    throw new ErrorHandler(500, "AWS_S3_BUCKET is not configured.");
  }

  return bucket;
};

export const getS3Client = (): S3Client => {
  const region = (process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || "").trim();

  if (!region) {
    throw new ErrorHandler(500, "AWS_REGION is not configured.");
  }

  const rawAccessKey = process.env.AWS_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY;
  const rawSecretKey = process.env.AWS_SECRET_ACCESS_KEY || process.env.AWS_SECRET_KEY;

  const hasValidStaticCreds =
    !isPlaceholderCredential(rawAccessKey) &&
    !isPlaceholderCredential(rawSecretKey);

  if (cachedClient && cachedRegion === region && hasValidStaticCreds) {
    return cachedClient;
  }

  if (hasValidStaticCreds) {
    const accessKeyId = rawAccessKey!.trim();
    const secretAccessKey = rawSecretKey!.trim();
    const sessionToken = process.env.AWS_SESSION_TOKEN?.trim();

    cachedRegion = region;
    cachedClient = new S3Client({
      region,
      followRegionRedirects: true,
      credentials: sessionToken
        ? { accessKeyId, secretAccessKey, sessionToken }
        : { accessKeyId, secretAccessKey },
    });

    return cachedClient;
  }

  if (cachedClient && cachedRegion === region) {
    return cachedClient;
  }

  // Ensure empty or placeholder env credentials never block EC2 IAM role resolution
  if (isPlaceholderCredential(process.env.AWS_ACCESS_KEY_ID)) {
    delete process.env.AWS_ACCESS_KEY_ID;
  }
  if (isPlaceholderCredential(process.env.AWS_SECRET_ACCESS_KEY)) {
    delete process.env.AWS_SECRET_ACCESS_KEY;
  }

  cachedRegion = region;
  cachedClient = new S3Client({ region, followRegionRedirects: true });

  return cachedClient;
};
