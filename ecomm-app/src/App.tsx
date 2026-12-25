import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import Auth from './auth/Auth'
import AddRecipeForm from './body/AddRecipeForm'
import AdminDashboard from './body/AdminDashboard'
import Favorites from './body/Favorites'
import Hero from './body/Hero'
import MyRecipes from './body/MyRecipes'
import ProfileSettings from './body/ProfileSettings'
import RecipeDetail from './body/RecipeDetail'
import TrendingRecipes from './body/TrendingRecipes'
import Collections from './body/Collections'
import { CommonText, Sidebar } from './components'
import { fetchProfile } from './services/authService'
import {
  logout,
  selectAuthToken,
  selectAuthUser,
  selectIsAuthenticated,
  setUser,
} from './store/authSlice'
import { useAppDispatch, useAppSelector } from './store/hooks'
import { colors } from './theme/colors'

function SectionPlaceholder({
  title,
  subtitle,
}: {
  title: string
  subtitle: string
}) {
  return (
    <section
      className="min-h-screen w-full px-6 py-10 pl-16 sm:px-10 sm:pl-16 lg:px-12 lg:pl-16"
      style={{ backgroundColor: colors.background }}
    >
      <div className="mx-auto max-w-5xl space-y-2">
        <CommonText
          as="h1"
          variant="h1"
          family="heading"
          weight="bold"
          color="text"
          className="text-3xl sm:text-4xl"
          style={{ fontSize: undefined }}
        >
          {title}
        </CommonText>
        <CommonText as="p" variant="bodySm" color="textSecondary">
          {subtitle}
        </CommonText>
      </div>
    </section>
  )
}

function App() {
  const dispatch = useAppDispatch()
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const token = useAppSelector(selectAuthToken)
  const user = useAppSelector(selectAuthUser)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [selectedHeroCategory, setSelectedHeroCategory] = useState<string>('All')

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
                      onSelectCategory={(cat) => setSelectedHeroCategory(cat)}
                    />
                    <TrendingRecipes
                      category={selectedHeroCategory}
                      onCategoryChange={setSelectedHeroCategory}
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
              <Route
                path="/following"
                element={
                  <SectionPlaceholder
                    title="Following"
                    subtitle="Chefs and food creators you follow."
                  />
                }
              />
              <Route
                path="/activity"
                element={
                  <SectionPlaceholder
                    title="Activity"
                    subtitle="Recent likes, reviews, and community updates."
                  />
                }
              />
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
