import { BASE_URL, URL } from '../api/endpoints'
import { readStoredToken } from '../storage/authStorage'
import type { Recipe } from './recipeService'

export interface RecipeCollection {
  collectionId: number
  userId: number
  collectionName: string
  createdAt?: string
  updatedAt?: string
  recipes?: Recipe[]
}

export interface CollectionPagination {
  totalCollections: number
  currentPage: number
  totalPages: number
  pageSize: number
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

export async function getMyCollections(
  params: { page?: number; limit?: number } = {},
  token?: string | null,
): Promise<{ collections: RecipeCollection[]; pagination: CollectionPagination }> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const response = await fetch(
    buildUrl(URL.COLLECTIONS, {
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

  const data = await parseJson<{
    success?: boolean
    message?: string
    collections?: RecipeCollection[]
    pagination?: CollectionPagination
  }>(response)

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to fetch collections.')
  }

  const collections = Array.isArray(data.collections) ? data.collections : []
  return {
    collections,
    pagination: data.pagination ?? {
      totalCollections: collections.length,
      currentPage: params.page ?? 1,
      totalPages: 1,
      pageSize: params.limit ?? 50,
    },
  }
}

export async function getCollectionDetails(
  collectionId: number | string,
  token?: string | null,
): Promise<RecipeCollection> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const response = await fetch(buildUrl(`${URL.COLLECTIONS}/${collectionId}`), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<{
    success?: boolean
    message?: string
    collection?: RecipeCollection
  }>(response)

  if (!response.ok || !data.success || !data.collection) {
    throw new Error(data.message || 'Failed to fetch collection details.')
  }

  return data.collection
}

export async function createCollection(
  payload: { collectionName: string; recipeId?: number },
  token?: string | null,
): Promise<RecipeCollection> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const response = await fetch(buildUrl(URL.COLLECTIONS), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  })

  const data = await parseJson<{
    success?: boolean
    message?: string
    collection?: RecipeCollection
  }>(response)

  if (!response.ok || !data.success || !data.collection) {
    throw new Error(data.message || 'Failed to create collection.')
  }

  return data.collection
}

export async function updateCollection(
  collectionId: number | string,
  collectionName: string,
  token?: string | null,
): Promise<RecipeCollection> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const response = await fetch(buildUrl(`${URL.COLLECTIONS}/${collectionId}`), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ collectionName }),
  })

  const data = await parseJson<{
    success?: boolean
    message?: string
    collection?: RecipeCollection
  }>(response)

  if (!response.ok || !data.success || !data.collection) {
    throw new Error(data.message || 'Failed to update collection.')
  }

  return data.collection
}

export async function deleteCollection(
  collectionId: number | string,
  token?: string | null,
): Promise<string> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const response = await fetch(buildUrl(`${URL.COLLECTIONS}/${collectionId}`), {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<{ success?: boolean; message?: string }>(response)

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to delete collection.')
  }

  return data.message || 'Collection deleted successfully.'
}

export async function addRecipeToCollection(
  collectionId: number | string,
  recipeId: number | string,
  token?: string | null,
): Promise<string> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const response = await fetch(
    buildUrl(`${URL.COLLECTIONS}/${collectionId}/recipes/${recipeId}`),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
    },
  )

  const data = await parseJson<{ success?: boolean; message?: string }>(response)

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to add recipe to collection.')
  }

  return data.message || 'Recipe added to collection successfully.'
}

export async function removeRecipeFromCollection(
  collectionId: number | string,
  recipeId: number | string,
  token?: string | null,
): Promise<string> {
  const authToken = token ?? readStoredToken()
  if (!authToken) throw new Error('Authentication token is required.')

  const response = await fetch(
    buildUrl(`${URL.COLLECTIONS}/${collectionId}/recipes/${recipeId}`),
    {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
    },
  )

  const data = await parseJson<{ success?: boolean; message?: string }>(response)

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to remove recipe from collection.')
  }

  return data.message || 'Recipe removed from collection successfully.'
}
