import {
  Clock,
  Heart,
  Star,
  UserCheck,
  UserPlus,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CardsSkeleton, CommonButton, CommonText, RecipeImage, Skeleton } from '../components'
import { BackButton } from '../components/buttons/Buttons'
import { getUserFavorites } from '../services/favoriteService'
import { getUserRecipes, type Recipe } from '../services/recipeService'
import {
  followUser,
  getFollowStatus,
  unfollowUser,
  type ChefProfileInfo,
} from '../services/socialService'
import { selectAuthToken, selectAuthUser } from '../store/authSlice'
import { useAppSelector } from '../store/hooks'
import { colors } from '../theme/colors'
import { cn } from '../utils/cn'

type ProfileTab = 'recipes' | 'favorites'

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return name.slice(0, 2).toUpperCase()
}

const ChefProfile = () => {
  const { userId } = useParams<{ userId: string }>()
  const navigate = useNavigate()
  const token = useAppSelector(selectAuthToken)
  const currentUser = useAppSelector(selectAuthUser)

  const [chef, setChef] = useState<ChefProfileInfo | null>(null)
  const [isFollowing, setIsFollowing] = useState<boolean>(false)
  const [isFollowBusy, setIsFollowBusy] = useState<boolean>(false)

  const [activeTab, setActiveTab] = useState<ProfileTab>('recipes')
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [favorites, setFavorites] = useState<Recipe[]>([])

  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const isOwnProfile =
    currentUser?.userId !== undefined &&
    Number(currentUser.userId) === Number(userId)

  useEffect(() => {
    if (!userId) return
    let isCancelled = false

    const loadChef = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const [statusRes, recipesRes, favoritesRes] = await Promise.all([
          getFollowStatus(userId, token),
          getUserRecipes(userId, token, { page: 1, limit: 50 }),
          getUserFavorites(userId, token),
        ])
        if (isCancelled) return
        setChef(statusRes.user)
        setIsFollowing(statusRes.isFollowing)
        setRecipes(recipesRes.recipes)
        setFavorites(favoritesRes.recipes)
      } catch (err) {
        if (isCancelled) return
        setError(err instanceof Error ? err.message : 'Unable to load chef profile.')
      } finally {
        if (!isCancelled) setIsLoading(false)
      }
    }

    loadChef()
    return () => {
      isCancelled = true
    }
  }, [userId, token])

  const handleToggleFollow = async () => {
    if (!chef || isOwnProfile) return
    setActionError(null)
    setIsFollowBusy(true)
    try {
      if (isFollowing) {
        const res = await unfollowUser(chef.userId, token)
        setIsFollowing(false)
        setChef((prev) =>
          prev ? { ...prev, followersCount: res.followersCount } : prev,
        )
      } else {
        const res = await followUser(chef.userId, token)
        setIsFollowing(true)
        setChef((prev) =>
          prev ? { ...prev, followersCount: res.followersCount } : prev,
        )
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update follow status.',
      )
    } finally {
      setIsFollowBusy(false)
    }
  }

  const displayedRecipes = activeTab === 'recipes' ? recipes : favorites

  return (
    <section
      className="min-h-screen w-full px-6 py-10 pl-16 sm:px-10 sm:pl-16 lg:px-12 lg:pl-16"
      style={{ backgroundColor: colors.background }}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <BackButton onClick={() => navigate(-1)} />

        {isLoading ? (
          <div className="space-y-6">
            <Skeleton rounded="2xl" className="h-36 w-full" />
            <CardsSkeleton count={6} />
          </div>
        ) : error || !chef ? (
          <div
            className="rounded-2xl border p-8 text-center"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <CommonText as="p" variant="body" color="error" className="mb-3">
              {error || 'Chef not found.'}
            </CommonText>
            <CommonButton
              variant="primary"
              size="sm"
              onClick={() => navigate('/following')}
            >
              Back to Chefs
            </CommonButton>
          </div>
        ) : (
          <>
            {/* Chef Header Card */}
            <div
              className="flex flex-col gap-5 rounded-2xl border p-6 sm:flex-row sm:items-center sm:justify-between"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                boxShadow: `0 4px 16px ${colors.shadow}`,
              }}
            >
              <div className="flex items-center gap-4">
                <span
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-xl font-bold"
                  style={{
                    backgroundColor: colors.primary,
                    color: colors.textOnDark,
                  }}
                >
                  {getInitials(chef.username)}
                </span>
                <div className="space-y-1">
                  <CommonText
                    as="h1"
                    variant="h1"
                    family="heading"
                    weight="bold"
                    color="text"
                    className="text-2xl sm:text-3xl"
                    style={{ fontSize: undefined }}
                  >
                    {chef.username}
                  </CommonText>
                  <div
                    className="flex flex-wrap items-center gap-4 text-xs sm:text-sm"
                    style={{ color: colors.textSecondary }}
                  >
                    <span className="inline-flex items-center gap-1 font-medium">
                      <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                      {chef.recipesCount}{' '}
                      {chef.recipesCount === 1 ? 'recipe' : 'recipes'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Users className="h-4 w-4" aria-hidden="true" />
                      {chef.followersCount}{' '}
                      {chef.followersCount === 1 ? 'follower' : 'followers'}
                    </span>
                    <span>{chef.followingCount} following</span>
                  </div>
                </div>
              </div>

              {!isOwnProfile && (
                <CommonButton
                  type="button"
                  size="md"
                  variant={isFollowing ? 'outline' : 'primary'}
                  isLoading={isFollowBusy}
                  leftIcon={
                    isFollowing ? (
                      <UserCheck className="h-4 w-4" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )
                  }
                  onClick={handleToggleFollow}
                >
                  {isFollowing ? 'Following' : 'Follow Chef'}
                </CommonButton>
              )}
            </div>

            {actionError && (
              <div
                role="alert"
                className="rounded-xl border px-4 py-3 text-sm font-medium"
                style={{
                  backgroundColor: '#FDECEC',
                  borderColor: colors.error,
                  color: colors.error,
                }}
              >
                {actionError}
              </div>
            )}

            {/* Tabs */}
            <div
              className="flex items-center gap-2 border-b pb-4"
              style={{ borderColor: colors.divider }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('recipes')}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
                  activeTab === 'recipes'
                    ? 'text-[#FFF8EF]'
                    : 'border bg-[#FFFDF8] text-[#1D1C19] hover:bg-[#F7EBDD]',
                )}
                style={{
                  backgroundColor:
                    activeTab === 'recipes' ? colors.primary : undefined,
                  borderColor:
                    activeTab === 'recipes' ? colors.primary : colors.border,
                }}
              >
                <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                Recipes ({recipes.length})
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('favorites')}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
                  activeTab === 'favorites'
                    ? 'text-[#FFF8EF]'
                    : 'border bg-[#FFFDF8] text-[#1D1C19] hover:bg-[#F7EBDD]',
                )}
                style={{
                  backgroundColor:
                    activeTab === 'favorites' ? colors.primary : undefined,
                  borderColor:
                    activeTab === 'favorites' ? colors.primary : colors.border,
                }}
              >
                <Heart className="h-4 w-4" aria-hidden="true" />
                Favorite Recipes ({favorites.length})
              </button>
            </div>

            {displayedRecipes.length === 0 ? (
              <div
                className="rounded-2xl border p-10 text-center"
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                }}
              >
                <CommonText as="p" variant="bodySm" color="textSecondary">
                  {activeTab === 'recipes'
                    ? `${chef.username} has not published any recipes yet.`
                    : `${chef.username} has not saved any favorite recipes yet.`}
                </CommonText>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {displayedRecipes.map((recipe) => {
                  const totalMins =
                    (Number(recipe.preparationTime) || 0) +
                    (Number(recipe.cookingTime) || 0)
                  const thumb = recipe.images?.[0] ?? null

                  return (
                    <article
                      key={recipe.recipeId}
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        navigate(`/recipes/${recipe.recipeId}`, {
                          state: { recipe },
                        })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          navigate(`/recipes/${recipe.recipeId}`, {
                            state: { recipe },
                          })
                        }
                      }}
                      className="flex cursor-pointer flex-col overflow-hidden rounded-2xl border transition-shadow hover:shadow-md"
                      style={{
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        boxShadow: `0 2px 10px ${colors.shadow}`,
                      }}
                    >
                      <div
                        className="aspect-[16/10] w-full overflow-hidden"
                        style={{ backgroundColor: colors.backgroundAlt }}
                      >
                        <RecipeImage
                          src={thumb}
                          alt={recipe.recipeTitle}
                          className="h-full w-full object-cover"
                          fallback={
                            <div className="flex h-full w-full items-center justify-center">
                              <UtensilsCrossed
                                className="h-8 w-8 opacity-40"
                                style={{ color: colors.textMuted }}
                                aria-hidden="true"
                              />
                            </div>
                          }
                        />
                      </div>

                      <div className="flex flex-1 flex-col gap-1.5 p-4">
                        <CommonText
                          as="h3"
                          variant="h3"
                          family="heading"
                          weight="bold"
                          color="text"
                          truncate
                          className="text-lg"
                          style={{ fontSize: undefined }}
                        >
                          {recipe.recipeTitle}
                        </CommonText>
                        <CommonText
                          as="p"
                          variant="caption"
                          color="textSecondary"
                          truncate
                        >
                          {recipe.cuisine} • {recipe.difficulty}
                        </CommonText>
                        <div className="mt-auto flex items-center justify-between pt-2 text-xs">
                          <span
                            className="inline-flex items-center gap-1"
                            style={{ color: colors.textSecondary }}
                          >
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            {totalMins} mins
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <Star
                              className="h-3.5 w-3.5 fill-[#EAB308] text-[#EAB308]"
                              aria-hidden="true"
                            />
                            {typeof recipe.rating === 'number'
                              ? recipe.rating.toFixed(1)
                              : 'New'}
                          </span>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}

export default ChefProfile
