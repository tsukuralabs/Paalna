import { Heart, Star, UtensilsCrossed } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CardsSkeleton, CommonButton, CommonText } from '../components'
import { FavoriteRecipeButton } from '../components/buttons/Buttons'
import { getUserFavorites, removeFavorite } from '../services/favoriteService'
import type { Recipe } from '../services/recipeService'
import { selectAuthToken, selectAuthUser } from '../store/authSlice'
import { useAppSelector } from '../store/hooks'
import { colors } from '../theme/colors'

const Favorites = () => {
  const navigate = useNavigate()
  const token = useAppSelector(selectAuthToken)
  const user = useAppSelector(selectAuthUser)

  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState<number>(0)

  useEffect(() => {
    let isCancelled = false

    getUserFavorites(user?.userId, token)
      .then((response) => {
        if (isCancelled) return
        setRecipes(response.recipes)
        setError(null)
      })
      .catch((err) => {
        if (isCancelled) return
        setError(err instanceof Error ? err.message : 'Unable to load favorites.')
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })

    return () => {
      isCancelled = true
    }
  }, [user?.userId, token, reloadKey])

  const handleRemoveFavorite = async (recipeId: number) => {
    const previous = recipes
    setRecipes((prev) => prev.filter((item) => item.recipeId !== recipeId))
    try {
      await removeFavorite(recipeId, token)
    } catch {
      setRecipes(previous)
    }
  }

  const handleRetry = () => {
    setIsLoading(true)
    setError(null)
    setReloadKey((prev) => prev + 1)
  }

  return (
    <section
      aria-labelledby="favorites-heading"
      className="min-h-screen w-full px-6 py-10 pl-16 sm:px-10 sm:pl-16 lg:px-12 lg:pl-16"
      style={{ backgroundColor: colors.background }}
    >
      <div className="mx-auto max-w-7xl">
        <div>
          <CommonText
            id="favorites-heading"
            as="h1"
            variant="h1"
            family="heading"
            weight="bold"
            color="text"
            className="text-3xl tracking-tight sm:text-4xl"
            style={{ fontSize: undefined }}
          >
            Favorites
          </CommonText>
          <CommonText as="p" variant="bodySm" color="textSecondary" className="mt-1">
            Recipes you have liked and saved for quick access
          </CommonText>
        </div>

        <div className="mt-8">
          {isLoading ? (
            <CardsSkeleton variant="recipe" count={5} />
          ) : error ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center gap-3 rounded-2xl border p-8 text-center"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              <CommonText variant="body" color="error" weight="medium">
                {error}
              </CommonText>
              <CommonButton variant="primary" size="sm" onClick={handleRetry}>
                Try Again
              </CommonButton>
            </div>
          ) : recipes.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center gap-3 rounded-2xl border p-12 text-center"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              <Heart
                className="h-10 w-10"
                style={{ color: colors.textMuted }}
                aria-hidden="true"
              />
              <CommonText variant="h3" color="text">
                No favorite recipes yet
              </CommonText>
              <CommonText variant="bodySm" color="textSecondary">
                Tap the heart icon on any recipe to save it here.
              </CommonText>
              <CommonButton
                variant="primary"
                size="sm"
                className="mt-2"
                onClick={() => navigate('/')}
              >
                Explore Recipes
              </CommonButton>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {recipes.map((recipe) => {
                const imageUrl = recipe.images?.[0]
                const totalMinutes =
                  (Number(recipe.preparationTime) || 0) + (Number(recipe.cookingTime) || 0)

                return (
                  <article
                    key={recipe.recipeId}
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      navigate(`/recipes/${recipe.recipeId}`, {
                        state: { recipe, isFavorited: true },
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        navigate(`/recipes/${recipe.recipeId}`, {
                          state: { recipe, isFavorited: true },
                        })
                      }
                    }}
                    className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173B2B]"
                    style={{
                      borderColor: colors.border,
                      boxShadow: `0 4px 12px ${colors.shadow}`,
                    }}
                  >
                    <div
                      className="relative aspect-[21/10] w-full overflow-hidden"
                      style={{ backgroundColor: colors.backgroundAlt }}
                    >
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={recipe.recipeTitle}
                          loading="lazy"
                          className="h-full w-full scale-110 object-cover transition-transform duration-300 group-hover:scale-115"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <UtensilsCrossed
                            className="h-7 w-7 opacity-40"
                            style={{ color: colors.textMuted }}
                            aria-hidden="true"
                          />
                        </div>
                      )}

                      <div className="absolute top-2 right-2">
                        <FavoriteRecipeButton
                          isFavorited
                          onClick={(e) => {
                            e.stopPropagation()
                            void handleRemoveFavorite(recipe.recipeId)
                          }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col gap-0.5 px-3.5 py-2.5">
                      <CommonText
                        as="h3"
                        variant="h3"
                        weight="bold"
                        color="text"
                        truncate
                        className="text-[15px] leading-snug"
                        style={{ fontSize: undefined }}
                      >
                        {recipe.recipeTitle}
                      </CommonText>

                      <CommonText
                        as="p"
                        variant="caption"
                        color="textSecondary"
                        truncate
                        className="text-[11px]"
                        style={{ fontSize: undefined }}
                      >
                        {recipe.cuisine} • {totalMinutes} mins • {recipe.difficulty}
                      </CommonText>

                      <div className="flex items-center gap-1 pt-0.5">
                        <Star
                          className="h-3 w-3 fill-[#EAB308] text-[#EAB308]"
                          aria-hidden="true"
                        />
                        <CommonText
                          as="span"
                          variant="caption"
                          color="textMuted"
                          className="text-[11px]"
                          style={{ fontSize: undefined }}
                        >
                          {recipe.servings} servings
                        </CommonText>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default Favorites
