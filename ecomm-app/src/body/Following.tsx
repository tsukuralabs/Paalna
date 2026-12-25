import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Search,
  UserCheck,
  UserPlus,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CardsSkeleton, CommonButton, CommonText } from '../components'
import {
  discoverCreators,
  followUser,
  getFollowers,
  getFollowing,
  unfollowUser,
  type SocialPagination,
  type SocialUserSummary,
} from '../services/socialService'
import { selectAuthToken } from '../store/authSlice'
import { useAppSelector } from '../store/hooks'
import { colors } from '../theme/colors'
import { cn } from '../utils/cn'

type SocialTab = 'following' | 'followers' | 'discover'

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return name.slice(0, 2).toUpperCase()
}

const Following = () => {
  const navigate = useNavigate()
  const token = useAppSelector(selectAuthToken)

  const [activeTab, setActiveTab] = useState<SocialTab>('following')
  const [users, setUsers] = useState<SocialUserSummary[]>([])
  const [pagination, setPagination] = useState<SocialPagination>({
    currentPage: 1,
    totalPages: 1,
    pageSize: 18,
  })
  const [page, setPage] = useState<number>(1)
  const [searchInput, setSearchInput] = useState<string>('')
  const [appliedSearch, setAppliedSearch] = useState<string>('')

  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyUserId, setBusyUserId] = useState<number | null>(null)
  const [reloadKey, setReloadKey] = useState<number>(0)

  useEffect(() => {
    let isCancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        if (activeTab === 'following') {
          const res = await getFollowing({ page, limit: 18 }, token)
          if (isCancelled) return
          setUsers(res.following)
          setPagination(res.pagination)
        } else if (activeTab === 'followers') {
          const res = await getFollowers({ page, limit: 18 }, token)
          if (isCancelled) return
          setUsers(res.followers)
          setPagination(res.pagination)
        } else {
          const res = await discoverCreators(
            { page, limit: 18, q: appliedSearch || undefined },
            token,
          )
          if (isCancelled) return
          setUsers(res.creators)
          setPagination(res.pagination)
        }
      } catch (err) {
        if (isCancelled) return
        setError(err instanceof Error ? err.message : 'Unable to load chefs.')
      } finally {
        if (!isCancelled) setIsLoading(false)
      }
    }

    load()
    return () => {
      isCancelled = true
    }
  }, [activeTab, page, appliedSearch, token, reloadKey])

  const handleTabChange = (tab: SocialTab) => {
    setActiveTab(tab)
    setPage(1)
    setActionError(null)
  }

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault()
    setPage(1)
    setAppliedSearch(searchInput.trim())
  }

  const handleClearSearch = () => {
    setSearchInput('')
    setAppliedSearch('')
    setPage(1)
  }

  const handleToggleFollow = async (target: SocialUserSummary) => {
    setActionError(null)
    setBusyUserId(target.userId)

    try {
      if (target.isFollowing) {
        const res = await unfollowUser(target.userId, token)
        if (activeTab === 'following') {
          setUsers((prev) => prev.filter((u) => u.userId !== target.userId))
        } else {
          setUsers((prev) =>
            prev.map((u) =>
              u.userId === target.userId
                ? { ...u, isFollowing: false, followersCount: res.followersCount }
                : u,
            ),
          )
        }
      } else {
        const res = await followUser(target.userId, token)
        setUsers((prev) =>
          prev.map((u) =>
            u.userId === target.userId
              ? { ...u, isFollowing: true, followersCount: res.followersCount }
              : u,
          ),
        )
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update follow status.',
      )
    } finally {
      setBusyUserId(null)
    }
  }

  const totalCount =
    activeTab === 'following'
      ? (pagination.totalFollowing ?? users.length)
      : activeTab === 'followers'
        ? (pagination.totalFollowers ?? users.length)
        : (pagination.totalCreators ?? users.length)

  return (
    <section
      className="min-h-screen w-full px-6 py-10 pl-16 sm:px-10 sm:pl-16 lg:px-12 lg:pl-16"
      style={{ backgroundColor: colors.background }}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <Users className="h-6 w-6" style={{ color: colors.primary }} aria-hidden="true" />
              <CommonText
                as="h1"
                variant="h1"
                family="heading"
                weight="bold"
                color="text"
                className="text-3xl sm:text-4xl"
                style={{ fontSize: undefined }}
              >
                Chefs & Community
              </CommonText>
            </div>
            <CommonText as="p" variant="bodySm" color="textSecondary">
              Follow fellow food creators to track their new recipes and favorite picks.
            </CommonText>
          </div>

          <CommonButton
            variant="outline"
            size="sm"
            leftIcon={<Bell className="h-4 w-4" />}
            onClick={() => navigate('/activity')}
          >
            View Activity Feed
          </CommonButton>
        </div>

        {/* Tabs + Search */}
        <div
          className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderColor: colors.divider }}
        >
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'following', label: 'Following' },
                { id: 'followers', label: 'Followers' },
                { id: 'discover', label: 'Discover Chefs' },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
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
                  {tab.label}
                </button>
              )
            })}
          </div>

          {activeTab === 'discover' && (
            <form
              onSubmit={handleSearchSubmit}
              className="flex w-full items-center gap-2 sm:w-auto"
            >
              <div className="relative flex-1 sm:w-64">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                  style={{ color: colors.textMuted }}
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search chefs by name..."
                  className="w-full rounded-xl border bg-white py-2 pr-8 pl-9 text-sm outline-none focus:border-[#173B2B]"
                  style={{ borderColor: colors.border, color: colors.text }}
                />
                {searchInput && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={handleClearSearch}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#8F8578] hover:text-[#1D1C19]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <CommonButton type="submit" variant="primary" size="sm">
                Search
              </CommonButton>
            </form>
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

        {/* Content */}
        {isLoading ? (
          <CardsSkeleton count={6} />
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
        ) : users.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center rounded-2xl border px-6 py-14 text-center"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <Users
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
              {activeTab === 'following'
                ? 'Not following any chefs yet'
                : activeTab === 'followers'
                  ? 'No followers yet'
                  : 'No chefs found'}
            </CommonText>
            <CommonText
              as="p"
              variant="bodySm"
              color="textSecondary"
              className="mb-5 max-w-md"
            >
              {activeTab === 'following'
                ? 'Explore the community to follow food creators and see their latest recipes and reviews in your activity feed.'
                : activeTab === 'followers'
                  ? 'Share your recipes and reviews to connect with other cooks in the community.'
                  : 'Try another search term or check back soon for new creators.'}
            </CommonText>
            {activeTab === 'following' && (
              <CommonButton
                variant="primary"
                size="sm"
                leftIcon={<UserPlus className="h-4 w-4" />}
                onClick={() => handleTabChange('discover')}
              >
                Discover Chefs
              </CommonButton>
            )}
          </div>
        ) : (
          <>
            <CommonText as="p" variant="caption" color="textSecondary">
              Showing {users.length} of {totalCount}{' '}
              {totalCount === 1 ? 'creator' : 'creators'}
            </CommonText>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {users.map((creator) => (
                <article
                  key={creator.userId}
                  className="flex flex-col justify-between gap-4 rounded-2xl border p-5 transition-shadow hover:shadow-md"
                  style={{
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    boxShadow: `0 2px 10px ${colors.shadow}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/chefs/${creator.userId}`)}
                      className="flex min-w-0 cursor-pointer items-center gap-3 text-left"
                    >
                      <span
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                        style={{
                          backgroundColor: colors.primary,
                          color: colors.textOnDark,
                        }}
                        aria-hidden="true"
                      >
                        {getInitials(creator.username)}
                      </span>
                      <div className="min-w-0">
                        <CommonText
                          as="h2"
                          variant="label"
                          weight="bold"
                          color="text"
                          truncate
                          className="text-base hover:underline"
                          style={{ fontSize: undefined }}
                        >
                          {creator.username}
                        </CommonText>
                        <CommonText
                          as="p"
                          variant="caption"
                          color="textSecondary"
                          className="text-xs"
                          style={{ fontSize: undefined }}
                        >
                          @{creator.username.toLowerCase().replace(/\s+/g, '')}
                        </CommonText>
                      </div>
                    </button>

                    <CommonButton
                      type="button"
                      size="sm"
                      variant={creator.isFollowing ? 'outline' : 'primary'}
                      isLoading={busyUserId === creator.userId}
                      leftIcon={
                        creator.isFollowing ? (
                          <UserCheck className="h-3.5 w-3.5" />
                        ) : (
                          <UserPlus className="h-3.5 w-3.5" />
                        )
                      }
                      onClick={() => handleToggleFollow(creator)}
                    >
                      {creator.isFollowing ? 'Following' : 'Follow'}
                    </CommonButton>
                  </div>

                  <div
                    className="flex items-center justify-between border-t pt-3 text-xs"
                    style={{ borderColor: colors.border }}
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className="inline-flex items-center gap-1 font-medium"
                        style={{ color: colors.textSecondary }}
                      >
                        <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />
                        {creator.recipesCount}{' '}
                        {creator.recipesCount === 1 ? 'recipe' : 'recipes'}
                      </span>
                      <span
                        className="inline-flex items-center gap-1 font-medium"
                        style={{ color: colors.textSecondary }}
                      >
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {creator.followersCount}{' '}
                        {creator.followersCount === 1 ? 'follower' : 'followers'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/chefs/${creator.userId}`)}
                      className="cursor-pointer font-semibold hover:underline"
                      style={{ color: colors.primary }}
                    >
                      View Kitchen
                    </button>
                  </div>
                </article>
              ))}
            </div>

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
          </>
        )}
      </div>
    </section>
  )
}

export default Following
