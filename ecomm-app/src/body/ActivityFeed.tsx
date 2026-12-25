import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageSquare,
  Star,
  UserPlus,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CardsSkeleton, CommonButton, CommonText, RecipeImage } from '../components'
import {
  getActivityFeed,
  type ActivityFeedItem,
  type SocialPagination,
} from '../services/socialService'
import { selectAuthToken } from '../store/authSlice'
import { useAppSelector } from '../store/hooks'
import { colors } from '../theme/colors'
import { cn } from '../utils/cn'

type FeedFilter = 'all' | 'recipes' | 'reviews'

function formatRelativeDate(dateString: string): string {
  const parsed = new Date(dateString)
  if (Number.isNaN(parsed.getTime())) return ''
  const diffMs = Date.now() - parsed.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays}d ago`
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return name.slice(0, 2).toUpperCase()
}

const ActivityFeed = () => {
  const navigate = useNavigate()
  const token = useAppSelector(selectAuthToken)

  const [filterType, setFilterType] = useState<FeedFilter>('all')
  const [page, setPage] = useState<number>(1)
  const [activities, setActivities] = useState<ActivityFeedItem[]>([])
  const [followingCount, setFollowingCount] = useState<number>(0)
  const [pagination, setPagination] = useState<SocialPagination>({
    totalActivities: 0,
    currentPage: 1,
    totalPages: 1,
    pageSize: 15,
  })
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState<number>(0)

  useEffect(() => {
    let isCancelled = false

    const loadFeed = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const res = await getActivityFeed(
          { page, limit: 15, type: filterType },
          token,
        )
        if (isCancelled) return
        setActivities(res.activities)
        setFollowingCount(res.followingCount)
        setPagination(res.pagination)
      } catch (err) {
        if (isCancelled) return
        setError(
          err instanceof Error ? err.message : 'Unable to load activity feed.',
        )
      } finally {
        if (!isCancelled) setIsLoading(false)
      }
    }

    loadFeed()
    return () => {
      isCancelled = true
    }
  }, [page, filterType, token, reloadKey])

  const handleFilterChange = (nextType: FeedFilter) => {
    setFilterType(nextType)
    setPage(1)
  }

  return (
    <section
      className="min-h-screen w-full px-6 py-10 pl-16 sm:px-10 sm:pl-16 lg:px-12 lg:pl-16"
      style={{ backgroundColor: colors.background }}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <Bell className="h-6 w-6" style={{ color: colors.primary }} aria-hidden="true" />
              <CommonText
                as="h1"
                variant="h1"
                family="heading"
                weight="bold"
                color="text"
                className="text-3xl sm:text-4xl"
                style={{ fontSize: undefined }}
              >
                Activity Feed
              </CommonText>
            </div>
            <CommonText as="p" variant="bodySm" color="textSecondary">
              Recent recipes and reviews from chefs you follow.
            </CommonText>
          </div>

          <CommonButton
            variant="outline"
            size="sm"
            leftIcon={<Users className="h-4 w-4" />}
            onClick={() => navigate('/following')}
          >
            Manage Following
          </CommonButton>
        </div>

        {/* Filter Pills */}
        <div
          className="flex flex-wrap items-center gap-2 border-b pb-4"
          style={{ borderColor: colors.divider }}
        >
          {(
            [
              { id: 'all', label: 'All Updates' },
              { id: 'recipes', label: 'New Recipes' },
              { id: 'reviews', label: 'Reviews & Ratings' },
            ] as const
          ).map((pill) => {
            const isActive = filterType === pill.id
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => handleFilterChange(pill.id)}
                className={cn(
                  'cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
                  isActive
                    ? 'text-[#FFF8EF]'
                    : 'border bg-[#FFFDF8] text-[#1D1C19] hover:bg-[#F7EBDD]',
                )}
                style={{
                  backgroundColor: isActive ? colors.primary : undefined,
                  borderColor: isActive ? colors.primary : colors.border,
                }}
              >
                {pill.label}
              </button>
            )
          })}
        </div>

        {/* Feed Body */}
        {isLoading ? (
          <CardsSkeleton count={4} />
        ) : error ? (
          <div
            className="rounded-2xl border p-6 text-center"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <CommonText as="p" variant="body" color="error" className="mb-3">
              {error}
            </CommonText>
            <CommonButton
              variant="primary"
              size="sm"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Try Again
            </CommonButton>
          </div>
        ) : activities.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center rounded-2xl border px-6 py-14 text-center"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <Bell
              className="mb-3 h-10 w-10 opacity-45"
              style={{ color: colors.textMuted }}
              aria-hidden="true"
            />
            <CommonText
              as="h2"
              variant="h3"
              family="heading"
              weight="bold"
              color="text"
              className="mb-1 text-xl"
              style={{ fontSize: undefined }}
            >
              {followingCount === 0
                ? 'Your activity feed is quiet'
                : 'No recent activity yet'}
            </CommonText>
            <CommonText
              as="p"
              variant="bodySm"
              color="textSecondary"
              className="mb-5 max-w-md"
            >
              {followingCount === 0
                ? 'Follow chefs and home cooks to see their newly published recipes and reviews right here.'
                : 'The chefs you follow have not posted new recipes or reviews in this category yet.'}
            </CommonText>
            <CommonButton
              variant="primary"
              size="sm"
              leftIcon={<UserPlus className="h-4 w-4" />}
              onClick={() => navigate('/following')}
            >
              {followingCount === 0 ? 'Discover Chefs to Follow' : 'Browse Chefs'}
            </CommonButton>
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((item) => {
              const actorName = item.actor?.username || `Chef #${item.actor?.userId}`
              const recipe = item.recipe
              const recipeImage = recipe?.images?.[0] ?? null
              const totalMinutes = recipe
                ? (Number(recipe.preparationTime) || 0) +
                  (Number(recipe.cookingTime) || 0)
                : 0

              return (
                <article
                  key={item.id}
                  className="rounded-2xl border p-5 transition-shadow hover:shadow-md"
                  style={{
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    boxShadow: `0 2px 10px ${colors.shadow}`,
                  }}
                >
                  {/* Actor Header */}
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => navigate(`/chefs/${item.actor.userId}`)}
                        className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-xs font-bold"
                        style={{
                          backgroundColor: colors.primary,
                          color: colors.textOnDark,
                        }}
                      >
                        {getInitials(actorName)}
                      </button>
                      <div className="min-w-0">
                        <p className="text-sm" style={{ color: colors.text }}>
                          <button
                            type="button"
                            onClick={() => navigate(`/chefs/${item.actor.userId}`)}
                            className="cursor-pointer font-bold hover:underline"
                          >
                            {actorName}
                          </button>{' '}
                          <span style={{ color: colors.textSecondary }}>
                            {item.type === 'recipe'
                              ? 'published a new recipe'
                              : 'reviewed a recipe'}
                          </span>
                        </p>
                        <CommonText
                          as="span"
                          variant="caption"
                          color="textMuted"
                          className="text-xs"
                          style={{ fontSize: undefined }}
                        >
                          {formatRelativeDate(item.createdAt)}
                        </CommonText>
                      </div>
                    </div>

                    <span
                      className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
                      style={{
                        backgroundColor:
                          item.type === 'recipe' ? '#E8F3EC' : '#FEF5E4',
                        color:
                          item.type === 'recipe'
                            ? colors.primary
                            : colors.warning,
                      }}
                    >
                      {item.type === 'recipe' ? (
                        <>
                          <UtensilsCrossed className="h-3 w-3" aria-hidden="true" />
                          Recipe
                        </>
                      ) : (
                        <>
                          <MessageSquare className="h-3 w-3" aria-hidden="true" />
                          Review
                        </>
                      )}
                    </span>
                  </div>

                  {/* Review Quote if review */}
                  {item.type === 'review' && item.review && (
                    <div
                      className="mb-3 rounded-xl border px-4 py-3"
                      style={{
                        backgroundColor: colors.backgroundAlt,
                        borderColor: colors.border,
                      }}
                    >
                      <div className="mb-1 flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <Star
                            key={starVal}
                            className={
                              starVal <= item.review!.rating
                                ? 'h-3.5 w-3.5 fill-[#EAB308] text-[#EAB308]'
                                : 'h-3.5 w-3.5 text-[#D8CBB8]'
                            }
                            aria-hidden="true"
                          />
                        ))}
                        <span
                          className="ml-1.5 text-xs font-semibold"
                          style={{ color: colors.text }}
                        >
                          {item.review.rating}/5
                        </span>
                      </div>
                      {item.review.comment && (
                        <CommonText
                          as="p"
                          variant="bodySm"
                          color="text"
                          className="italic"
                        >
                          “{item.review.comment}”
                        </CommonText>
                      )}
                    </div>
                  )}

                  {/* Linked Recipe Card */}
                  {recipe && (
                    <div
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
                      className="flex cursor-pointer flex-col gap-3 rounded-xl border p-3 transition-colors hover:bg-[#F7EBDD]/60 sm:flex-row sm:items-center"
                      style={{ borderColor: colors.border }}
                    >
                      <div
                        className="h-24 w-full shrink-0 overflow-hidden rounded-lg sm:w-32"
                        style={{ backgroundColor: colors.backgroundAlt }}
                      >
                        <RecipeImage
                          src={recipeImage}
                          alt={recipe.recipeTitle}
                          className="h-full w-full object-cover"
                          fallback={
                            <div className="flex h-full w-full items-center justify-center">
                              <UtensilsCrossed
                                className="h-6 w-6 opacity-40"
                                style={{ color: colors.textMuted }}
                                aria-hidden="true"
                              />
                            </div>
                          }
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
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
                        {recipe.description && (
                          <CommonText
                            as="p"
                            variant="bodySm"
                            color="textSecondary"
                            className="line-clamp-2 text-xs"
                            style={{ fontSize: undefined }}
                          >
                            {recipe.description}
                          </CommonText>
                        )}
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                          <span style={{ color: colors.textSecondary }}>
                            {recipe.cuisine} • {recipe.difficulty}
                          </span>
                          <span
                            className="inline-flex items-center gap-1"
                            style={{ color: colors.textSecondary }}
                          >
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            {totalMinutes} mins
                          </span>
                          {typeof recipe.rating === 'number' && (
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <Star
                                className="h-3.5 w-3.5 fill-[#EAB308] text-[#EAB308]"
                                aria-hidden="true"
                              />
                              {recipe.rating.toFixed(1)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              )
            })}

            {pagination.totalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-3">
                <CommonButton
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  leftIcon={<ChevronLeft className="h-4 w-4" />}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </CommonButton>
                <CommonText variant="bodySm" color="textSecondary">
                  Page {pagination.currentPage} of {pagination.totalPages}
                </CommonText>
                <CommonButton
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  rightIcon={<ChevronRight className="h-4 w-4" />}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                >
                  Next
                </CommonButton>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

export default ActivityFeed
