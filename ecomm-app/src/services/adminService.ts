import { BASE_URL, URL } from '../api/endpoints'
import { readStoredToken } from '../storage/authStorage'
import type { Recipe } from './recipeService'

export interface AdminDashboardStats {
  totalUsers: number
  activeUsers: number
  bannedUsers: number
  totalRecipes: number
  totalReviews: number
  totalFavorites: number
}

export interface AdminUser {
  userId: number
  username: string
  email: string
  phoneNumber?: string
  isAdmin: boolean
  isBan: boolean
  isLoggedIn?: boolean
  createdAt?: string
}

export interface AdminPagination {
  currentPage: number
  totalPages: number
  pageSize: number
  totalUsers?: number
  totalRecipes?: number
}

export interface AdminRecipe extends Recipe {
  author?: {
    userId: number
    username: string
    email: string
  }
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

export async function getAdminDashboardStats(
  token?: string | null,
): Promise<AdminDashboardStats> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const response = await fetch(buildUrl(URL.ADMIN_DASHBOARD), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<{
    success?: boolean
    message?: string
    stats?: AdminDashboardStats
  }>(response)

  if (!response.ok || !data.success || !data.stats) {
    throw new Error(data.message || 'Failed to load dashboard statistics.')
  }

  return data.stats
}

export async function getAdminUsers(
  params: { page?: number; limit?: number } = {},
  token?: string | null,
): Promise<{ users: AdminUser[]; pagination: AdminPagination }> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const response = await fetch(
    buildUrl(URL.ADMIN_USERS, {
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

  const data = await parseJson<{
    success?: boolean
    message?: string
    users?: AdminUser[]
    pagination?: AdminPagination
  }>(response)

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to fetch users.')
  }

  const users = Array.isArray(data.users) ? data.users : []
  return {
    users,
    pagination: data.pagination ?? {
      totalUsers: users.length,
      currentPage: params.page ?? 1,
      totalPages: 1,
      pageSize: params.limit ?? 20,
    },
  }
}

export async function toggleUserBan(
  userId: number,
  shouldBan: boolean,
  token?: string | null,
): Promise<AdminUser> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const action = shouldBan ? 'ban' : 'unban'
  const response = await fetch(buildUrl(`${URL.ADMIN_USERS}/${userId}/${action}`), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<{
    success?: boolean
    message?: string
    user?: AdminUser
  }>(response)

  if (!response.ok || !data.success || !data.user) {
    throw new Error(data.message || `Failed to ${action} user.`)
  }

  return data.user
}

export async function getAdminRecipes(
  params: { page?: number; limit?: number } = {},
  token?: string | null,
): Promise<{ recipes: AdminRecipe[]; pagination: AdminPagination }> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const response = await fetch(
    buildUrl(URL.ADMIN_RECIPES, {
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

  const data = await parseJson<{
    success?: boolean
    message?: string
    recipes?: AdminRecipe[]
    pagination?: AdminPagination
  }>(response)

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to fetch recipes.')
  }

  const recipes = Array.isArray(data.recipes) ? data.recipes : []
  return {
    recipes,
    pagination: data.pagination ?? {
      totalRecipes: recipes.length,
      currentPage: params.page ?? 1,
      totalPages: 1,
      pageSize: params.limit ?? 20,
    },
  }
}

export async function deleteAdminRecipe(
  recipeId: number,
  token?: string | null,
): Promise<string> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const response = await fetch(buildUrl(`${URL.ADMIN_RECIPES}/${recipeId}`), {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<{
    success?: boolean
    message?: string
  }>(response)

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to delete recipe.')
  }

  return data.message || 'Recipe removed successfully.'
}
