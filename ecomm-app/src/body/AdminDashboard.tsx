import {
  Ban,
  Heart,
  MessageSquare,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { CommonButton, CommonText, Skeleton } from '../components'
import {
  deleteAdminRecipe,
  getAdminDashboardStats,
  getAdminRecipes,
  getAdminUsers,
  toggleUserBan,
  type AdminDashboardStats,
  type AdminRecipe,
  type AdminUser,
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
  const [recipes, setRecipes] = useState<AdminRecipe[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyUserId, setBusyUserId] = useState<number | null>(null)
  const [busyRecipeId, setBusyRecipeId] = useState<number | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let isCancelled = false

    Promise.all([
      getAdminDashboardStats(token),
      getAdminUsers({ page: 1, limit: 25 }, token),
      getAdminRecipes({ page: 1, limit: 25 }, token),
    ])
      .then(([statsData, usersData, recipesData]) => {
        if (isCancelled) return
        setStats(statsData)
        setUsers(usersData.users)
        setRecipes(recipesData.recipes)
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
  }, [token, reloadKey])

  const handleRefresh = () => {
    setIsLoading(true)
    setError(null)
    setActionError(null)
    setReloadKey((prev) => prev + 1)
  }

  const handleToggleBan = async (targetUser: AdminUser) => {
    setActionError(null)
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
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update user ban status.',
      )
    } finally {
      setBusyUserId(null)
    }
  }

  const handleDeleteRecipe = async (recipeId: number) => {
    setActionError(null)
    setBusyRecipeId(recipeId)
    try {
      await deleteAdminRecipe(recipeId, token)
      setRecipes((prev) => prev.filter((r) => r.recipeId !== recipeId))
      setStats((prev) =>
        prev ? { ...prev, totalRecipes: Math.max(0, prev.totalRecipes - 1) } : prev,
      )
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete recipe.')
    } finally {
      setBusyRecipeId(null)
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
              Platform statistics, user moderation, and recipe management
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

            {/* Tabs: Users / Recipes */}
            <div>
              <div className="mb-4 flex gap-2">
                {(
                  [
                    { id: 'users', label: `Users (${users.length})` },
                    { id: 'recipes', label: `Recipes (${recipes.length})` },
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
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5D7C6]">
                        {users.map((u) => {
                          const isSelf = Number(currentUser?.userId) === Number(u.userId)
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
                                    u.isBan
                                      ? 'bg-[#FDECEC] text-[#B84D3D]'
                                      : 'bg-[#E8F3EC] text-[#173B2B]',
                                  )}
                                >
                                  {u.isBan ? 'Banned' : 'Active'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                {!isSelf && (
                                  <CommonButton
                                    variant={u.isBan ? 'secondary' : 'outline'}
                                    size="sm"
                                    isLoading={busyUserId === u.userId}
                                    onClick={() => handleToggleBan(u)}
                                  >
                                    {u.isBan ? 'Unban' : 'Ban'}
                                  </CommonButton>
                                )}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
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
                          <th className="px-4 py-3">Cuisine</th>
                          <th className="px-4 py-3">Author</th>
                          <th className="px-4 py-3 text-right">Action</th>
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
                            </td>
                            <td className="px-4 py-3" style={{ color: colors.textSecondary }}>
                              {recipe.author?.username || `Chef #${recipe.userId}`}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                disabled={busyRecipeId === recipe.recipeId}
                                onClick={() => handleDeleteRecipe(recipe.recipeId)}
                                aria-label={`Delete ${recipe.recipeTitle}`}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#B84D3D] hover:bg-[#FDECEC] disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  )
}

export default AdminDashboard
