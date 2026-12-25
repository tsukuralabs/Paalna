import { BASE_URL, URL } from '../api/endpoints'
import { readStoredToken } from '../storage/authStorage'
import type { AuthUser } from '../store/authSlice'

export interface LoginPayload {
  email?: string
  phoneNumber?: string
  password: string
}

export interface LoginResponse {
  message: string
  token: string
}

export interface SignupPayload {
  username: string
  email: string
  phoneNumber: string
  password: string
}

export interface SignupResponse {
  success: boolean
  message: string
  token: string
  user: AuthUser
}

export interface UpdateProfilePayload {
  username?: string
  email?: string
  phoneNumber?: string
}

export interface UpdateProfileResponse {
  success: boolean
  message: string
  user: AuthUser
}

function buildUrl(path: string): string {
  const base = BASE_URL.replace(/\/+$/, '')
  const cleanPath = path.replace(/^\/+/, '')
  return `${base}/${cleanPath}`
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

export async function loginUser(payload: LoginPayload): Promise<LoginResponse> {
  const response = await fetch(buildUrl(URL.LOGIN), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  const data = await parseJson<Partial<LoginResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.token) {
    throw new Error(data.message || 'Invalid credentials.')
  }

  return {
    message: data.message || 'Login successful',
    token: data.token,
  }
}

export async function signupUser(
  payload: SignupPayload,
): Promise<SignupResponse> {
  const response = await fetch(buildUrl(URL.SIGNUP), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  const data = await parseJson<Partial<SignupResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.token || !data.user) {
    throw new Error(data.message || 'Unable to create account.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'User registered successfully.',
    token: data.token,
    user: data.user,
  }
}

export async function fetchProfile(token?: string | null): Promise<AuthUser> {
  const authToken = token ?? readStoredToken()
  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const response = await fetch(buildUrl(URL.GET_PROFILE), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  })

  const data = await parseJson<{
    success?: boolean
    message?: string
    user?: AuthUser
  }>(response)

  if (!response.ok || !data.success || !data.user) {
    const err = new Error(data.message || 'Unable to fetch user profile.') as Error & {
      status?: number
    }
    err.status = response.status
    throw err
  }

  return data.user
}

export async function updateProfile(
  payload: UpdateProfilePayload,
  token?: string | null,
): Promise<UpdateProfileResponse> {
  const authToken = token ?? readStoredToken()
  if (!authToken) {
    throw new Error('Authentication token is required.')
  }

  const response = await fetch(buildUrl(URL.UPDATE_PROFILE), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  })

  const data = await parseJson<Partial<UpdateProfileResponse> & { message?: string }>(
    response,
  )

  if (!response.ok || !data.success || !data.user) {
    throw new Error(data.message || 'Unable to update profile.')
  }

  return {
    success: Boolean(data.success),
    message: data.message || 'Profile updated successfully.',
    user: data.user,
  }
}
