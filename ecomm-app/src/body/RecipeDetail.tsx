import { ChefHat, Clock, Star, Utensils, UtensilsCrossed } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { CommonButton, CommonText, Skeleton } from '../components'
import { BackButton, FavoriteRecipeButton } from '../components/buttons/Buttons'
import { addFavorite, removeFavorite } from '../services/favoriteService'
import { getRecipeById, type Recipe } from '../services/recipeService'
import { selectAuthToken } from '../store/authSlice'
import { useAppSelector } from '../store/hooks'
import { colors } from '../theme/colors'

interface LocationState {
  recipe?: Recipe
  isFavorited?: boolean
}

const RecipeDetail = () => {
  const { recipeId } = useParams<{ recipeId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const token = useAppSelector(selectAuthToken)

  const state = (location.state as LocationState | null) ?? null
  const preloadedRecipe =
    state?.recipe && String(state.recipe.recipeId) === String(recipeId)
      ? state.recipe
      : null

  const [fetchedRecipe, setFetchedRecipe] = useState<Recipe | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(!preloadedRecipe)
  const [error, setError] = useState<string | null>(null)
  const [isFavorited, setIsFavorited] = useState<boolean>(Boolean(state?.isFavorited))

  const recipe = preloadedRecipe ?? fetchedRecipe

  useEffect(() => {
    if (preloadedRecipe || !recipeId) return

    let isCancelled = false

    getRecipeById(recipeId, token)
      .then((response) => {
        if (isCancelled) return
        setFetchedRecipe(response.recipe)
        setError(null)
      })
      .catch((err) => {
        if (isCancelled) return
        setError(err instanceof Error ? err.message : 'Unable to load recipe details.')
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })

    return () => {
      isCancelled = true
    }
  }, [preloadedRecipe, recipeId, token])

  if (isLoading) {
    return (
      <section
        className="min-h-screen w-full px-6 py-8 sm:px-10 lg:px-16"
        style={{ backgroundColor: colors.background }}
      >
        <div className="mx-auto max-w-4xl space-y-6">
          <BackButton isLoading />
          <Skeleton rounded="2xl" className="aspect-[21/9] w-full" />
          <Skeleton rounded="md" className="h-10 w-2/3" />
          <Skeleton rounded="md" className="h-5 w-1/2" />
          <div className="grid gap-8 md:grid-cols-2">
            <Skeleton rounded="xl" className="h-56 w-full" />
            <Skeleton rounded="xl" className="h-56 w-full" />
          </div>
        </div>
      </section>
    )
  }

  if (error || !recipe) {
    return (
      <section
        className="min-h-screen w-full px-6 py-8 sm:px-10 lg:px-16"
        style={{ backgroundColor: colors.background }}
      >
        <div className="mx-auto max-w-3xl space-y-6">
          <BackButton onClick={() => navigate('/')} />
          <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 rounded-2xl border p-10 text-center"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <CommonText variant="h3" color="error">
              {error || 'Recipe not found.'}
            </CommonText>
            <CommonButton variant="primary" size="sm" onClick={() => navigate('/')}>
              Go Home
            </CommonButton>
          </div>
        </div>
      </section>
    )
  }

  const mainImage = recipe.images?.[0] ?? null
  const totalTime = (Number(recipe.preparationTime) || 0) + (Number(recipe.cookingTime) || 0)
  const authorName = recipe.user?.username || recipe.authorName || `Chef #${recipe.userId}`
  const authorAvatar = recipe.user?.avatar || recipe.user?.profileImage || recipe.authorAvatar || null
  const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : []
  const instructions = Array.isArray(recipe.instructions) ? recipe.instructions : []

  return (
    <section
      aria-labelledby="recipe-detail-heading"
      className="min-h-screen w-full px-6 py-8 sm:px-10 lg:px-16"
      style={{ backgroundColor: colors.background }}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <BackButton onClick={() => navigate(-1)} />

        {/* Banner Image */}
        <div
          className="relative aspect-[21/9] w-full overflow-hidden rounded-2xl border"
          style={{
            backgroundColor: colors.backgroundAlt,
            borderColor: colors.border,
            boxShadow: `0 6px 20px ${colors.shadow}`,
          }}
        >
          {mainImage ? (
            <img
              src={mainImage}
              alt={recipe.recipeTitle}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <UtensilsCrossed
                className="h-12 w-12 opacity-40"
                style={{ color: colors.textMuted }}
                aria-hidden="true"
              />
            </div>
          )}

          <div className="absolute top-4 right-4">
            <FavoriteRecipeButton
              isFavorited={isFavorited}
              onClick={async () => {
                const next = !isFavorited
                setIsFavorited(next)
                try {
                  if (next) {
                    await addFavorite(recipe.recipeId, token)
                  } else {
                    await removeFavorite(recipe.recipeId, token)
                  }
                } catch {
                  setIsFavorited(!next)
                }
              }}
            />
          </div>
        </div>

        {/* Title, Description, Stats & Author */}
        <div className="space-y-4 pt-1">
          <CommonText
            id="recipe-detail-heading"
            as="h1"
            variant="display"
            family="heading"
            weight="bold"
            color="text"
            className="text-4xl leading-tight tracking-tight sm:text-5xl"
            style={{ fontSize: undefined }}
          >
            {recipe.recipeTitle}
          </CommonText>

          {recipe.description && (
            <CommonText
              as="p"
              variant="body"
              color="textSecondary"
              className="max-w-2xl text-base leading-relaxed"
              style={{ fontSize: undefined }}
            >
              {recipe.description}
            </CommonText>
          )}

          {/* Inline Stats Row */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-sm">
            <div className="flex items-center gap-1.5">
              <Star className="h-4 w-4 fill-[#EAB308] text-[#EAB308]" aria-hidden="true" />
              <CommonText as="span" variant="numeric" weight="bold" color="text">
                {typeof recipe.rating === 'number' ? recipe.rating.toFixed(1) : 'New'}
              </CommonText>
              <CommonText as="span" variant="bodySm" color="textSecondary">
                ({recipe.cuisine})
              </CommonText>
            </div>

            <span style={{ color: colors.divider }} aria-hidden="true">|</span>

            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" style={{ color: colors.text }} aria-hidden="true" />
              <CommonText as="span" variant="label" color="text">
                {totalTime} mins
              </CommonText>
            </div>

            <span style={{ color: colors.divider }} aria-hidden="true">|</span>

            <div className="flex items-center gap-1.5">
              <Utensils className="h-4 w-4" style={{ color: colors.text }} aria-hidden="true" />
              <CommonText as="span" variant="label" color="text">
                {recipe.servings} servings
              </CommonText>
            </div>

            <span style={{ color: colors.divider }} aria-hidden="true">|</span>

            <div className="flex items-center gap-1.5">
              <ChefHat className="h-4 w-4" style={{ color: colors.text }} aria-hidden="true" />
              <CommonText as="span" variant="label" color="text">
                {recipe.difficulty}
              </CommonText>
            </div>
          </div>

          {/* Author */}
          <div className="flex items-center gap-3 pt-2">
            {authorAvatar ? (
              <img
                src={authorAvatar}
                alt={authorName}
                className="h-11 w-11 rounded-full border object-cover"
                style={{ borderColor: colors.border }}
              />
            ) : (
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                style={{ backgroundColor: colors.primary, color: colors.textOnDark }}
                aria-hidden="true"
              >
                {authorName.slice(0, 2).toUpperCase()}
              </span>
            )}
            <div className="flex flex-col">
              <CommonText
                as="span"
                variant="label"
                weight="bold"
                color="text"
                className="text-sm leading-snug"
                style={{ fontSize: undefined }}
              >
                {authorName}
              </CommonText>
              <CommonText
                as="span"
                variant="caption"
                color="textSecondary"
                className="text-xs"
                style={{ fontSize: undefined }}
              >
                Food Creator
              </CommonText>
            </div>
          </div>
        </div>

        {/* Ingredients & Instructions */}
        <div
          className="grid gap-10 border-t pt-6 md:grid-cols-12"
          style={{ borderColor: colors.divider }}
        >
          <div className="md:col-span-5">
            <CommonText
              as="h2"
              variant="h2"
              family="heading"
              weight="bold"
              color="text"
              className="mb-4 text-2xl"
              style={{ fontSize: undefined }}
            >
              Ingredients
            </CommonText>

            <ul className="space-y-3">
              {ingredients.map((item, idx) => {
                const isObj = item && typeof item === 'object'
                const label = isObj
                  ? String((item as Record<string, unknown>).name ?? '')
                  : String(item)
                const amount = isObj
                  ? [
                    (item as Record<string, unknown>).quantity,
                    (item as Record<string, unknown>).unit,
                  ]
                    .filter(Boolean)
                    .join(' ')
                  : ''

                return (
                  <li key={idx} className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-2.5">
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border"
                        style={{ borderColor: colors.textMuted }}
                        aria-hidden="true"
                      />
                      <CommonText as="span" variant="bodySm" color="text">
                        {label}
                      </CommonText>
                    </span>
                    {amount && (
                      <CommonText
                        as="span"
                        variant="bodySm"
                        color="textSecondary"
                        className="shrink-0 font-medium"
                      >
                        {amount}
                      </CommonText>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="md:col-span-7">
            <CommonText
              as="h2"
              variant="h2"
              family="heading"
              weight="bold"
              color="text"
              className="mb-4 text-2xl"
              style={{ fontSize: undefined }}
            >
              Instructions
            </CommonText>

            <ol className="space-y-4">
              {instructions.map((step, idx) => {
                const text =
                  step && typeof step === 'object'
                    ? String((step as Record<string, unknown>).instruction ?? '')
                    : String(step)

                return (
                  <li key={idx} className="flex items-start gap-3.5">
                    <span
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      style={{ backgroundColor: colors.accent, color: colors.textOnDark }}
                    >
                      {idx + 1}
                    </span>
                    <CommonText as="p" variant="bodySm" color="text" className="leading-relaxed">
                      {text}
                    </CommonText>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}

export default RecipeDetail
