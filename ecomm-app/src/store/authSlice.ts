import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import {
  persistToken,
  persistUser,
  readStoredToken,
  readStoredUser,
  type AuthUser,
} from '../storage/authStorage'

export type { AuthUser }

export interface AuthState {
  token: string | null
  user: AuthUser | null
  isAuthenticated: boolean
}

const storedToken = readStoredToken()

const initialState: AuthState = {
  token: storedToken,
  user: storedToken ? readStoredUser() : null,
  isAuthenticated: Boolean(storedToken),
}

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(
      state,
      action: PayloadAction<{ token: string; user?: AuthUser | null }>,
    ) {
      state.token = action.payload.token
      state.isAuthenticated = Boolean(action.payload.token)
      persistToken(action.payload.token)

      if (action.payload.user !== undefined) {
        state.user = action.payload.user
        persistUser(action.payload.user)
      }
    },
    setToken(state, action: PayloadAction<string | null>) {
      state.token = action.payload
      state.isAuthenticated = Boolean(action.payload)
      persistToken(action.payload)
    },
    setUser(state, action: PayloadAction<AuthUser | null>) {
      state.user = action.payload
      persistUser(action.payload)
    },
    logout(state) {
      state.token = null
      state.user = null
      state.isAuthenticated = false
      persistToken(null)
      persistUser(null)
    },
  },
})

export const { setCredentials, setToken, setUser, logout } = authSlice.actions

export const selectAuthToken = (state: { auth: AuthState }) => state.auth.token
export const selectAuthUser = (state: { auth: AuthState }) => state.auth.user
export const selectIsAuthenticated = (state: { auth: AuthState }) =>
  state.auth.isAuthenticated

export default authSlice.reducer
