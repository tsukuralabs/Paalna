import { BASE_URL, URL } from '../api/endpoints'
import { readStoredToken } from '../storage/authStorage'

export type RecipeDifficulty = 'Easy' | 'Medium' | 'Hard'

export type DietaryPreference =
  | 'Vegetarian'
  | 'Non-vegetarian'
  | 'Vegan'
  | 'Gluten-Free'
  | 'Dairy-Free'
  | 'Paleo'
  | 'Keto'
  | 'Other'

export const DIETARY_PREFERENCES: DietaryPreference[] = [
  'Vegetarian',
  'Non-vegetarian',
  'Vegan',
  'Gluten-Free',
  'Dairy-Free',
  'Paleo',
  'Keto',
  'Other',
]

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
  dietaryPreference?: DietaryPreference | string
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
  isFavorite?: boolean
  authorName?: string
  authorAvatar?: string | null
  user?: RecipeAuthor
  author?: RecipeAuthor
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

export interface FilterRecipesParams {
  dietaryPreference?: string
  difficulty?: string
  preparationTime?: number | string
  cuisine?: string
  category?: string
  q?: string
  mine?: boolean
  page?: number
  limit?: number
}

function buildUrl(path: string, query?: Record<string, string | number | undefined>): string {
  const base = BASE_URL.replace(/\/+$/, '')
  const cleanPath = path.replace(/^\/+/, '')
  const url = new URLSearchParams()

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.set(key, String(value))
      }
    }
  }

  const queryString = url.toString()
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

export interface GetRecipeByIdResponse {
  success: boolean
  message: string
  recipe: Recipe
}

export interface CreateRecipePayload {
  recipeTitle: string
  difficulty: RecipeDifficulty
  dietaryPreference: DietaryPreference
  servings: number
  cuisine: string
  ingredients: { name: string; quantity: string; unit: string }[]
  preparationTime: number
  cookingTime: number
  instructions: string[]
  images?: string[]
  description?: string
}

export type UpdateRecipePayload = Partial<CreateRecipePayload>

export interface CreateRecipeResponse {
  success: boolean
  message: string
  recipe: Recipe
}

export interface DeleteRecipeResponse {
  success: boolean
  message: string
}

export interface GetUserRecipesResponse {
  success: boolean
  message: string
  pagination?: RecipePagination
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

export async function updateRecipe(
  recipeId: number | string,
  payload: UpdateRecipePayload,
  token?: string | null,
): Promise<CreateRecipeResponse> {
  const authToken = token ?? readStoredToken()

  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const response = await fetch(buildUrl(`${URL.UPDATE_RECIPE}/${recipeId}`), {
    method: 'PATCH',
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
    throw new Error(data.message || 'Failed to update recipe.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'Recipe updated successfully.',
    recipe: data.recipe,
  }
}

export async function deleteRecipe(
  recipeId: number | string,
  token?: string | null,
): Promise<DeleteRecipeResponse> {
  const authToken = token ?? readStoredToken()

  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const response = await fetch(buildUrl(`${URL.DELETE_RECIPE}/${recipeId}`), {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<Partial<DeleteRecipeResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to delete recipe.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'Recipe deleted successfully.',
  }
}

export async function getUserRecipes(
  userId?: number | string | null,
  token?: string | null,
  params: GetAllRecipesParams = {},
): Promise<GetUserRecipesResponse> {
  const authToken = token ?? readStoredToken()

  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const resolvedUserId = userId ?? getUserIdFromToken(authToken)
  if (!resolvedUserId) {
    throw new Error('User ID is required.')
  }

  const response = await fetch(
    buildUrl(`${URL.GET_USER_RECIPES}/${resolvedUserId}/recipes`, {
      page: params.page ?? 1,
      limit: params.limit ?? 50,
    }),
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
    },
  )

  const data = await parseJson<Partial<GetUserRecipesResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to fetch user recipes.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'User recipes fetched successfully.',
    pagination: data.pagination,
    totalRecipes:
      data.pagination?.totalRecipes ?? data.totalRecipes ?? data.recipes?.length ?? 0,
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

export async function searchRecipes(
  params: { q: string; page?: number; limit?: number },
  token?: string | null,
): Promise<GetAllRecipesResponse> {
  const authToken = token ?? readStoredToken()
  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const requestUrl = buildUrl(URL.SEARCH_RECIPES, {
    q: params.q.trim(),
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
    throw new Error(data.message || 'Failed to search recipes.')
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

export async function filterRecipes(
  params: FilterRecipesParams = {},
  token?: string | null,
): Promise<GetAllRecipesResponse> {
  const authToken = token ?? readStoredToken()
  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const requestUrl = buildUrl(URL.FILTER_RECIPES, {
    dietaryPreference: params.dietaryPreference,
    difficulty: params.difficulty,
    preparationTime: params.preparationTime,
    cuisine: params.cuisine,
    category: params.category,
    q: params.q,
    mine: params.mine ? 'true' : undefined,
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

  const data = await parseJson<
    Partial<GetAllRecipesResponse> & { totalRecipes?: number; message?: string }
  >(response)

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to filter recipes.')
  }

  const list = Array.isArray(data.recipes) ? data.recipes : []
  return {
    success: Boolean(data.success),
    message: data.message || 'Recipes filtered successfully.',
    pagination: data.pagination ?? {
      totalRecipes: data.totalRecipes ?? list.length,
      currentPage: params.page ?? 1,
      totalPages: 1,
      pageSize: params.limit ?? 10,
    },
    recipes: list,
  }
}

export async function getRecipesByCategory(
  category: string,
  params: GetAllRecipesParams = {},
  token?: string | null,
): Promise<GetAllRecipesResponse> {
  const authToken = token ?? readStoredToken()
  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const requestUrl = buildUrl(
    `${URL.CATEGORY_RECIPES}/${encodeURIComponent(category)}`,
    {
      page: params.page ?? 1,
      limit: params.limit ?? 10,
    },
  )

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
    throw new Error(data.message || 'Failed to load category recipes.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'Category recipes fetched successfully.',
    pagination: data.pagination ?? {
      totalRecipes: data.recipes?.length ?? 0,
      currentPage: params.page ?? 1,
      totalPages: 1,
      pageSize: params.limit ?? 10,
    },
    recipes: Array.isArray(data.recipes) ? data.recipes : [],
  }
}
