import { BASE_URL, URL } from '../api/endpoints'
import { readStoredToken } from '../storage/authStorage'
import type { Recipe } from './recipeService'

export interface FavoritesResponse {
  success: boolean
  message: string
  recipes: Recipe[]
}

export interface ToggleFavoriteResponse {
  success: boolean
  message: string
}

function buildUrl(path: string): string {
  const base = BASE_URL.replace(/\/+$/, '')
  const cleanPath = path.replace(/^\/+/, '')
  return `${base}/${cleanPath}`
}

async function parseJson<T>(response: Response): Promise<T> {
  const text = await response.text()
  return text ? (JSON.parse(text) as T) : ({} as T)
}

function getUserIdFromToken(token: string): number | string | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1])) as { userId?: number | string }
    return payload.userId ?? null
  } catch {
    return null
  }
}

export async function getFavoriteRecipes(
  token?: string | null,
): Promise<FavoritesResponse> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const response = await fetch(buildUrl(URL.GET_FAVORITES), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<
    Partial<FavoritesResponse> & { favorites?: Recipe[]; message?: string }
  >(response)

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to fetch favorites.')
  }

  const list = data.recipes ?? data.favorites ?? []
  return {
    success: Boolean(data.success),
    message: data.message || 'Favorites fetched successfully.',
    recipes: Array.isArray(list) ? list : [],
  }
}

export async function getUserFavorites(
  userId?: number | string | null,
  token?: string | null,
): Promise<FavoritesResponse> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const resolvedUserId = userId ?? getUserIdFromToken(authToken)
  if (!resolvedUserId) throw new Error('User ID is required.')

  const response = await fetch(
    buildUrl(`${URL.GET_USER_FAVORITES}/${resolvedUserId}/favorites`),
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
    },
  )

  const data = await parseJson<
    Partial<FavoritesResponse> & { favorites?: Recipe[]; message?: string }
  >(response)

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to fetch user favorites.')
  }

  const list = data.favorites ?? data.recipes ?? []
  return {
    success: Boolean(data.success),
    message: data.message || 'User favorites fetched successfully.',
    recipes: Array.isArray(list) ? list : [],
  }
}

export async function addFavorite(
  recipeId: number | string,
  token?: string | null,
): Promise<ToggleFavoriteResponse> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const response = await fetch(buildUrl(`${URL.ADD_FAVORITE}/${recipeId}`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<Partial<ToggleFavoriteResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to add favorite.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'Added to favorites.',
  }
}

export async function removeFavorite(
  recipeId: number | string,
  token?: string | null,
): Promise<ToggleFavoriteResponse> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const response = await fetch(buildUrl(`${URL.REMOVE_FAVORITE}/${recipeId}`), {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<Partial<ToggleFavoriteResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to remove favorite.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'Removed from favorites.',
  }
}
