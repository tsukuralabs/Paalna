import { BASE_URL, URL } from '../api/endpoints'
import { readStoredToken } from '../storage/authStorage'

export type RecipeDifficulty = 'Easy' | 'Medium' | 'Hard'

export interface RecipeAuthor {
  userId?: number | string
  username?: string
  avatar?: string | null
  profileImage?: string | null
}

export interface Recipe {
  recipeId: number
  userId: number
  recipeTitle: string
  difficulty: RecipeDifficulty | string
  servings: number
  cuisine: string
  ingredients: unknown
  preparationTime: number
  cookingTime: number
  instructions: unknown
  images: string[] | null
  description: string | null
  createdAt: string
  updatedAt: string
  rating?: number
  reviewsCount?: number
  likesCount?: number
  authorName?: string
  authorAvatar?: string | null
  user?: RecipeAuthor
}

export interface RecipePagination {
  totalRecipes: number
  currentPage: number
  totalPages: number
  pageSize: number
}

export interface GetAllRecipesParams {
  page?: number
  limit?: number
}

export interface GetAllRecipesResponse {
  success: boolean
  message: string
  pagination: RecipePagination
  recipes: Recipe[]
}

function buildUrl(path: string, query?: Record<string, string | number | undefined>): string {
  const base = BASE_URL.replace(/\/+$/, '')
  const cleanPath = path.replace(/^\/+/, '')
  const url = new URLSearchParams()

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) {
        url.set(key, String(value))
      }
    }
  }

  const queryString = url.toString()
  return queryString ? `${base}/${cleanPath}?${queryString}` : `${base}/${cleanPath}`
}

async function parseJson<T>(response: Response): Promise<T> {
  const text = await response.text()
  return text ? (JSON.parse(text) as T) : ({} as T)
}

export interface GetRecipeByIdResponse {
  success: boolean
  message: string
  recipe: Recipe
}

export interface CreateRecipePayload {
  recipeTitle: string
  difficulty: RecipeDifficulty
  servings: number
  cuisine: string
  ingredients: { name: string; quantity: string; unit: string }[]
  preparationTime: number
  cookingTime: number
  instructions: string[]
  images?: string[]
  description?: string
}

export interface CreateRecipeResponse {
  success: boolean
  message: string
  recipe: Recipe
}

export interface GetUserRecipesResponse {
  success: boolean
  message: string
  totalRecipes: number
  recipes: Recipe[]
}

function getUserIdFromToken(token: string): number | string | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1])) as { userId?: number | string }
    return payload.userId ?? null
  } catch {
    return null
  }
}

export async function createRecipe(
  payload: CreateRecipePayload,
  token?: string | null,
): Promise<CreateRecipeResponse> {
  const authToken = token ?? readStoredToken()

  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const response = await fetch(buildUrl(URL.CREATE_RECIPE), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  })

  const data = await parseJson<Partial<CreateRecipeResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.success || !data.recipe) {
    throw new Error(data.message || 'Failed to create recipe.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'Recipe created successfully.',
    recipe: data.recipe,
  }
}

export async function getUserRecipes(
  userId?: number | string | null,
  token?: string | null,
): Promise<GetUserRecipesResponse> {
  const authToken = token ?? readStoredToken()

  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const resolvedUserId = userId ?? getUserIdFromToken(authToken)
  if (!resolvedUserId) {
    throw new Error('User ID is required.')
  }

  const response = await fetch(buildUrl(`${URL.GET_USER_RECIPES}/${resolvedUserId}/recipes`), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<Partial<GetUserRecipesResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to fetch user recipes.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'User recipes fetched successfully.',
    totalRecipes: data.totalRecipes ?? (data.recipes?.length ?? 0),
    recipes: Array.isArray(data.recipes) ? data.recipes : [],
  }
}

export async function getRecipeById(
  recipeId: number | string,
  token?: string | null,
): Promise<GetRecipeByIdResponse> {
  const authToken = token ?? readStoredToken()

  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const requestUrl = buildUrl(`${URL.GET_RECIPE_BY_ID}/${recipeId}`)

  const response = await fetch(requestUrl, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<Partial<GetRecipeByIdResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.success || !data.recipe) {
    throw new Error(data.message || 'Failed to fetch recipe details.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'Recipe fetched successfully.',
    recipe: data.recipe,
  }
}

export async function getAllRecipes(
  params: GetAllRecipesParams = {},
  token?: string | null,
): Promise<GetAllRecipesResponse> {
  const authToken = token ?? readStoredToken()

  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const requestUrl = buildUrl(URL.GET_ALL_RECIPES, {
    page: params.page ?? 1,
    limit: params.limit ?? 10,
  })

  const response = await fetch(requestUrl, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<Partial<GetAllRecipesResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to fetch recipes.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'Recipes fetched successfully.',
    pagination: data.pagination ?? {
      totalRecipes: data.recipes?.length ?? 0,
      currentPage: params.page ?? 1,
      totalPages: 1,
      pageSize: params.limit ?? 10,
    },
    recipes: Array.isArray(data.recipes) ? data.recipes : [],
  }
}
