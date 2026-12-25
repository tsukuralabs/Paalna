import { BASE_URL, URL } from '../api/endpoints'
import { readStoredToken } from '../storage/authStorage'
import type { Recipe } from './recipeService'

export interface SocialUserSummary {
  userId: number
  username: string
  createdAt?: string
  recipesCount: number
  followersCount: number
  isFollowing: boolean
  followedAt?: string
}

export interface ChefProfileInfo {
  userId: number
  username: string
  createdAt?: string
  recipesCount: number
  followersCount: number
  followingCount: number
}

export interface FollowStatusResponse {
  success: boolean
  message: string
  user: ChefProfileInfo
  isFollowing: boolean
  followersCount: number
  followingCount: number
}

export interface FollowMutationResponse {
  success: boolean
  message: string
  isFollowing: boolean
  followersCount: number
}

export interface SocialPagination {
  totalFollowing?: number
  totalFollowers?: number
  totalCreators?: number
  totalActivities?: number
  currentPage: number
  totalPages: number
  pageSize: number
}

export interface ActivityFeedItem {
  id: string
  type: 'recipe' | 'review'
  createdAt: string
  actor: {
    userId: number
    username: string
  }
  recipe: Recipe | null
  review?: {
    reviewId: number
    rating: number
    comment: string | null
    createdAt: string
    updatedAt: string
  }
}

export interface ActivityFeedResponse {
  success: boolean
  message: string
  followingCount: number
  pagination: SocialPagination
  activities: ActivityFeedItem[]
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
      if (value !== undefined && value !== null && value !== '') {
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

function requireToken(token?: string | null): string {
  const authToken = token ?? readStoredToken()
  if (!authToken) {
    throw new Error('Authentication token is required.')
  }
  return authToken
}

export async function followUser(
  userId: number | string,
  token?: string | null,
): Promise<FollowMutationResponse> {
  const authToken = requireToken(token)
  const response = await fetch(buildUrl(`${URL.SOCIAL_FOLLOW}/${userId}`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<Partial<FollowMutationResponse>>(response)
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to follow user.')
  }

  return {
    success: true,
    message: data.message || 'Followed user successfully.',
    isFollowing: true,
    followersCount: Number(data.followersCount ?? 0),
  }
}

export async function unfollowUser(
  userId: number | string,
  token?: string | null,
): Promise<FollowMutationResponse> {
  const authToken = requireToken(token)
  const response = await fetch(buildUrl(`${URL.SOCIAL_FOLLOW}/${userId}`), {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<Partial<FollowMutationResponse>>(response)
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to unfollow user.')
  }

  return {
    success: true,
    message: data.message || 'Unfollowed user successfully.',
    isFollowing: false,
    followersCount: Number(data.followersCount ?? 0),
  }
}

export async function getFollowStatus(
  userId: number | string,
  token?: string | null,
): Promise<FollowStatusResponse> {
  const authToken = requireToken(token)
  const response = await fetch(buildUrl(`${URL.SOCIAL_STATUS}/${userId}`), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<Partial<FollowStatusResponse>>(response)
  if (!response.ok || !data.success || !data.user) {
    throw new Error(data.message || 'Failed to fetch chef profile.')
  }

  return {
    success: true,
    message: data.message || 'Follow status fetched successfully.',
    user: data.user,
    isFollowing: Boolean(data.isFollowing),
    followersCount: Number(data.followersCount ?? data.user.followersCount ?? 0),
    followingCount: Number(data.followingCount ?? data.user.followingCount ?? 0),
  }
}

export async function getFollowing(
  params: { page?: number; limit?: number; userId?: number | string } = {},
  token?: string | null,
): Promise<{ following: SocialUserSummary[]; pagination: SocialPagination }> {
  const authToken = requireToken(token)
  const path = params.userId
    ? `${URL.SOCIAL_USERS}/${params.userId}/following`
    : URL.SOCIAL_FOLLOWING

  const response = await fetch(
    buildUrl(path, { page: params.page ?? 1, limit: params.limit ?? 20 }),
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
    following?: SocialUserSummary[]
    pagination?: SocialPagination
  }>(response)

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to load following list.')
  }

  const following = Array.isArray(data.following) ? data.following : []
  return {
    following,
    pagination: data.pagination ?? {
      totalFollowing: following.length,
      currentPage: params.page ?? 1,
      totalPages: 1,
      pageSize: params.limit ?? 20,
    },
  }
}

export async function getFollowers(
  params: { page?: number; limit?: number; userId?: number | string } = {},
  token?: string | null,
): Promise<{ followers: SocialUserSummary[]; pagination: SocialPagination }> {
  const authToken = requireToken(token)
  const path = params.userId
    ? `${URL.SOCIAL_USERS}/${params.userId}/followers`
    : URL.SOCIAL_FOLLOWERS

  const response = await fetch(
    buildUrl(path, { page: params.page ?? 1, limit: params.limit ?? 20 }),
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
    followers?: SocialUserSummary[]
    pagination?: SocialPagination
  }>(response)

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to load followers list.')
  }

  const followers = Array.isArray(data.followers) ? data.followers : []
  return {
    followers,
    pagination: data.pagination ?? {
      totalFollowers: followers.length,
      currentPage: params.page ?? 1,
      totalPages: 1,
      pageSize: params.limit ?? 20,
    },
  }
}

export async function discoverCreators(
  params: { page?: number; limit?: number; q?: string } = {},
  token?: string | null,
): Promise<{ creators: SocialUserSummary[]; pagination: SocialPagination }> {
  const authToken = requireToken(token)

  const response = await fetch(
    buildUrl(URL.SOCIAL_CREATORS, {
      page: params.page ?? 1,
      limit: params.limit ?? 24,
      q: params.q?.trim() || undefined,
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
    creators?: SocialUserSummary[]
    pagination?: SocialPagination
  }>(response)

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to load creators.')
  }

  const creators = Array.isArray(data.creators) ? data.creators : []
  return {
    creators,
    pagination: data.pagination ?? {
      totalCreators: creators.length,
      currentPage: params.page ?? 1,
      totalPages: 1,
      pageSize: params.limit ?? 24,
    },
  }
}

export async function getActivityFeed(
  params: { page?: number; limit?: number; type?: 'all' | 'recipes' | 'reviews' } = {},
  token?: string | null,
): Promise<ActivityFeedResponse> {
  const authToken = requireToken(token)

  const response = await fetch(
    buildUrl(URL.SOCIAL_FEED, {
      page: params.page ?? 1,
      limit: params.limit ?? 15,
      type: params.type ?? 'all',
    }),
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
    },
  )

  const data = await parseJson<Partial<ActivityFeedResponse>>(response)
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to load activity feed.')
  }

  const activities = Array.isArray(data.activities) ? data.activities : []
  return {
    success: true,
    message: data.message || 'Activity feed fetched successfully.',
    followingCount: Number(data.followingCount ?? 0),
    pagination: data.pagination ?? {
      totalActivities: activities.length,
      currentPage: params.page ?? 1,
      totalPages: 1,
      pageSize: params.limit ?? 15,
    },
    activities,
  }
}
