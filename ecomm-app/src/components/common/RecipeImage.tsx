import { useEffect, useState, type ReactNode } from 'react'
import {
  getPresignedDownloadUrl,
  isDirectImageUrl,
} from '../../services/uploadService'
import { selectAuthToken } from '../../store/authSlice'
import { useAppSelector } from '../../store/hooks'

export interface RecipeImageProps {
  src?: string | null
  alt: string
  className?: string
  loading?: 'lazy' | 'eager'
  fallback?: ReactNode
}

/**
 * Renders either a direct image URL (`http(s)://`, `blob:`, `data:`)
 * or resolves an S3 object `key` via `GET /api/upload/presigned-download-url`.
 */
export function RecipeImage({
  src,
  alt,
  className,
  loading = 'lazy',
  fallback = null,
}: RecipeImageProps) {
  const token = useAppSelector(selectAuthToken)
  const cleanSrc = src?.trim() ?? ''
  const isDirect = isDirectImageUrl(cleanSrc)

  const [resolved, setResolved] = useState<{ key: string; url: string } | null>(
    null,
  )
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  useEffect(() => {
    if (!cleanSrc || isDirect) return

    let isCancelled = false

    getPresignedDownloadUrl(cleanSrc, token)
      .then((downloadUrl) => {
        if (!isCancelled) {
          setResolved({ key: cleanSrc, url: downloadUrl })
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setFailedSrc(cleanSrc)
        }
      })

    return () => {
      isCancelled = true
    }
  }, [cleanSrc, isDirect, token])

  if (!cleanSrc || failedSrc === cleanSrc) {
    return <>{fallback}</>
  }

  const displayUrl = isDirect
    ? cleanSrc
    : resolved?.key === cleanSrc
      ? resolved.url
      : null

  if (!displayUrl) {
    return <>{fallback}</>
  }

  return (
    <img
      src={displayUrl}
      alt={alt}
      loading={loading}
      onError={() => setFailedSrc(cleanSrc)}
      className={className}
    />
  )
}
