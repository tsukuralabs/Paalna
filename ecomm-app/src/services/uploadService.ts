import { API_URLS } from '../api/endpoints'
import { readStoredToken } from '../storage/authStorage'

export interface PresignedUploadResponse {
  success: boolean
  message: string
  uploadUrl: string
  key: string
  expiresIn: number
}

export interface PresignedDownloadResponse {
  success: boolean
  message: string
  downloadUrl: string
  key: string
  expiresIn: number
}

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
])

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

interface CachedDownloadUrl {
  url: string
  expiresAt: number
}

const downloadUrlCache = new Map<string, CachedDownloadUrl>()
const inflightDownloads = new Map<string, Promise<string>>()

export function isDirectImageUrl(value?: string | null): boolean {
  if (!value) return false
  const trimmed = value.trim()
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:')
  )
}

async function parseJson<T>(response: Response): Promise<T> {
  const text = await response.text()
  if (!text) return {} as T
  try {
    return JSON.parse(text) as T
  } catch {
    throw new Error(`Unexpected response from server (${response.status}).`)
  }
}

export async function generateUploadPresignedUrl(
  payload: { fileName: string; contentType: string },
  token?: string | null,
): Promise<PresignedUploadResponse> {
  const authToken = token ?? readStoredToken()
  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const response = await fetch(API_URLS.GENERATE_UPLOAD_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  })

  const data = await parseJson<Partial<PresignedUploadResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.success || !data.uploadUrl || !data.key) {
    throw new Error(data.message || 'Failed to generate upload URL.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'Pre-signed upload URL generated successfully.',
    uploadUrl: data.uploadUrl,
    key: data.key,
    expiresIn: data.expiresIn ?? 300,
  }
}

export async function uploadFileToS3(uploadUrl: string, file: File): Promise<void> {
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type,
    },
    body: file,
  })

  if (!response.ok) {
    throw new Error(`S3 upload failed (${response.status}).`)
  }
}

/**
 * Requests a pre-signed PUT URL, uploads the file directly to S3,
 * and returns the permanent S3 object `key` to store in the database.
 */
export async function uploadRecipeImage(
  file: File,
  token?: string | null,
): Promise<{ key: string }> {
  const normalizedType = file.type.toLowerCase()
  if (!ALLOWED_IMAGE_TYPES.has(normalizedType)) {
    throw new Error('Please upload a JPG, PNG, WebP, GIF, or AVIF image.')
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('Image size must be 10 MB or smaller.')
  }

  const { uploadUrl, key } = await generateUploadPresignedUrl(
    {
      fileName: file.name,
      contentType: normalizedType,
    },
    token,
  )

  await uploadFileToS3(uploadUrl, file)
  return { key }
}

/**
 * Resolves an S3 object key into a temporary pre-signed GET URL, with caching.
 */
export async function getPresignedDownloadUrl(
  key: string,
  token?: string | null,
): Promise<string> {
  const cleanKey = key.trim()
  if (!cleanKey) {
    throw new Error('S3 key is required.')
  }

  if (isDirectImageUrl(cleanKey)) {
    return cleanKey
  }

  const now = Date.now()
  const cached = downloadUrlCache.get(cleanKey)
  if (cached && cached.expiresAt > now + 30_000) {
    return cached.url
  }

  const existingPromise = inflightDownloads.get(cleanKey)
  if (existingPromise) {
    return existingPromise
  }

  const authToken = token ?? readStoredToken()
  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const requestPromise = (async () => {
    const url = `${API_URLS.GENERATE_DOWNLOAD_URL}?key=${encodeURIComponent(cleanKey)}`
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
    })

    const data = await parseJson<
      Partial<PresignedDownloadResponse> & { message?: string }
    >(response)

    if (!response.ok || !data.success || !data.downloadUrl) {
      throw new Error(data.message || 'Failed to generate download URL.')
    }

    const ttlMs = (data.expiresIn ?? 3600) * 1000
    downloadUrlCache.set(cleanKey, {
      url: data.downloadUrl,
      expiresAt: Date.now() + ttlMs,
    })

    return data.downloadUrl
  })().finally(() => {
    inflightDownloads.delete(cleanKey)
  })

  inflightDownloads.set(cleanKey, requestPromise)
  return requestPromise
}
