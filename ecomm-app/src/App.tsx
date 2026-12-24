import { useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import Auth from './auth/Auth'
import Favorites from './body/Favorites'
import Hero from './body/Hero'
import MyRecipes from './body/MyRecipes'
import RecipeDetail from './body/RecipeDetail'
import TrendingRecipes from './body/TrendingRecipes'
import { CommonText, Sidebar } from './components'
import { selectIsAuthenticated } from './store/authSlice'
import { useAppSelector } from './store/hooks'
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
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  if (!isAuthenticated) {
    return <Auth />
  }

  return (
    <BrowserRouter>
      <Sidebar
        isOpen={isSidebarOpen}
        onOpen={() => setIsSidebarOpen(true)}
        onClose={() => setIsSidebarOpen(false)}
      />
      <main id="center">
        <Routes>
          <Route
            path="/"
            element={
              <>
                <Hero
                  isSidebarOpen={isSidebarOpen}
                  onOpenSidebar={() => setIsSidebarOpen(true)}
                />
                <TrendingRecipes />
              </>
            }
          />
          <Route path="/my-recipes" element={<MyRecipes />} />
          <Route path="/recipes/:recipeId" element={<RecipeDetail />} />
          <Route
            path="/favorites"
            element={<Favorites />}
          />
          <Route
            path="/collections"
            element={
              <SectionPlaceholder
                title="Collections"
                subtitle="Organize your favorite recipes into curated collections."
              />
            }
          />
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
          <Route
            path="/settings"
            element={
              <SectionPlaceholder
                title="Settings"
                subtitle="Manage your account preferences and profile."
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}

export default App;
