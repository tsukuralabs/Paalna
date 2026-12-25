import {
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  MessageSquare,
  ShieldCheck,
  Star,
  Trash2,
  UserCheck,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { CommonButton, CommonText, RecipeImage, Skeleton } from '../components'
import {
  approveAdminUser,
  deleteAdminRecipe,
  deleteAdminReview,
  getAdminDashboardStats,
  getAdminRecipeDetails,
  getAdminRecipes,
  getAdminUserDetails,
  getAdminUsers,
  toggleUserBan,
  unapproveAdminUser,
  type AdminDashboardStats,
  type AdminPagination,
  type AdminRecipe,
  type AdminUser,
  type AdminUserDetails,
} from '../services/adminService'
import { selectAuthToken, selectAuthUser } from '../store/authSlice'
import { useAppSelector } from '../store/hooks'
import { colors } from '../theme/colors'
import { cn } from '../utils/cn'

type AdminTab = 'users' | 'recipes'

const AdminDashboard = () => {
  const token = useAppSelector(selectAuthToken)
  const currentUser = useAppSelector(selectAuthUser)

  const [activeTab, setActiveTab] = useState<AdminTab>('users')
  const [stats, setStats] = useState<AdminDashboardStats | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [usersPagination, setUsersPagination] = useState<AdminPagination | null>(null)
  const [usersPage, setUsersPage] = useState(1)

  const [recipes, setRecipes] = useState<AdminRecipe[]>([])
  const [recipesPagination, setRecipesPagination] = useState<AdminPagination | null>(null)
  const [recipesPage, setRecipesPage] = useState(1)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [busyUserId, setBusyUserId] = useState<number | null>(null)
  const [busyRecipeId, setBusyRecipeId] = useState<number | null>(null)
  const [busyReviewId, setBusyReviewId] = useState<number | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [inspectedUser, setInspectedUser] = useState<AdminUserDetails | null>(null)
  const [isLoadingUserDetail, setIsLoadingUserDetail] = useState(false)

  const [inspectedRecipe, setInspectedRecipe] = useState<AdminRecipe | null>(null)
  const [isLoadingRecipeDetail, setIsLoadingRecipeDetail] = useState(false)

  useEffect(() => {
    let isCancelled = false

    Promise.all([
      getAdminDashboardStats(token),
      getAdminUsers({ page: usersPage, limit: 15 }, token),
      getAdminRecipes({ page: recipesPage, limit: 15 }, token),
    ])
      .then(([statsData, usersData, recipesData]) => {
        if (isCancelled) return
        setStats(statsData)
        setUsers(usersData.users)
        setUsersPagination(usersData.pagination)
        setRecipes(recipesData.recipes)
        setRecipesPagination(recipesData.pagination)
        setError(null)
      })
      .catch((err) => {
        if (isCancelled) return
        setError(
          err instanceof Error ? err.message : 'Unable to load admin dashboard.',
        )
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })

    return () => {
      isCancelled = true
    }
  }, [token, usersPage, recipesPage, reloadKey])

  const handleRefresh = () => {
    setIsLoading(true)
    setError(null)
    setActionError(null)
    setStatusMessage(null)
    setReloadKey((prev) => prev + 1)
  }

  const handleToggleBan = async (targetUser: AdminUser) => {
    setActionError(null)
    setStatusMessage(null)
    setBusyUserId(targetUser.userId)
    try {
      const shouldBan = !targetUser.isBan
      const updated = await toggleUserBan(targetUser.userId, shouldBan, token)
      setUsers((prev) =>
        prev.map((u) => (u.userId === targetUser.userId ? updated : u)),
      )
      setStats((prev) => {
        if (!prev) return prev
        const bannedDelta = shouldBan ? 1 : -1
        const nextBanned = Math.max(0, prev.bannedUsers + bannedDelta)
        return {
          ...prev,
          bannedUsers: nextBanned,
          activeUsers: Math.max(0, prev.totalUsers - nextBanned),
        }
      })
      setStatusMessage(
        `${updated.username} has been ${shouldBan ? 'banned' : 'unbanned'}.`,
      )
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update user ban status.',
      )
    } finally {
      setBusyUserId(null)
    }
  }

  const handleToggleApprove = async (targetUser: AdminUser) => {
    setActionError(null)
    setStatusMessage(null)
    setBusyUserId(targetUser.userId)
    try {
      const isCurrentlyApproved = targetUser.isApproved !== false
      const updated = isCurrentlyApproved
        ? await unapproveAdminUser(targetUser.userId, token)
        : await approveAdminUser(targetUser.userId, token)

      setUsers((prev) =>
        prev.map((u) => (u.userId === targetUser.userId ? updated : u)),
      )
      setStatusMessage(
        isCurrentlyApproved
          ? `Approval revoked for ${updated.username}.`
          : `${updated.username} has been approved.`,
      )
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update user approval.',
      )
    } finally {
      setBusyUserId(null)
    }
  }

  const handleInspectUser = async (userId: number) => {
    setActionError(null)
    setIsLoadingUserDetail(true)
    try {
      const details = await getAdminUserDetails(userId, token)
      setInspectedUser(details)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to load user details.',
      )
    } finally {
      setIsLoadingUserDetail(false)
    }
  }

  const handleInspectRecipe = async (recipeId: number) => {
    setActionError(null)
    setIsLoadingRecipeDetail(true)
    try {
      const details = await getAdminRecipeDetails(recipeId, token)
      setInspectedRecipe(details)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to load recipe details.',
      )
    } finally {
      setIsLoadingRecipeDetail(false)
    }
  }

  const handleDeleteRecipe = async (recipeId: number) => {
    setActionError(null)
    setStatusMessage(null)
    setBusyRecipeId(recipeId)
    try {
      await deleteAdminRecipe(recipeId, token)
      setRecipes((prev) => prev.filter((r) => r.recipeId !== recipeId))
      setStats((prev) =>
        prev ? { ...prev, totalRecipes: Math.max(0, prev.totalRecipes - 1) } : prev,
      )
      if (inspectedRecipe?.recipeId === recipeId) {
        setInspectedRecipe(null)
      }
      setStatusMessage('Recipe removed successfully.')
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete recipe.')
    } finally {
      setBusyRecipeId(null)
    }
  }

  const handleDeleteReview = async (reviewId: number) => {
    setActionError(null)
    setStatusMessage(null)
    setBusyReviewId(reviewId)
    try {
      await deleteAdminReview(reviewId, token)
      setInspectedRecipe((prev) =>
        prev
          ? {
              ...prev,
              reviews: (prev.reviews ?? []).filter((r) => r.reviewId !== reviewId),
            }
          : prev,
      )
      setStats((prev) =>
        prev ? { ...prev, totalReviews: Math.max(0, prev.totalReviews - 1) } : prev,
      )
      setStatusMessage('Inappropriate review removed successfully.')
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete review.')
    } finally {
      setBusyReviewId(null)
    }
  }

  const statCards = stats
    ? [
        { label: 'Total Users', value: stats.totalUsers, icon: Users },
        { label: 'Active Users', value: stats.activeUsers, icon: UserCheck },
        { label: 'Banned Users', value: stats.bannedUsers, icon: Ban },
        { label: 'Total Recipes', value: stats.totalRecipes, icon: UtensilsCrossed },
        { label: 'Total Reviews', value: stats.totalReviews, icon: MessageSquare },
        { label: 'Total Favorites', value: stats.totalFavorites, icon: Heart },
      ]
    : []

  return (
    <section
      aria-labelledby="admin-dashboard-heading"
      className="min-h-screen w-full px-6 py-10 pl-16 sm:px-10 sm:pl-16 lg:px-12 lg:pl-16"
      style={{ backgroundColor: colors.background }}
    >
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-[#D9BD7A] bg-[#F7EBDD] px-3 py-0.5 text-xs font-semibold text-[#173B2B]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Admin Control Center
            </div>
            <CommonText
              id="admin-dashboard-heading"
              as="h1"
              variant="h1"
              family="heading"
              weight="bold"
              color="text"
              className="text-3xl tracking-tight sm:text-4xl"
              style={{ fontSize: undefined }}
            >
              Dashboard
            </CommonText>
            <CommonText as="p" variant="bodySm" color="textSecondary" className="mt-1">
              Platform statistics, user approvals &amp; bans, and content moderation
            </CommonText>
          </div>

          <CommonButton variant="outline" size="sm" onClick={handleRefresh}>
            Refresh Data
          </CommonButton>
        </div>

        {error ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 rounded-2xl border p-8 text-center"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <CommonText variant="body" color="error" weight="medium">
              {error}
            </CommonText>
            <CommonButton variant="primary" size="sm" onClick={handleRefresh}>
              Try Again
            </CommonButton>
          </div>
        ) : (
          <>
            {/* KPI Stats Grid */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {isLoading
                ? Array.from({ length: 6 }).map((_, idx) => (
                    <Skeleton key={idx} rounded="2xl" className="h-28 w-full" />
                  ))
                : statCards.map((card) => {
                    const Icon = card.icon
                    return (
                      <div
                        key={card.label}
                        className="flex flex-col justify-between rounded-2xl border p-4"
                        style={{
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <CommonText
                            as="span"
                            variant="caption"
                            color="textSecondary"
                            className="font-medium"
                          >
                            {card.label}
                          </CommonText>
                          <Icon
                            className="h-4 w-4"
                            style={{ color: colors.primary }}
                            aria-hidden="true"
                          />
                        </div>
                        <CommonText
                          as="p"
                          variant="numeric"
                          weight="bold"
                          color="text"
                          className="mt-3 text-2xl"
                          style={{ fontSize: undefined }}
                        >
                          {card.value}
                        </CommonText>
                      </div>
                    )
                  })}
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

            {statusMessage && (
              <div
                role="status"
                className="rounded-xl border px-4 py-3 text-sm font-medium"
                style={{
                  backgroundColor: '#E8F3EC',
                  borderColor: colors.success,
                  color: colors.primary,
                }}
              >
                {statusMessage}
              </div>
            )}

            {/* Tabs: Users / Recipes */}
            <div>
              <div className="mb-4 flex gap-2">
                {(
                  [
                    {
                      id: 'users',
                      label: `Users (${usersPagination?.totalUsers ?? users.length})`,
                    },
                    {
                      id: 'recipes',
                      label: `Recipes (${recipesPagination?.totalRecipes ?? recipes.length})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm',
                      activeTab === tab.id
                        ? 'border-[#173B2B] bg-[#173B2B] text-[#FFF8EF]'
                        : 'border-[#E5D7C6] bg-[#FFFAF4] text-[#211F1A] hover:bg-[#F7EBDD]',
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {isLoading ? (
                <div className="space-y-3">
                  <Skeleton rounded="xl" className="h-16 w-full" />
                  <Skeleton rounded="xl" className="h-16 w-full" />
                  <Skeleton rounded="xl" className="h-16 w-full" />
                </div>
              ) : activeTab === 'users' ? (
                <div className="space-y-4">
                  <div
                    className="overflow-hidden rounded-2xl border"
                    style={{
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    }}
                  >
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead
                          className="border-b text-xs uppercase"
                          style={{
                            backgroundColor: colors.backgroundAlt,
                            borderColor: colors.border,
                            color: colors.textSecondary,
                          }}
                        >
                          <tr>
                            <th className="px-4 py-3">User</th>
                            <th className="px-4 py-3">Email</th>
                            <th className="px-4 py-3">Role</th>
                            <th className="px-4 py-3">Approval</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5D7C6]">
                          {users.map((u) => {
                            const isSelf = Number(currentUser?.userId) === Number(u.userId)
                            const isApproved = u.isApproved !== false
                            return (
                              <tr key={u.userId}>
                                <td className="px-4 py-3 font-medium" style={{ color: colors.text }}>
                                  {u.username}
                                </td>
                                <td className="px-4 py-3" style={{ color: colors.textSecondary }}>
                                  {u.email}
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={cn(
                                      'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                                      u.isAdmin
                                        ? 'bg-[#173B2B] text-[#FFF8EF]'
                                        : 'bg-[#F7EBDD] text-[#211F1A]',
                                    )}
                                  >
                                    {u.isAdmin ? 'Admin' : 'User'}
                                  </span>
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={cn(
                                      'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                                      isApproved
                                        ? 'bg-[#E8F3EC] text-[#173B2B]'
                                        : 'bg-[#FDF4E3] text-[#C58A35]',
                                    )}
                                  >
                                    {isApproved ? 'Approved' : 'Pending'}
                                  </span>
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={cn(
                                      'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                                      u.isBan
                                        ? 'bg-[#FDECEC] text-[#B84D3D]'
                                        : 'bg-[#E8F3EC] text-[#173B2B]',
                                    )}
                                  >
                                    {u.isBan ? 'Banned' : 'Active'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => void handleInspectUser(u.userId)}
                                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#173B2B] hover:bg-[#F7EBDD]"
                                    >
                                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                      View
                                    </button>
                                    {!isSelf && !u.isAdmin && (
                                      <CommonButton
                                        variant={isApproved ? 'outline' : 'primary'}
                                        size="sm"
                                        isLoading={busyUserId === u.userId}
                                        leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                                        onClick={() => void handleToggleApprove(u)}
                                      >
                                        {isApproved ? 'Revoke' : 'Approve'}
                                      </CommonButton>
                                    )}
                                    {!isSelf && (
                                      <CommonButton
                                        variant={u.isBan ? 'secondary' : 'outline'}
                                        size="sm"
                                        isLoading={busyUserId === u.userId}
                                        onClick={() => void handleToggleBan(u)}
                                      >
                                        {u.isBan ? 'Unban' : 'Ban'}
                                      </CommonButton>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {usersPagination && usersPagination.totalPages > 1 && (
                    <div className="flex items-center justify-center gap-3">
                      <CommonButton
                        variant="outline"
                        size="sm"
                        disabled={usersPage <= 1}
                        leftIcon={<ChevronLeft className="h-4 w-4" />}
                        onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </CommonButton>
                      <CommonText variant="bodySm" color="textSecondary">
                        Page {usersPagination.currentPage} of {usersPagination.totalPages}
                      </CommonText>
                      <CommonButton
                        variant="outline"
                        size="sm"
                        disabled={usersPage >= usersPagination.totalPages}
                        rightIcon={<ChevronRight className="h-4 w-4" />}
                        onClick={() =>
                          setUsersPage((p) => Math.min(usersPagination.totalPages, p + 1))
                        }
                      >
                        Next
                      </CommonButton>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div
                    className="overflow-hidden rounded-2xl border"
                    style={{
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    }}
                  >
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead
                          className="border-b text-xs uppercase"
                          style={{
                            backgroundColor: colors.backgroundAlt,
                            borderColor: colors.border,
                            color: colors.textSecondary,
                          }}
                        >
                          <tr>
                            <th className="px-4 py-3">Title</th>
                            <th className="px-4 py-3">Cuisine &amp; Dietary</th>
                            <th className="px-4 py-3">Author</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5D7C6]">
                          {recipes.map((recipe) => (
                            <tr key={recipe.recipeId}>
                              <td className="px-4 py-3 font-medium" style={{ color: colors.text }}>
                                {recipe.recipeTitle}
                              </td>
                              <td className="px-4 py-3" style={{ color: colors.textSecondary }}>
                                {recipe.cuisine} • {recipe.difficulty}
                                {recipe.dietaryPreference ? ` • ${recipe.dietaryPreference}` : ''}
                              </td>
                              <td className="px-4 py-3" style={{ color: colors.textSecondary }}>
                                {recipe.author?.username || `Chef #${recipe.userId}`}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => void handleInspectRecipe(recipe.recipeId)}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#173B2B] hover:bg-[#F7EBDD]"
                                  >
                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                    Moderate
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyRecipeId === recipe.recipeId}
                                    onClick={() => void handleDeleteRecipe(recipe.recipeId)}
                                    aria-label={`Delete ${recipe.recipeTitle}`}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#B84D3D] hover:bg-[#FDECEC] disabled:opacity-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {recipesPagination && recipesPagination.totalPages > 1 && (
                    <div className="flex items-center justify-center gap-3">
                      <CommonButton
                        variant="outline"
                        size="sm"
                        disabled={recipesPage <= 1}
                        leftIcon={<ChevronLeft className="h-4 w-4" />}
                        onClick={() => setRecipesPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </CommonButton>
                      <CommonText variant="bodySm" color="textSecondary">
                        Page {recipesPagination.currentPage} of {recipesPagination.totalPages}
                      </CommonText>
                      <CommonButton
                        variant="outline"
                        size="sm"
                        disabled={recipesPage >= recipesPagination.totalPages}
                        rightIcon={<ChevronRight className="h-4 w-4" />}
                        onClick={() =>
                          setRecipesPage((p) => Math.min(recipesPagination.totalPages, p + 1))
                        }
                      >
                        Next
                      </CommonButton>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* User Detail Modal */}
        {(inspectedUser || isLoadingUserDetail) && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="User details"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <div
              className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-2xl border p-6 shadow-2xl"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              <div className="mb-4 flex items-center justify-between border-b pb-3" style={{ borderColor: colors.border }}>
                <CommonText as="h3" variant="h3" weight="bold" color="text">
                  User Account Details
                </CommonText>
                <button
                  type="button"
                  onClick={() => setInspectedUser(null)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-[#F7EBDD]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isLoadingUserDetail || !inspectedUser ? (
                <div className="space-y-3">
                  <Skeleton rounded="md" className="h-6 w-1/2" />
                  <Skeleton rounded="xl" className="h-32 w-full" />
                </div>
              ) : (
                <div className="space-y-4 overflow-y-auto pr-1">
                  <div className="space-y-1 text-sm">
                    <p><strong>Username:</strong> {inspectedUser.username}</p>
                    <p><strong>Email:</strong> {inspectedUser.email}</p>
                    <p><strong>Phone:</strong> {inspectedUser.phoneNumber || '—'}</p>
                    <p>
                      <strong>Status:</strong>{' '}
                      {inspectedUser.isBan ? 'Banned' : inspectedUser.isApproved === false ? 'Pending Approval' : 'Active & Approved'}
                    </p>
                  </div>

                  <div>
                    <CommonText as="h4" variant="label" weight="bold" color="text" className="mb-2">
                      Contributed Recipes ({inspectedUser.recipes?.length ?? 0})
                    </CommonText>
                    {(inspectedUser.recipes ?? []).length === 0 ? (
                      <p className="text-xs text-[#665F55]">No recipes submitted.</p>
                    ) : (
                      <div className="space-y-2">
                        {(inspectedUser.recipes ?? []).map((r) => (
                          <div
                            key={r.recipeId}
                            className="flex items-center justify-between rounded-xl border bg-white px-3 py-2 text-xs"
                            style={{ borderColor: colors.border }}
                          >
                            <div>
                              <p className="font-semibold text-[#211F1A]">{r.recipeTitle}</p>
                              <p className="text-[#665F55]">{r.cuisine} • {r.difficulty}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setInspectedUser(null)
                                void handleInspectRecipe(r.recipeId)
                              }}
                              className="cursor-pointer font-semibold text-[#173B2B] hover:underline"
                            >
                              Inspect
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Recipe Moderation Modal */}
        {(inspectedRecipe || isLoadingRecipeDetail) && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Recipe moderation"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <div
              className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border p-6 shadow-2xl"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              <div className="mb-4 flex items-center justify-between border-b pb-3" style={{ borderColor: colors.border }}>
                <CommonText as="h3" variant="h3" weight="bold" color="text">
                  Content Moderation
                </CommonText>
                <button
                  type="button"
                  onClick={() => setInspectedRecipe(null)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-[#F7EBDD]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isLoadingRecipeDetail || !inspectedRecipe ? (
                <div className="space-y-3">
                  <Skeleton rounded="xl" className="h-40 w-full" />
                  <Skeleton rounded="md" className="h-6 w-2/3" />
                </div>
              ) : (
                <div className="space-y-4 overflow-y-auto pr-1">
                  {inspectedRecipe.images?.[0] && (
                    <RecipeImage
                      src={inspectedRecipe.images[0]}
                      alt={inspectedRecipe.recipeTitle}
                      className="aspect-[21/9] w-full rounded-xl object-cover"
                    />
                  )}

                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <CommonText as="h4" variant="h2" family="heading" weight="bold" color="text">
                        {inspectedRecipe.recipeTitle}
                      </CommonText>
                      <CommonText variant="caption" color="textSecondary">
                        By {inspectedRecipe.author?.username || `Chef #${inspectedRecipe.userId}`} • {inspectedRecipe.cuisine} • {inspectedRecipe.difficulty}
                        {inspectedRecipe.dietaryPreference ? ` • ${inspectedRecipe.dietaryPreference}` : ''}
                      </CommonText>
                    </div>

                    <CommonButton
                      variant="accent"
                      size="sm"
                      className="bg-[#B84D3D] hover:bg-[#9c3e30]"
                      isLoading={busyRecipeId === inspectedRecipe.recipeId}
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => void handleDeleteRecipe(inspectedRecipe.recipeId)}
                    >
                      Remove Recipe
                    </CommonButton>
                  </div>

                  {inspectedRecipe.description && (
                    <p className="text-sm text-[#211F1A]">{inspectedRecipe.description}</p>
                  )}

                  <div className="border-t pt-3" style={{ borderColor: colors.border }}>
                    <CommonText as="h5" variant="label" weight="bold" color="text" className="mb-2">
                      Reviews &amp; Comments ({inspectedRecipe.reviews?.length ?? 0})
                    </CommonText>
                    {(inspectedRecipe.reviews ?? []).length === 0 ? (
                      <p className="text-xs text-[#665F55]">No reviews on this recipe.</p>
                    ) : (
                      <div className="space-y-2">
                        {(inspectedRecipe.reviews ?? []).map((rev) => (
                          <div
                            key={rev.reviewId}
                            className="flex items-start justify-between gap-3 rounded-xl border bg-white p-3 text-xs"
                            style={{ borderColor: colors.border }}
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-[#211F1A]">
                                  {rev.user?.username || `User #${rev.userId}`}
                                </span>
                                <span className="inline-flex items-center gap-0.5 text-[#EAB308]">
                                  <Star className="h-3 w-3 fill-current" />
                                  {rev.rating}
                                </span>
                              </div>
                              {rev.comment && (
                                <p className="text-[#665F55]">{rev.comment}</p>
                              )}
                            </div>

                            <button
                              type="button"
                              disabled={busyReviewId === rev.reviewId}
                              onClick={() => void handleDeleteReview(rev.reviewId)}
                              aria-label="Remove inappropriate review"
                              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#B84D3D] hover:bg-[#FDECEC] disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export default AdminDashboard
