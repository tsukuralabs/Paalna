import { BASE_URL, URL } from '../api/endpoints'
import { readStoredToken } from '../storage/authStorage'

export interface ReviewUser {
  userId: number
  username: string
}

export interface RecipeReview {
  reviewId: number
  userId: number
  recipeId: number
  rating: number
  comment: string | null
  createdAt: string
  updatedAt: string
  user?: ReviewUser
}

export interface ReviewPagination {
  totalReviews: number
  currentPage: number
  totalPages: number
  pageSize: number
}

export interface GetRecipeReviewsParams {
  page?: number
  limit?: number
}

export interface GetRecipeReviewsResponse {
  success: boolean
  message: string
  pagination: ReviewPagination
  reviews: RecipeReview[]
}

export interface CreateReviewPayload {
  rating: number
  comment?: string
}

export interface UpdateReviewPayload {
  rating?: number
  comment?: string | null
}

export interface ReviewMutationResponse {
  success: boolean
  message: string
  review: RecipeReview
}

export interface DeleteReviewResponse {
  success: boolean
  message: string
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | undefined>,
): string {
  const base = BASE_URL.replace(/\/+$/, '')
  const cleanPath = path.replace(/^\/+/, '')
  const params = new URLSearchParams()

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) {
        params.set(key, String(value))
      }
    }
  }

  const queryString = params.toString()
  return queryString ? `${base}/${cleanPath}?${queryString}` : `${base}/${cleanPath}`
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

export async function getRecipeReviews(
  recipeId: number | string,
  params: GetRecipeReviewsParams = {},
  token?: string | null,
): Promise<GetRecipeReviewsResponse> {
  const authToken = token ?? readStoredToken()
  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const response = await fetch(
    buildUrl(`${URL.GET_RECIPE_REVIEWS}/${recipeId}`, {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    }),
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
    },
  )

  const data = await parseJson<Partial<GetRecipeReviewsResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to fetch recipe reviews.')
  }

  const reviews = Array.isArray(data.reviews) ? data.reviews : []
  return {
    success: Boolean(data.success),
    message: data.message || 'Reviews fetched successfully.',
    pagination: data.pagination ?? {
      totalReviews: reviews.length,
      currentPage: params.page ?? 1,
      totalPages: 1,
      pageSize: params.limit ?? 20,
    },
    reviews,
  }
}

export async function createReview(
  recipeId: number | string,
  payload: CreateReviewPayload,
  token?: string | null,
): Promise<ReviewMutationResponse> {
  const authToken = token ?? readStoredToken()
  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const body: CreateReviewPayload = {
    rating: Math.round(payload.rating),
    ...(payload.comment !== undefined && payload.comment.trim() !== ''
      ? { comment: payload.comment.trim() }
      : {}),
  }

  const response = await fetch(buildUrl(`${URL.CREATE_REVIEW}/${recipeId}`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(body),
  })

  const data = await parseJson<Partial<ReviewMutationResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.success || !data.review) {
    throw new Error(data.message || 'Failed to submit review.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'Review submitted successfully.',
    review: data.review,
  }
}

export async function updateReview(
  reviewId: number | string,
  payload: UpdateReviewPayload,
  token?: string | null,
): Promise<ReviewMutationResponse> {
  const authToken = token ?? readStoredToken()
  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const body: UpdateReviewPayload = {}
  if (payload.rating !== undefined) {
    body.rating = Math.round(payload.rating)
  }
  if ('comment' in payload) {
    body.comment =
      typeof payload.comment === 'string' && payload.comment.trim() !== ''
        ? payload.comment.trim()
        : null
  }

  const response = await fetch(buildUrl(`${URL.UPDATE_REVIEW}/${reviewId}`), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(body),
  })

  const data = await parseJson<Partial<ReviewMutationResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.success || !data.review) {
    throw new Error(data.message || 'Failed to update review.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'Review updated successfully.',
    review: data.review,
  }
}

export async function deleteReview(
  reviewId: number | string,
  token?: string | null,
): Promise<DeleteReviewResponse> {
  const authToken = token ?? readStoredToken()
  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const response = await fetch(buildUrl(`${URL.DELETE_REVIEW}/${reviewId}`), {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<Partial<DeleteReviewResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to delete review.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'Review deleted successfully.',
  }
}
