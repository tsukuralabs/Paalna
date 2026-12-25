import {
  Check,
  Heart,
  Mail,
  Pencil,
  Phone,
  ShieldCheck,
  Star,
  User as UserIcon,
  UtensilsCrossed,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CardsSkeleton, CommonButton, CommonText } from '../components'
import { FavoriteRecipeButton } from '../components/buttons/Buttons'
import { fetchProfile, updateProfile } from '../services/authService'
import { getUserFavorites, removeFavorite } from '../services/favoriteService'
import { getUserRecipes, type Recipe } from '../services/recipeService'
import { selectAuthToken, selectAuthUser, setUser } from '../store/authSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { colors } from '../theme/colors'
import { cn } from '../utils/cn'

type ProfileTab = 'contributed' | 'favorites'

const ProfileSettings = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const token = useAppSelector(selectAuthToken)
  const user = useAppSelector(selectAuthUser)

  const [username, setUsername] = useState(user?.username ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? '')

  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null)

  const [activeTab, setActiveTab] = useState<ProfileTab>('contributed')
  const [contributedRecipes, setContributedRecipes] = useState<Recipe[]>([])
  const [favoriteRecipes, setFavoriteRecipes] = useState<Recipe[]>([])
  const [isLoadingLists, setIsLoadingLists] = useState(true)
  const [listsError, setListsError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    let isCancelled = false

    fetchProfile(token)
      .then((profileUser) => {
        if (isCancelled) return
        dispatch(setUser(profileUser))
        setUsername(profileUser.username ?? '')
        setEmail(profileUser.email ?? '')
        setPhoneNumber(profileUser.phoneNumber ?? '')
      })
      .catch(() => undefined)

    return () => {
      isCancelled = true
    }
  }, [dispatch, token])

  useEffect(() => {
    if (!token || !user?.userId) return
    let isCancelled = false

    Promise.all([
      getUserRecipes(user.userId, token),
      getUserFavorites(user.userId, token),
    ])
      .then(([recipesRes, favoritesRes]) => {
        if (isCancelled) return
        setContributedRecipes(recipesRes.recipes)
        setFavoriteRecipes(favoritesRes.recipes)
        setListsError(null)
      })
      .catch((err) => {
        if (isCancelled) return
        setListsError(
          err instanceof Error ? err.message : 'Unable to load your recipes and favorites.',
        )
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingLists(false)
      })

    return () => {
      isCancelled = true
    }
  }, [token, user?.userId])

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setProfileError(null)
    setProfileSuccess(null)

    const cleanUsername = username.trim()
    const cleanEmail = email.trim()
    const cleanPhone = phoneNumber.trim()

    if (!cleanUsername || !cleanEmail || !cleanPhone) {
      setProfileError('Username, email, and phone number are required.')
      return
    }

    setIsSavingProfile(true)
    try {
      const res = await updateProfile(
        {
          username: cleanUsername,
          email: cleanEmail,
          phoneNumber: cleanPhone,
        },
        token,
      )
      dispatch(setUser(res.user))
      setProfileSuccess(res.message)
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'Failed to update profile.',
      )
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handleRemoveFavorite = async (recipeId: number) => {
    const previous = favoriteRecipes
    setFavoriteRecipes((prev) => prev.filter((r) => r.recipeId !== recipeId))
    try {
      await removeFavorite(recipeId, token)
    } catch {
      setFavoriteRecipes(previous)
    }
  }

  const displayedRecipes =
    activeTab === 'contributed' ? contributedRecipes : favoriteRecipes

  return (
    <section
      aria-labelledby="profile-settings-heading"
      className="min-h-screen w-full px-6 py-10 pl-16 sm:px-10 sm:pl-16 lg:px-12 lg:pl-16"
      style={{ backgroundColor: colors.background }}
    >
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-xl font-bold shadow-sm"
              style={{
                backgroundColor: colors.primary,
                color: colors.textOnDark,
              }}
              aria-hidden="true"
            >
              {(user?.username || 'CH').slice(0, 2).toUpperCase()}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CommonText
                  id="profile-settings-heading"
                  as="h1"
                  variant="h1"
                  family="heading"
                  weight="bold"
                  color="text"
                  className="text-3xl tracking-tight sm:text-4xl"
                  style={{ fontSize: undefined }}
                >
                  {user?.username || 'Your Profile'}
                </CommonText>
                {user?.isAdmin && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#173B2B] px-2.5 py-0.5 text-xs font-semibold text-[#FFF8EF]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Admin
                  </span>
                )}
              </div>
              <CommonText as="p" variant="bodySm" color="textSecondary">
                Manage your personal information, contributed recipes, and saved favorites
              </CommonText>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className="rounded-xl border px-4 py-2 text-center"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              <CommonText as="p" variant="numeric" weight="bold" color="text">
                {contributedRecipes.length}
              </CommonText>
              <CommonText as="span" variant="caption" color="textSecondary">
                Recipes
              </CommonText>
            </div>
            <div
              className="rounded-xl border px-4 py-2 text-center"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              <CommonText as="p" variant="numeric" weight="bold" color="text">
                {favoriteRecipes.length}
              </CommonText>
              <CommonText as="span" variant="caption" color="textSecondary">
                Favorites
              </CommonText>
            </div>
          </div>
        </div>

        {/* Profile Form Card */}
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-2xl border p-6"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}
        >
          <CommonText as="h2" variant="h3" weight="bold" color="text">
            Personal Information
          </CommonText>

          {profileError && (
            <div
              role="alert"
              className="rounded-xl border px-4 py-3 text-sm font-medium"
              style={{
                backgroundColor: '#FDECEC',
                borderColor: colors.error,
                color: colors.error,
              }}
            >
              {profileError}
            </div>
          )}

          {profileSuccess && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium"
              style={{
                backgroundColor: '#E8F3EC',
                borderColor: colors.success,
                color: colors.primary,
              }}
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              {profileSuccess}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="profile-username"
                className="mb-1.5 block text-xs font-medium"
                style={{ color: colors.text }}
              >
                Username
              </label>
              <div className="relative flex items-center">
                <UserIcon
                  className="pointer-events-none absolute left-3 h-4 w-4"
                  style={{ color: colors.textMuted }}
                />
                <input
                  id="profile-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="h-10 w-full rounded-lg border bg-white pr-3 pl-9 text-sm outline-none focus:border-[#173B2B]"
                  style={{ borderColor: colors.border, color: colors.text }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-1.5 block text-xs font-medium"
                style={{ color: colors.text }}
              >
                Email Address
              </label>
              <div className="relative flex items-center">
                <Mail
                  className="pointer-events-none absolute left-3 h-4 w-4"
                  style={{ color: colors.textMuted }}
                />
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 w-full rounded-lg border bg-white pr-3 pl-9 text-sm outline-none focus:border-[#173B2B]"
                  style={{ borderColor: colors.border, color: colors.text }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="mb-1.5 block text-xs font-medium"
                style={{ color: colors.text }}
              >
                Phone Number
              </label>
              <div className="relative flex items-center">
                <Phone
                  className="pointer-events-none absolute left-3 h-4 w-4"
                  style={{ color: colors.textMuted }}
                />
                <input
                  id="profile-phone"
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="h-10 w-full rounded-lg border bg-white pr-3 pl-9 text-sm outline-none focus:border-[#173B2B]"
                  style={{ borderColor: colors.border, color: colors.text }}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <CommonButton
              type="submit"
              variant="primary"
              size="md"
              isLoading={isSavingProfile}
            >
              Save Profile Changes
            </CommonButton>
          </div>
        </form>

        {/* Contributed & Favorite Recipes Tabs */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('contributed')}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm',
                  activeTab === 'contributed'
                    ? 'border-[#173B2B] bg-[#173B2B] text-[#FFF8EF]'
                    : 'border-[#E5D7C6] bg-[#FFFAF4] text-[#211F1A] hover:bg-[#F7EBDD]',
                )}
              >
                <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                Contributed Recipes ({contributedRecipes.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('favorites')}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm',
                  activeTab === 'favorites'
                    ? 'border-[#173B2B] bg-[#173B2B] text-[#FFF8EF]'
                    : 'border-[#E5D7C6] bg-[#FFFAF4] text-[#211F1A] hover:bg-[#F7EBDD]',
                )}
              >
                <Heart className="h-4 w-4" aria-hidden="true" />
                Favorite Recipes ({favoriteRecipes.length})
              </button>
            </div>

            {activeTab === 'contributed' && (
              <CommonButton
                variant="secondary"
                size="sm"
                onClick={() => navigate('/recipes/new')}
              >
                + New Recipe
              </CommonButton>
            )}
          </div>

          {isLoadingLists ? (
            <CardsSkeleton variant="recipe" count={4} />
          ) : listsError ? (
            <div
              role="alert"
              className="rounded-2xl border p-6 text-center"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              <CommonText variant="bodySm" color="error">
                {listsError}
              </CommonText>
            </div>
          ) : displayedRecipes.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border p-10 text-center"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              <CommonText variant="h3" color="text">
                {activeTab === 'contributed'
                  ? 'No contributed recipes yet'
                  : 'No favorite recipes yet'}
              </CommonText>
              <CommonText variant="bodySm" color="textSecondary">
                {activeTab === 'contributed'
                  ? 'Share your first recipe with the community!'
                  : 'Save recipes you love to quickly find them here.'}
              </CommonText>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {displayedRecipes.map((recipe) => {
                const imageUrl = recipe.images?.[0]
                const totalMinutes =
                  (Number(recipe.preparationTime) || 0) +
                  (Number(recipe.cookingTime) || 0)

                return (
                  <article
                    key={recipe.recipeId}
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      navigate(`/recipes/${recipe.recipeId}`, {
                        state: {
                          recipe,
                          isFavorited: activeTab === 'favorites' || recipe.isFavorite,
                        },
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        navigate(`/recipes/${recipe.recipeId}`, { state: { recipe } })
                      }
                    }}
                    className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-white transition-all hover:-translate-y-0.5 hover:shadow-md"
                    style={{ borderColor: colors.border }}
                  >
                    <div
                      className="relative aspect-[21/10] w-full overflow-hidden"
                      style={{ backgroundColor: colors.backgroundAlt }}
                    >
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={recipe.recipeTitle}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <UtensilsCrossed
                            className="h-7 w-7 opacity-40"
                            style={{ color: colors.textMuted }}
                          />
                        </div>
                      )}

                      {activeTab === 'favorites' && (
                        <div className="absolute top-2 right-2">
                          <FavoriteRecipeButton
                            isFavorited
                            onClick={(e) => {
                              e.stopPropagation()
                              void handleRemoveFavorite(recipe.recipeId)
                            }}
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col gap-1 px-3.5 py-2.5">
                      <CommonText
                        as="h3"
                        variant="h3"
                        weight="bold"
                        color="text"
                        truncate
                        className="text-[15px]"
                        style={{ fontSize: undefined }}
                      >
                        {recipe.recipeTitle}
                      </CommonText>
                      <CommonText variant="caption" color="textSecondary" truncate>
                        {recipe.cuisine} • {totalMinutes} mins • {recipe.difficulty}
                      </CommonText>

                      <div className="mt-1 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-[11px]">
                          <Star className="h-3 w-3 fill-[#EAB308] text-[#EAB308]" />
                          {typeof recipe.rating === 'number'
                            ? recipe.rating.toFixed(1)
                            : 'New'}
                        </span>

                        {activeTab === 'contributed' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`/recipes/${recipe.recipeId}/edit`, {
                                state: { recipe },
                              })
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium text-[#173B2B] hover:bg-[#F7EBDD]"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            Edit
                          </button>
                        )}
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

export default ProfileSettings
