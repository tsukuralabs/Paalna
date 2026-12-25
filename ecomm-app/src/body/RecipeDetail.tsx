import {
  Bookmark,
  Check,
  ChefHat,
  Clock,
  FolderPlus,
  MessageSquare,
  Pencil,
  Plus,
  Star,
  Trash2,
  UserCheck,
  UserPlus,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { CommonButton, CommonText, RecipeImage, Skeleton } from '../components'
import { BackButton, FavoriteRecipeButton } from '../components/buttons/Buttons'
import {
  addRecipeToCollection,
  createCollection,
  getMyCollections,
  removeRecipeFromCollection,
  type RecipeCollection,
} from '../services/collectionService'
import { addFavorite, getFavoriteRecipes, removeFavorite } from '../services/favoriteService'
import { deleteRecipe, getRecipeById, type Recipe } from '../services/recipeService'
import {
  followUser,
  getFollowStatus,
  unfollowUser,
} from '../services/socialService'
import {
  createReview,
  deleteReview,
  getRecipeReviews,
  updateReview,
  type RecipeReview,
  type ReviewPagination,
} from '../services/reviewService'
import { selectAuthToken, selectAuthUser } from '../store/authSlice'
import { useAppSelector } from '../store/hooks'
import { colors } from '../theme/colors'

interface LocationState {
  recipe?: Recipe
  isFavorited?: boolean
}

function getUserIdFromToken(token: string | null): number | null {
  if (!token) return null
  try {
    const payload = JSON.parse(atob(token.split('.')[1])) as { userId?: number | string }
    return payload.userId !== undefined ? Number(payload.userId) : null
  } catch {
    return null
  }
}

function formatReviewDate(dateString: string): string {
  const parsed = new Date(dateString)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function StarRatingSelector({
  value,
  hoverValue,
  onChange,
  onHover,
  disabled = false,
}: {
  value: number
  hoverValue: number | null
  onChange: (rating: number) => void
  onHover: (rating: number | null) => void
  disabled?: boolean
}) {
  const activeValue = hoverValue ?? value

  return (
    <div
      role="radiogroup"
      aria-label="Rating from 1 to 5 stars"
      className="inline-flex items-center gap-1"
    >
      {[1, 2, 3, 4, 5].map((starValue) => {
        const filled = starValue <= activeValue
        return (
          <button
            key={starValue}
            type="button"
            disabled={disabled}
            role="radio"
            aria-checked={value === starValue}
            aria-label={`${starValue} ${starValue === 1 ? 'star' : 'stars'}`}
            onClick={() => onChange(starValue)}
            onMouseEnter={() => onHover(starValue)}
            onMouseLeave={() => onHover(null)}
            className="cursor-pointer rounded-md p-0.5 transition-transform duration-100 hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Star
              className={
                filled
                  ? 'h-5 w-5 fill-[#EAB308] text-[#EAB308]'
                  : 'h-5 w-5 text-[#C8B9A6]'
              }
              aria-hidden="true"
            />
          </button>
        )
      })}
    </div>
  )
}

function StarRatingDisplay({ rating }: { rating: number }) {
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((starValue) => {
        const filled = starValue <= Math.round(rating)
        return (
          <Star
            key={starValue}
            className={
              filled
                ? 'h-3.5 w-3.5 fill-[#EAB308] text-[#EAB308]'
                : 'h-3.5 w-3.5 text-[#D8CBB8]'
            }
            aria-hidden="true"
          />
        )
      })}
    </div>
  )
}

const RecipeDetail = () => {
  const { recipeId } = useParams<{ recipeId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const token = useAppSelector(selectAuthToken)
  const currentUser = useAppSelector(selectAuthUser)

  const currentUserId =
    currentUser?.userId !== undefined
      ? Number(currentUser.userId)
      : getUserIdFromToken(token)

  const state = (location.state as LocationState | null) ?? null
  const preloadedRecipe =
    state?.recipe && String(state.recipe.recipeId) === String(recipeId)
      ? state.recipe
      : null

  const [fetchedRecipe, setFetchedRecipe] = useState<Recipe | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(!preloadedRecipe)
  const [error, setError] = useState<string | null>(null)
  const [isFavorited, setIsFavorited] = useState<boolean>(
    Boolean(state?.isFavorited ?? preloadedRecipe?.isFavorite),
  )

  const [isDeletingRecipe, setIsDeletingRecipe] = useState<boolean>(false)
  const [confirmDeleteRecipe, setConfirmDeleteRecipe] = useState<boolean>(false)
  const [recipeActionError, setRecipeActionError] = useState<string | null>(null)

  const [isFollowingAuthor, setIsFollowingAuthor] = useState<boolean>(false)
  const [authorFollowersCount, setAuthorFollowersCount] = useState<number | null>(null)
  const [isFollowLoading, setIsFollowLoading] = useState<boolean>(false)

  const [collectionsOpen, setCollectionsOpen] = useState<boolean>(false)
  const [collections, setCollections] = useState<RecipeCollection[]>([])
  const [collectionsLoading, setCollectionsLoading] = useState<boolean>(false)
  const [collectionBusyId, setCollectionBusyId] = useState<number | null>(null)
  const [newCollectionName, setNewCollectionName] = useState<string>('')
  const [isCreatingCollection, setIsCreatingCollection] = useState<boolean>(false)
  const [collectionMessage, setCollectionMessage] = useState<string | null>(null)
  const [collectionError, setCollectionError] = useState<string | null>(null)

  const [reviews, setReviews] = useState<RecipeReview[]>([])
  const [reviewsPagination, setReviewsPagination] = useState<ReviewPagination | null>(null)
  const [loadedReviewsRecipeId, setLoadedReviewsRecipeId] = useState<string | null>(null)
  const [reviewsReloadKey, setReviewsReloadKey] = useState<number>(0)
  const [isLoadingMoreReviews, setIsLoadingMoreReviews] = useState<boolean>(false)
  const [reviewsError, setReviewsError] = useState<string | null>(null)
  const isReviewsLoading = Boolean(recipeId) && loadedReviewsRecipeId !== recipeId

  const [ratingInput, setRatingInput] = useState<number>(0)
  const [hoverRating, setHoverRating] = useState<number | null>(null)
  const [commentInput, setCommentInput] = useState<string>('')
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false)
  const [reviewActionError, setReviewActionError] = useState<string | null>(null)
  const [reviewSuccessMessage, setReviewSuccessMessage] = useState<string | null>(null)

  const [editingReviewId, setEditingReviewId] = useState<number | null>(null)
  const [editRating, setEditRating] = useState<number>(5)
  const [editHoverRating, setEditHoverRating] = useState<number | null>(null)
  const [editComment, setEditComment] = useState<string>('')
  const [isUpdatingReview, setIsUpdatingReview] = useState<boolean>(false)
  const [deletingReviewId, setDeletingReviewId] = useState<number | null>(null)

  const recipe = preloadedRecipe ?? fetchedRecipe
  const authorUserId = recipe?.user?.userId ?? recipe?.author?.userId ?? recipe?.userId

  useEffect(() => {
    if (!authorUserId || !token) return
    let isCancelled = false

    getFollowStatus(authorUserId, token)
      .then((res) => {
        if (isCancelled) return
        setIsFollowingAuthor(res.isFollowing)
        setAuthorFollowersCount(res.followersCount)
      })
      .catch(() => undefined)

    return () => {
      isCancelled = true
    }
  }, [authorUserId, token])

  useEffect(() => {
    if (!recipeId) return

    let isCancelled = false

    if (!preloadedRecipe) {
      getRecipeById(recipeId, token)
        .then((response) => {
          if (isCancelled) return
          setFetchedRecipe(response.recipe)
          if (typeof response.recipe.isFavorite === 'boolean') {
            setIsFavorited(response.recipe.isFavorite)
          }
          setError(null)
        })
        .catch((err) => {
          if (isCancelled) return
          setError(err instanceof Error ? err.message : 'Unable to load recipe details.')
        })
        .finally(() => {
          if (!isCancelled) setIsLoading(false)
        })
    } else if (state?.isFavorited === undefined && preloadedRecipe.isFavorite === undefined) {
      getFavoriteRecipes(token)
        .then((res) => {
          if (isCancelled) return
          const matched = res.recipes.some(
            (fav) => String(fav.recipeId) === String(recipeId),
          )
          setIsFavorited(matched)
        })
        .catch(() => undefined)
    }

    return () => {
      isCancelled = true
    }
  }, [preloadedRecipe, recipeId, token, state?.isFavorited])

  useEffect(() => {
    if (!recipeId) return

    let isCancelled = false

    getRecipeReviews(recipeId, { page: 1, limit: 20 }, token)
      .then((response) => {
        if (isCancelled) return
        setReviews(response.reviews)
        setReviewsPagination(response.pagination)
        setReviewsError(null)
      })
      .catch((err) => {
        if (isCancelled) return
        setReviewsError(
          err instanceof Error ? err.message : 'Unable to load recipe reviews.',
        )
      })
      .finally(() => {
        if (!isCancelled) setLoadedReviewsRecipeId(recipeId)
      })

    return () => {
      isCancelled = true
    }
  }, [recipeId, token, reviewsReloadKey])

  const handleRetryReviews = () => {
    setLoadedReviewsRecipeId(null)
    setReviewsError(null)
    setReviewsReloadKey((prev) => prev + 1)
  }

  const myReview = useMemo(() => {
    if (currentUserId === null) return null
    return reviews.find((rev) => Number(rev.userId) === currentUserId) ?? null
  }, [reviews, currentUserId])

  const totalReviewsCount = reviewsPagination?.totalReviews ?? reviews.length
  const averageRating = useMemo(() => {
    if (reviews.length > 0) {
      const sum = reviews.reduce((acc, rev) => acc + (Number(rev.rating) || 0), 0)
      return sum / reviews.length
    }
    return typeof recipe?.rating === 'number' ? recipe.rating : null
  }, [reviews, recipe?.rating])

  const handleLoadMoreReviews = async () => {
    if (!recipeId || !reviewsPagination) return
    const nextPage = reviewsPagination.currentPage + 1
    setIsLoadingMoreReviews(true)
    setReviewsError(null)
    try {
      const response = await getRecipeReviews(
        recipeId,
        { page: nextPage, limit: reviewsPagination.pageSize || 20 },
        token,
      )
      setReviews((prev) => {
        const existingIds = new Set(prev.map((item) => item.reviewId))
        const fresh = response.reviews.filter((item) => !existingIds.has(item.reviewId))
        return [...prev, ...fresh]
      })
      setReviewsPagination(response.pagination)
    } catch (err) {
      setReviewsError(err instanceof Error ? err.message : 'Unable to load more reviews.')
    } finally {
      setIsLoadingMoreReviews(false)
    }
  }

  const handleCreateReview = async (e: FormEvent) => {
    e.preventDefault()
    if (!recipeId) return

    setReviewActionError(null)
    setReviewSuccessMessage(null)

    if (ratingInput < 1 || ratingInput > 5) {
      setReviewActionError('Please select a rating between 1 and 5 stars.')
      return
    }

    setIsSubmittingReview(true)

    try {
      const response = await createReview(
        recipeId,
        { rating: ratingInput, comment: commentInput },
        token,
      )
      const created: RecipeReview = {
        ...response.review,
        user: response.review.user ?? {
          userId: currentUserId ?? response.review.userId,
          username: currentUser?.username || 'You',
        },
      }
      setReviews((prev) => [created, ...prev])
      setReviewsPagination((prev) =>
        prev
          ? { ...prev, totalReviews: prev.totalReviews + 1 }
          : { totalReviews: 1, currentPage: 1, totalPages: 1, pageSize: 20 },
      )
      setRatingInput(0)
      setCommentInput('')
      setReviewSuccessMessage(response.message)
    } catch (err) {
      setReviewActionError(
        err instanceof Error ? err.message : 'Unable to submit your review.',
      )
    } finally {
      setIsSubmittingReview(false)
    }
  }

  const startEditingReview = (review: RecipeReview) => {
    setReviewActionError(null)
    setReviewSuccessMessage(null)
    setEditingReviewId(review.reviewId)
    setEditRating(review.rating)
    setEditHoverRating(null)
    setEditComment(review.comment ?? '')
  }

  const handleUpdateReview = async (e: FormEvent, reviewId: number) => {
    e.preventDefault()
    setReviewActionError(null)
    setReviewSuccessMessage(null)
    setIsUpdatingReview(true)

    try {
      const response = await updateReview(
        reviewId,
        { rating: editRating, comment: editComment },
        token,
      )
      setReviews((prev) =>
        prev.map((item) =>
          item.reviewId === reviewId
            ? {
                ...item,
                ...response.review,
                user: item.user ?? response.review.user,
              }
            : item,
        ),
      )
      setEditingReviewId(null)
      setReviewSuccessMessage(response.message)
    } catch (err) {
      setReviewActionError(
        err instanceof Error ? err.message : 'Unable to update your review.',
      )
    } finally {
      setIsUpdatingReview(false)
    }
  }

  const handleDeleteReview = async (reviewId: number) => {
    setReviewActionError(null)
    setReviewSuccessMessage(null)
    setDeletingReviewId(reviewId)

    try {
      const response = await deleteReview(reviewId, token)
      setReviews((prev) => prev.filter((item) => item.reviewId !== reviewId))
      setReviewsPagination((prev) =>
        prev
          ? { ...prev, totalReviews: Math.max(0, prev.totalReviews - 1) }
          : null,
      )
      if (editingReviewId === reviewId) {
        setEditingReviewId(null)
      }
      setRatingInput(0)
      setReviewSuccessMessage(response.message)
    } catch (err) {
      setReviewActionError(
        err instanceof Error ? err.message : 'Unable to delete your review.',
      )
    } finally {
      setDeletingReviewId(null)
    }
  }

  const handleToggleCollections = async () => {
    const nextOpen = !collectionsOpen
    setCollectionsOpen(nextOpen)
    setCollectionError(null)
    setCollectionMessage(null)

    if (nextOpen && collections.length === 0) {
      setCollectionsLoading(true)
      try {
        const res = await getMyCollections({ page: 1, limit: 50 }, token)
        setCollections(res.collections)
      } catch (err) {
        setCollectionError(
          err instanceof Error ? err.message : 'Unable to load collections.',
        )
      } finally {
        setCollectionsLoading(false)
      }
    }
  }

  const handleToggleRecipeInCollection = async (collection: RecipeCollection) => {
    if (!recipe) return
    setCollectionError(null)
    setCollectionMessage(null)
    setCollectionBusyId(collection.collectionId)

    const isInCollection = Boolean(
      collection.recipes?.some((r) => Number(r.recipeId) === Number(recipe.recipeId)),
    )

    try {
      if (isInCollection) {
        await removeRecipeFromCollection(collection.collectionId, recipe.recipeId, token)
        setCollections((prev) =>
          prev.map((c) =>
            c.collectionId === collection.collectionId
              ? {
                  ...c,
                  recipes: (c.recipes ?? []).filter(
                    (r) => Number(r.recipeId) !== Number(recipe.recipeId),
                  ),
                }
              : c,
          ),
        )
        setCollectionMessage(`Removed from "${collection.collectionName}".`)
      } else {
        await addRecipeToCollection(collection.collectionId, recipe.recipeId, token)
        setCollections((prev) =>
          prev.map((c) =>
            c.collectionId === collection.collectionId
              ? { ...c, recipes: [...(c.recipes ?? []), recipe] }
              : c,
          ),
        )
        setCollectionMessage(`Saved to "${collection.collectionName}".`)
      }
    } catch (err) {
      setCollectionError(
        err instanceof Error ? err.message : 'Failed to update collection.',
      )
    } finally {
      setCollectionBusyId(null)
    }
  }

  const handleCreateCollectionAndSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!recipe) return
    const trimmed = newCollectionName.trim()
    if (!trimmed) return

    setCollectionError(null)
    setCollectionMessage(null)
    setIsCreatingCollection(true)
    try {
      const created = await createCollection(
        { collectionName: trimmed, recipeId: recipe.recipeId },
        token,
      )
      setCollections((prev) => [{ ...created, recipes: [recipe] }, ...prev])
      setNewCollectionName('')
      setCollectionMessage(`Created "${created.collectionName}" and saved recipe.`)
    } catch (err) {
      setCollectionError(
        err instanceof Error ? err.message : 'Failed to create collection.',
      )
    } finally {
      setIsCreatingCollection(false)
    }
  }

  const handleDeleteCurrentRecipe = async () => {
    if (!recipe) return
    setRecipeActionError(null)
    setIsDeletingRecipe(true)
    try {
      await deleteRecipe(recipe.recipeId, token)
      navigate('/my-recipes')
    } catch (err) {
      setRecipeActionError(
        err instanceof Error ? err.message : 'Failed to delete recipe.',
      )
      setIsDeletingRecipe(false)
    }
  }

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
  const extraImages = (recipe.images ?? []).slice(1).filter(Boolean)
  const totalTime = (Number(recipe.preparationTime) || 0) + (Number(recipe.cookingTime) || 0)
  const authorName =
    recipe.author?.username ||
    recipe.user?.username ||
    recipe.authorName ||
    `Chef #${recipe.userId}`
  const authorAvatar = recipe.user?.avatar || recipe.user?.profileImage || recipe.authorAvatar || null
  const isOwner = currentUserId !== null && Number(recipe.userId) === currentUserId
  const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : []
  const instructions = Array.isArray(recipe.instructions) ? recipe.instructions : []

  return (
    <section
      aria-labelledby="recipe-detail-heading"
      className="min-h-screen w-full px-6 py-8 pl-16 sm:px-10 sm:pl-16 lg:px-16"
      style={{ backgroundColor: colors.background }}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BackButton onClick={() => navigate(-1)} />

          <div className="flex flex-wrap items-center gap-2">
            {/* Save to Collection */}
            <div className="relative">
              <CommonButton
                type="button"
                variant="outline"
                size="sm"
                className="bg-[#FFFAF4]"
                leftIcon={<Bookmark className="h-4 w-4" aria-hidden="true" />}
                onClick={handleToggleCollections}
              >
                Save to Collection
              </CommonButton>

              {collectionsOpen && (
                <div
                  className="absolute right-0 z-30 mt-2 w-72 rounded-2xl border p-4 shadow-xl"
                  style={{
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  }}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <CommonText as="span" variant="label" weight="bold" color="text">
                      Your Collections
                    </CommonText>
                    <button
                      type="button"
                      onClick={() => setCollectionsOpen(false)}
                      className="cursor-pointer text-xs text-[#665F55] hover:text-[#211F1A]"
                    >
                      Close
                    </button>
                  </div>

                  {collectionError && (
                    <p className="mb-2 text-xs font-medium text-[#B84D3D]">
                      {collectionError}
                    </p>
                  )}
                  {collectionMessage && (
                    <p className="mb-2 text-xs font-medium text-[#3F7650]">
                      {collectionMessage}
                    </p>
                  )}

                  {collectionsLoading ? (
                    <div className="space-y-2 py-2">
                      <Skeleton rounded="md" className="h-8 w-full" />
                      <Skeleton rounded="md" className="h-8 w-full" />
                    </div>
                  ) : (
                    <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                      {collections.length === 0 ? (
                        <p className="py-2 text-xs text-[#665F55]">
                          No collections yet. Create one below!
                        </p>
                      ) : (
                        collections.map((col) => {
                          const hasRecipe = Boolean(
                            col.recipes?.some(
                              (r) => Number(r.recipeId) === Number(recipe.recipeId),
                            ),
                          )
                          return (
                            <button
                              key={col.collectionId}
                              type="button"
                              disabled={collectionBusyId === col.collectionId}
                              onClick={() => handleToggleRecipeInCollection(col)}
                              className="flex w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors hover:bg-[#F7EBDD] disabled:opacity-50"
                              style={{
                                borderColor: hasRecipe ? colors.primary : colors.border,
                                backgroundColor: hasRecipe ? '#E8F3EC' : '#FFFFFF',
                                color: colors.text,
                              }}
                            >
                              <span className="truncate">{col.collectionName}</span>
                              {hasRecipe ? (
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 text-[#173B2B]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Plus
                                  className="h-3.5 w-3.5 shrink-0 text-[#665F55]"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          )
                        })
                      )}
                    </div>
                  )}

                  <form
                    onSubmit={handleCreateCollectionAndSave}
                    className="mt-3 flex items-center gap-1.5 border-t pt-3"
                    style={{ borderColor: colors.border }}
                  >
                    <input
                      type="text"
                      value={newCollectionName}
                      onChange={(e) => setNewCollectionName(e.target.value)}
                      placeholder="New collection..."
                      className="min-w-0 flex-1 rounded-lg border bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#173B2B]"
                      style={{ borderColor: colors.border }}
                    />
                    <CommonButton
                      type="submit"
                      variant="primary"
                      size="sm"
                      isLoading={isCreatingCollection}
                      leftIcon={<FolderPlus className="h-3.5 w-3.5" />}
                    >
                      Add
                    </CommonButton>
                  </form>
                </div>
              )}
            </div>

            {isOwner && (
              <>
                <CommonButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() =>
                    navigate(`/recipes/${recipe.recipeId}/edit`, {
                      state: { recipe },
                    })
                  }
                >
                  Edit
                </CommonButton>

                {confirmDeleteRecipe ? (
                  <div className="flex items-center gap-1.5">
                    <CommonButton
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setConfirmDeleteRecipe(false)}
                    >
                      Cancel
                    </CommonButton>
                    <CommonButton
                      type="button"
                      variant="accent"
                      size="sm"
                      className="bg-[#B84D3D] hover:bg-[#9c3e30]"
                      isLoading={isDeletingRecipe}
                      onClick={handleDeleteCurrentRecipe}
                    >
                      Confirm Delete
                    </CommonButton>
                  </div>
                ) : (
                  <CommonButton
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border-[#E5D7C6] text-[#B84D3D] hover:bg-[#FDECEC]"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() => setConfirmDeleteRecipe(true)}
                  >
                    Delete
                  </CommonButton>
                )}
              </>
            )}
          </div>
        </div>

        {recipeActionError && (
          <div
            role="alert"
            className="rounded-xl border px-4 py-3 text-sm font-medium"
            style={{
              backgroundColor: '#FDECEC',
              borderColor: colors.error,
              color: colors.error,
            }}
          >
            {recipeActionError}
          </div>
        )}

        {/* Banner Image */}
        <div
          className="relative aspect-[21/9] w-full overflow-hidden rounded-2xl border"
          style={{
            backgroundColor: colors.backgroundAlt,
            borderColor: colors.border,
            boxShadow: `0 6px 20px ${colors.shadow}`,
          }}
        >
          <RecipeImage
            src={mainImage}
            alt={recipe.recipeTitle}
            loading="eager"
            className="h-full w-full object-cover"
            fallback={
              <div className="flex h-full w-full items-center justify-center">
                <UtensilsCrossed
                  className="h-12 w-12 opacity-40"
                  style={{ color: colors.textMuted }}
                  aria-hidden="true"
                />
              </div>
            }
          />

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

        {extraImages.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {extraImages.map((imgUrl, idx) => (
              <div
                key={idx}
                className="aspect-[16/10] overflow-hidden rounded-xl border"
                style={{ borderColor: colors.border, backgroundColor: colors.backgroundAlt }}
              >
                <RecipeImage
                  src={imgUrl}
                  alt={`${recipe.recipeTitle} photo ${idx + 2}`}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        )}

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
                {averageRating !== null ? averageRating.toFixed(1) : 'New'}
              </CommonText>
              <CommonText as="span" variant="bodySm" color="textSecondary">
                {totalReviewsCount > 0
                  ? `(${totalReviewsCount} ${totalReviewsCount === 1 ? 'review' : 'reviews'}) • ${recipe.cuisine}`
                  : `(${recipe.cuisine})`}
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

            {recipe.dietaryPreference && (
              <>
                <span style={{ color: colors.divider }} aria-hidden="true">|</span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  style={{ backgroundColor: '#E8F3EC', color: colors.primary }}
                >
                  {recipe.dietaryPreference}
                </span>
              </>
            )}
          </div>

          {/* Author */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => authorUserId && navigate(`/chefs/${authorUserId}`)}
              className="flex cursor-pointer items-center gap-3 text-left"
            >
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
                  className="text-sm leading-snug hover:underline"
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
                  {authorFollowersCount !== null
                    ? ` • ${authorFollowersCount} ${authorFollowersCount === 1 ? 'follower' : 'followers'}`
                    : ''}
                </CommonText>
              </div>
            </button>

            {!isOwner && authorUserId && (
              <CommonButton
                type="button"
                size="sm"
                variant={isFollowingAuthor ? 'outline' : 'primary'}
                isLoading={isFollowLoading}
                leftIcon={
                  isFollowingAuthor ? (
                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  )
                }
                onClick={async () => {
                  setIsFollowLoading(true)
                  try {
                    if (isFollowingAuthor) {
                      const res = await unfollowUser(authorUserId, token)
                      setIsFollowingAuthor(false)
                      setAuthorFollowersCount(res.followersCount)
                    } else {
                      const res = await followUser(authorUserId, token)
                      setIsFollowingAuthor(true)
                      setAuthorFollowersCount(res.followersCount)
                    }
                  } catch (err) {
                    setRecipeActionError(
                      err instanceof Error
                        ? err.message
                        : 'Unable to update follow status.',
                    )
                  } finally {
                    setIsFollowLoading(false)
                  }
                }}
              >
                {isFollowingAuthor ? 'Following' : 'Follow'}
              </CommonButton>
            )}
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
                    ? String(
                        (step as Record<string, unknown>).description ??
                          (step as Record<string, unknown>).instruction ??
                          '',
                      )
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

        {/* Ratings & Reviews */}
        <div
          className="space-y-6 border-t pt-8"
          style={{ borderColor: colors.divider }}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CommonText
                as="h2"
                variant="h2"
                family="heading"
                weight="bold"
                color="text"
                className="text-2xl"
                style={{ fontSize: undefined }}
              >
                Ratings &amp; Reviews
              </CommonText>
              <CommonText as="p" variant="bodySm" color="textSecondary">
                Share your experience with this recipe
              </CommonText>
            </div>

            <div
              className="inline-flex w-fit items-center gap-2.5 rounded-full border px-4 py-1.5"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              <Star
                className="h-4 w-4 fill-[#EAB308] text-[#EAB308]"
                aria-hidden="true"
              />
              <CommonText as="span" variant="numeric" weight="bold" color="text">
                {averageRating !== null ? averageRating.toFixed(1) : 'No ratings'}
              </CommonText>
              <CommonText as="span" variant="caption" color="textSecondary">
                ({totalReviewsCount} {totalReviewsCount === 1 ? 'review' : 'reviews'})
              </CommonText>
            </div>
          </div>

          {reviewActionError && (
            <div
              role="alert"
              className="rounded-xl border px-4 py-3 text-sm font-medium"
              style={{
                backgroundColor: '#FDECEC',
                borderColor: colors.error,
                color: colors.error,
              }}
            >
              {reviewActionError}
            </div>
          )}

          {reviewSuccessMessage && (
            <div
              role="status"
              className="rounded-xl border px-4 py-3 text-sm font-medium"
              style={{
                backgroundColor: '#E8F3EC',
                borderColor: colors.success,
                color: colors.primary,
              }}
            >
              {reviewSuccessMessage}
            </div>
          )}

          {/* Create Review Form (shown only when user has not reviewed this recipe yet) */}
          {!isReviewsLoading && !myReview && (
            <form
              onSubmit={handleCreateReview}
              className="space-y-4 rounded-2xl border p-5"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
              }}
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <CommonText as="h3" variant="h3" weight="bold" color="text">
                  Leave a Review
                </CommonText>
                <div className="flex items-center gap-2">
                  <CommonText as="span" variant="caption" color="textSecondary">
                    Your Rating:
                  </CommonText>
                  <StarRatingSelector
                    value={ratingInput}
                    hoverValue={hoverRating}
                    onChange={setRatingInput}
                    onHover={setHoverRating}
                    disabled={isSubmittingReview}
                  />
                </div>
              </div>

              <textarea
                rows={3}
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="How did it turn out? Share tips or feedback..."
                className="w-full resize-none rounded-xl border bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#173B2B]"
                style={{ borderColor: colors.border, color: colors.text }}
              />

              <div className="flex justify-end">
                <CommonButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSubmittingReview}
                >
                  Submit Review
                </CommonButton>
              </div>
            </form>
          )}

          {/* Reviews List */}
          {isReviewsLoading ? (
            <div className="space-y-3">
              <Skeleton rounded="xl" className="h-24 w-full" />
              <Skeleton rounded="xl" className="h-24 w-full" />
            </div>
          ) : reviewsError ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center gap-3 rounded-2xl border p-6 text-center"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              <CommonText variant="bodySm" color="error">
                {reviewsError}
              </CommonText>
              <CommonButton variant="primary" size="sm" onClick={handleRetryReviews}>
                Try Again
              </CommonButton>
            </div>
          ) : reviews.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border p-8 text-center"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              <MessageSquare
                className="h-8 w-8"
                style={{ color: colors.textMuted }}
                aria-hidden="true"
              />
              <CommonText variant="h3" color="text">
                No reviews yet
              </CommonText>
              <CommonText variant="bodySm" color="textSecondary">
                Be the first to rate and review this recipe!
              </CommonText>
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((review) => {
                const isOwnReview =
                  currentUserId !== null && Number(review.userId) === currentUserId
                const reviewerName =
                  review.user?.username ||
                  (isOwnReview ? currentUser?.username || 'You' : `Chef #${review.userId}`)
                const isEditing = editingReviewId === review.reviewId

                return (
                  <article
                    key={review.reviewId}
                    className="rounded-2xl border p-4 sm:p-5"
                    style={{
                      backgroundColor: isOwnReview ? '#FAF0E2' : colors.surface,
                      borderColor: colors.border,
                    }}
                  >
                    {isEditing ? (
                      <form
                        onSubmit={(e) => handleUpdateReview(e, review.reviewId)}
                        className="space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <CommonText as="span" variant="label" weight="bold" color="text">
                            Edit Your Review
                          </CommonText>
                          <StarRatingSelector
                            value={editRating}
                            hoverValue={editHoverRating}
                            onChange={setEditRating}
                            onHover={setEditHoverRating}
                            disabled={isUpdatingReview}
                          />
                        </div>

                        <textarea
                          rows={3}
                          value={editComment}
                          onChange={(e) => setEditComment(e.target.value)}
                          placeholder="Update your review comment..."
                          className="w-full resize-none rounded-xl border bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#173B2B]"
                          style={{ borderColor: colors.border, color: colors.text }}
                        />

                        <div className="flex items-center justify-end gap-2">
                          <CommonButton
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingReviewId(null)}
                            disabled={isUpdatingReview}
                          >
                            Cancel
                          </CommonButton>
                          <CommonButton
                            type="submit"
                            variant="primary"
                            size="sm"
                            isLoading={isUpdatingReview}
                          >
                            Save Changes
                          </CommonButton>
                        </div>
                      </form>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                              style={{
                                backgroundColor: colors.primary,
                                color: colors.textOnDark,
                              }}
                              aria-hidden="true"
                            >
                              {reviewerName.slice(0, 2).toUpperCase()}
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <CommonText
                                  as="span"
                                  variant="label"
                                  weight="bold"
                                  color="text"
                                >
                                  {reviewerName}
                                </CommonText>
                                {isOwnReview && (
                                  <span
                                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                    style={{
                                      backgroundColor: colors.primary,
                                      color: colors.textOnDark,
                                    }}
                                  >
                                    Your Review
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 pt-0.5">
                                <StarRatingDisplay rating={review.rating} />
                                {review.createdAt && (
                                  <CommonText
                                    as="span"
                                    variant="caption"
                                    color="textMuted"
                                  >
                                    {formatReviewDate(review.createdAt)}
                                  </CommonText>
                                )}
                              </div>
                            </div>
                          </div>

                          {isOwnReview && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEditingReview(review)}
                                aria-label="Edit your review"
                                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-[#E5D7C6]/60"
                                style={{ color: colors.text }}
                              >
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteReview(review.reviewId)}
                                disabled={deletingReviewId === review.reviewId}
                                aria-label="Delete your review"
                                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-[#FDECEC] disabled:opacity-50"
                                style={{ color: colors.error }}
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          )}
                        </div>

                        {review.comment && (
                          <CommonText
                            as="p"
                            variant="bodySm"
                            color="text"
                            className="leading-relaxed"
                          >
                            {review.comment}
                          </CommonText>
                        )}
                      </div>
                    )}
                  </article>
                )
              })}

              {reviewsPagination &&
                reviewsPagination.currentPage < reviewsPagination.totalPages && (
                  <div className="flex justify-center pt-2">
                    <CommonButton
                      type="button"
                      variant="outline"
                      size="sm"
                      isLoading={isLoadingMoreReviews}
                      onClick={handleLoadMoreReviews}
                    >
                      Load More Reviews
                    </CommonButton>
                  </div>
                )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default RecipeDetail
