import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import Auth from './auth/Auth'
import ActivityFeed from './body/ActivityFeed'
import AddRecipeForm from './body/AddRecipeForm'
import AdminDashboard from './body/AdminDashboard'
import ChefProfile from './body/ChefProfile'
import Favorites from './body/Favorites'
import Following from './body/Following'
import Hero from './body/Hero'
import MyRecipes from './body/MyRecipes'
import ProfileSettings from './body/ProfileSettings'
import RecipeDetail from './body/RecipeDetail'
import TrendingRecipes from './body/TrendingRecipes'
import Collections from './body/Collections'
import { Sidebar } from './components'
import { fetchProfile } from './services/authService'
import {
  logout,
  selectAuthToken,
  selectAuthUser,
  selectIsAuthenticated,
  setUser,
} from './store/authSlice'
import { useAppDispatch, useAppSelector } from './store/hooks'

function App() {
  const dispatch = useAppDispatch()
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const token = useAppSelector(selectAuthToken)
  const user = useAppSelector(selectAuthUser)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [selectedHeroCategory, setSelectedHeroCategory] = useState<string>('All')
  const [heroSearchInput, setHeroSearchInput] = useState<string>('')
  const [appliedSearch, setAppliedSearch] = useState<string>('')
  const [browsePage, setBrowsePage] = useState<number>(1)

  useEffect(() => {
    if (!isAuthenticated || !token) return

    let isCancelled = false

    fetchProfile(token)
      .then((profileUser) => {
        if (!isCancelled) {
          dispatch(setUser(profileUser))
        }
      })
      .catch((err: Error & { status?: number }) => {
        if (!isCancelled && (err.status === 401 || err.status === 403)) {
          dispatch(logout())
        }
      })

    return () => {
      isCancelled = true
    }
  }, [dispatch, isAuthenticated, token])

  const isAdmin = Boolean(user?.isAdmin || user?.role === 'admin')

  return (
    <BrowserRouter>
      {!isAuthenticated ? (
        <Routes>
          <Route path="/admin/login" element={<Auth isAdminPortal />} />
          <Route path="*" element={<Auth />} />
        </Routes>
      ) : (
        <>
          <Sidebar
            isOpen={isSidebarOpen}
            onOpen={() => setIsSidebarOpen(true)}
            onClose={() => setIsSidebarOpen(false)}
          />
          <main id="center">
            <Routes>
              <Route
                path="/admin/login"
                element={<Navigate to={isAdmin ? '/dashboard' : '/'} replace />}
              />
              <Route
                path="/"
                element={
                  <>
                    <Hero
                      isSidebarOpen={isSidebarOpen}
                      onOpenSidebar={() => setIsSidebarOpen(true)}
                      onSelectCategory={(cat) => {
                        setSelectedHeroCategory(cat)
                        setBrowsePage(1)
                      }}
                      searchInput={heroSearchInput}
                      onSearchInputChange={setHeroSearchInput}
                      onSearchSubmit={(query) => {
                        setAppliedSearch(query)
                        setBrowsePage(1)
                      }}
                    />
                    <TrendingRecipes
                      category={selectedHeroCategory}
                      onCategoryChange={(cat) => {
                        setSelectedHeroCategory(cat)
                        setBrowsePage(1)
                      }}
                      searchQuery={appliedSearch}
                      onClearSearch={() => {
                        setHeroSearchInput('')
                        setAppliedSearch('')
                        setBrowsePage(1)
                      }}
                      page={browsePage}
                      onPageChange={setBrowsePage}
                    />
                  </>
                }
              />
              <Route path="/my-recipes" element={<MyRecipes />} />
              <Route path="/recipes/new" element={<AddRecipeForm />} />
              <Route path="/recipes/:recipeId/edit" element={<AddRecipeForm />} />
              <Route path="/recipes/:recipeId" element={<RecipeDetail />} />
              <Route
                path="/dashboard"
                element={isAdmin ? <AdminDashboard /> : <Navigate to="/" replace />}
              />
              <Route
                path="/favorites"
                element={<Favorites />}
              />
              <Route path="/collections" element={<Collections />} />
              <Route path="/following" element={<Following />} />
              <Route path="/activity" element={<ActivityFeed />} />
              <Route path="/chefs/:userId" element={<ChefProfile />} />
              <Route path="/settings" element={<ProfileSettings />} />
              <Route path="/profile" element={<ProfileSettings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </>
      )}
    </BrowserRouter>
  )
}

export default App;
