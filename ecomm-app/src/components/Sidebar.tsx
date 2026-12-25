import {
  Bell,
  Bookmark,
  ChefHat,
  Heart,
  Home,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { logout, selectAuthUser } from '../store/authSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { colors } from '../theme/colors'
import { cn } from '../utils/cn'
import { CommonText } from './common/CommonText'

type SidebarItemId =
  | 'dashboard'
  | 'kitchen'
  | 'recipes'
  | 'favorites'
  | 'collections'
  | 'following'
  | 'activity'
  | 'settings'

const ADMIN_DASHBOARD_ITEM: {
  id: SidebarItemId
  label: string
  icon: typeof Home
  path: string
} = {
  id: 'dashboard',
  label: 'Dashboard',
  icon: LayoutDashboard,
  path: '/dashboard',
}

const NAV_ITEMS: { id: SidebarItemId; label: string; icon: typeof Home; path: string }[] = [
  { id: 'kitchen', label: 'My Kitchen', icon: Home, path: '/' },
  { id: 'recipes', label: 'My Recipes', icon: UtensilsCrossed, path: '/my-recipes' },
  { id: 'favorites', label: 'Favorites', icon: Heart, path: '/favorites' },
  { id: 'collections', label: 'Collections', icon: Bookmark, path: '/collections' },
  { id: 'following', label: 'Following', icon: Users, path: '/following' },
  { id: 'activity', label: 'Activity', icon: Bell, path: '/activity' },
  { id: 'settings', label: 'Profile & Settings', icon: Settings, path: '/settings' },
]

export interface SidebarProps {
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
}

export function Sidebar({ isOpen, onOpen, onClose }: SidebarProps) {
  const user = useAppSelector(selectAuthUser)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const displayName = user?.username || 'Chef'
  const handle = `@${displayName.toLowerCase().replace(/\s+/g, '')}`
  const isAdmin = Boolean(user?.isAdmin || user?.role === 'admin')
  const visibleNavItems = isAdmin ? [ADMIN_DASHBOARD_ITEM, ...NAV_ITEMS] : NAV_ITEMS

  const handleSelect = (item: (typeof NAV_ITEMS)[number]) => {
    navigate(item.path)
    onClose()
  }

  const handleLogout = () => {
    onClose()
    dispatch(logout())
  }

  // On Home (/), Hero's ChefHat icon acts as the transparent sidebar toggle.
  // On other routes (e.g. /recipes/:id), show a transparent floating ChefHat icon.
  if (!isOpen) {
    if (pathname === '/') return null

    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label="Open sidebar"
        aria-expanded={false}
        className="fixed top-4 left-4 z-50 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-transparent transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173B2B]"
        style={{ color: colors.primary }}
      >
        <ChefHat className="h-6 w-6" aria-hidden="true" />
      </button>
    )
  }

  return (
    <>
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px] transition-opacity"
      />

      {/* Expanded Sidebar Drawer */}
      <aside
        aria-label="Sidebar navigation"
        className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col justify-between px-4 py-5 shadow-2xl"
        style={{
          backgroundColor: '#192E22',
          color: colors.textOnDark,
        }}
      >
        {/* Top Brand + Collapse Button */}
        <div>
          <div className="mb-6 flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <ChefHat
                className="h-6 w-6 shrink-0"
                style={{ color: colors.secondary }}
                aria-hidden="true"
              />
              <CommonText
                as="span"
                family="heading"
                weight="bold"
                color="textOnDark"
                className="text-base"
                style={{ fontSize: undefined }}
              >
                Recipe Haven
              </CommonText>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Collapse sidebar"
              aria-expanded={true}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#FFF8EF]/80 transition-colors hover:bg-[#314A3B] hover:text-[#FFF8EF]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Navigation Options */}
          <nav className="space-y-1.5">
            {visibleNavItems.map((item) => {
              const Icon = item.icon
              const isActive =
                item.path === '/'
                  ? pathname === '/'
                  : pathname === item.path

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[#364F40] text-[#FFF8EF]'
                      : 'text-[#FFF8EF]/85 hover:bg-[#273E30] hover:text-[#FFF8EF]',
                  )}
                >
                  <Icon
                    className="h-5 w-5 shrink-0"
                    style={{
                      color: isActive ? colors.secondary : '#FFF8EF',
                    }}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        {/* Bottom User Profile & Log Out */}
        <div className="space-y-4 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => {
              navigate('/settings')
              onClose()
            }}
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-[#273E30]"
          >
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold"
              style={{
                backgroundColor: colors.secondary,
                color: colors.primaryDark,
              }}
              aria-hidden="true"
            >
              {displayName.slice(0, 2).toUpperCase()}
            </span>

            <div className="min-w-0 flex-1">
              <CommonText
                as="p"
                variant="label"
                weight="semibold"
                color="textOnDark"
                truncate
                className="text-sm leading-tight"
                style={{ fontSize: undefined }}
              >
                {displayName}
              </CommonText>
              <CommonText
                as="p"
                variant="caption"
                truncate
                className="text-xs text-[#FFF8EF]/65"
                style={{ fontSize: undefined, color: undefined }}
              >
                {handle}
              </CommonText>
            </div>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full cursor-pointer items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[#FFF8EF]/85 transition-colors hover:bg-[#273E30] hover:text-[#FFF8EF]"
          >
            <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
