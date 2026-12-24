import { ArrowLeft, ArrowRight, ChevronDown, Heart, Plus } from 'lucide-react'
import type { CommonButtonProps } from '../common/CommonButton'
import { CommonButton } from '../common/CommonButton'
import { ButtonSkeleton } from '../skeletons/ButtonSkeleton'
import { cn } from '../../utils/cn'

export interface HeaderButtonProps
    extends Omit<CommonButtonProps, 'variant' | 'size'> {
    isActive?: boolean
}

export function HomeButton({
    isLoading,
    isActive = true,
    className,
    children = 'Home',
    ...rest
}: HeaderButtonProps) {
    if (isLoading) {
        return <ButtonSkeleton size="sm" className="h-9 w-20 bg-[#315B43]" />
    }

    return (
        <CommonButton
            variant="ghost"
            size="sm"
            className={cn(
                'h-9 px-4 text-sm font-medium transition-colors',
                isActive
                    ? 'border border-[#D9BD7A]/80 bg-[#253D2C]/80 text-[#D9BD7A] hover:bg-[#315B43]/70'
                    : 'border border-transparent text-[#FFF8EF] hover:bg-[#315B43]/30 hover:text-[#D9BD7A]',
                className,
            )}
            {...rest}
        >
            {children}
        </CommonButton>
    )
}

export function DiscoverButton({
    isLoading,
    isActive = false,
    className,
    children = 'Discover',
    ...rest
}: HeaderButtonProps) {
    if (isLoading) {
        return <ButtonSkeleton size="sm" className="h-9 w-24 bg-[#315B43]" />
    }

    return (
        <CommonButton
            variant="ghost"
            size="sm"
            className={cn(
                'h-9 px-3.5 text-sm font-medium transition-colors',
                isActive
                    ? 'border border-[#D9BD7A]/80 bg-[#253D2C]/80 text-[#D9BD7A]'
                    : 'border border-transparent text-[#FFF8EF] hover:bg-[#315B43]/30 hover:text-[#D9BD7A]',
                className,
            )}
            {...rest}
        >
            {children}
        </CommonButton>
    )
}

export function CategoryButton({
    isLoading,
    isActive = false,
    className,
    children = 'Categories',
    rightIcon,
    ...rest
}: HeaderButtonProps) {
    if (isLoading) {
        return <ButtonSkeleton size="sm" className="h-9 w-28 bg-[#315B43]" />
    }

    return (
        <CommonButton
            variant="ghost"
            size="sm"
            rightIcon={
                rightIcon ?? <ChevronDown className="h-3.5 w-3.5 opacity-85" aria-hidden="true" />
            }
            className={cn(
                'h-9 px-3.5 text-sm font-medium transition-colors',
                isActive
                    ? 'border border-[#D9BD7A]/80 bg-[#253D2C]/80 text-[#D9BD7A]'
                    : 'border border-transparent text-[#FFF8EF] hover:bg-[#315B43]/30 hover:text-[#D9BD7A]',
                className,
            )}
            {...rest}
        >
            {children}
        </CommonButton>
    )
}

export function CommunityButton({
    isLoading,
    isActive = false,
    className,
    children = 'Community',
    ...rest
}: HeaderButtonProps) {
    if (isLoading) {
        return <ButtonSkeleton size="sm" className="h-9 w-24 bg-[#315B43]" />
    }

    return (
        <CommonButton
            variant="ghost"
            size="sm"
            className={cn(
                'h-9 px-3.5 text-sm font-medium transition-colors',
                isActive
                    ? 'border border-[#D9BD7A]/80 bg-[#253D2C]/80 text-[#D9BD7A]'
                    : 'border border-transparent text-[#FFF8EF] hover:bg-[#315B43]/30 hover:text-[#D9BD7A]',
                className,
            )}
            {...rest}
        >
            {children}
        </CommonButton>
    )
}

export function JoinCommunityButton({
    isLoading,
    className,
    children = 'Join the Community',
    ...rest
}: HeaderButtonProps) {
    if (isLoading) {
        return <ButtonSkeleton size="sm" className="h-9 w-40 bg-[#315B43]" />
    }

    return (
        <CommonButton
            variant="primary"
            size="sm"
            className={cn(
                'h-9 px-5 text-sm font-medium border border-[#FFF8EF]/35 bg-[#234730] text-[#FFF8EF] hover:bg-[#315B43]',
                className,
            )}
            {...rest}
        >
            {children}
        </CommonButton>
    )
}

export function GoogleAuthButton({
    isLoading,
    className,
    children = 'Continue with Google',
    ...rest
}: HeaderButtonProps) {
    if (isLoading) {
        return <ButtonSkeleton size="md" className="h-11 w-full bg-[#E5D7C6]" />
    }

    return (
        <CommonButton
            variant="outline"
            size="md"
            fullWidth
            leftIcon={
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                </svg>
            }
            className={cn(
                'h-11 rounded-full border-[#E5D7C6] bg-white px-4 text-sm font-medium text-[#211F1A] shadow-[0_1px_2px_rgba(33,31,26,0.04)] hover:bg-[#F7EBDD]/60',
                className,
            )}
            {...rest}
        >
            {children}
        </CommonButton>
    )
}

export function AppleAuthButton({
    isLoading,
    className,
    children = 'Continue with Apple',
    ...rest
}: HeaderButtonProps) {
    if (isLoading) {
        return <ButtonSkeleton size="md" className="h-11 w-full bg-[#E5D7C6]" />
    }

    return (
        <CommonButton
            variant="outline"
            size="md"
            fullWidth
            leftIcon={
                <svg
                    className="h-4 w-4 fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                >
                    <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                </svg>
            }
            className={cn(
                'h-11 rounded-full border-[#E5D7C6] bg-white px-4 text-sm font-medium text-[#211F1A] shadow-[0_1px_2px_rgba(33,31,26,0.04)] hover:bg-[#F7EBDD]/60',
                className,
            )}
            {...rest}
        >
            {children}
        </CommonButton>
    )
}

export function AuthSubmitButton({
    isLoading,
    className,
    children = 'Sign In',
    ...rest
}: HeaderButtonProps) {
    if (isLoading) {
        return <ButtonSkeleton size="md" className="h-11 w-full bg-[#315B43]" />
    }

    return (
        <CommonButton
            type="submit"
            variant="primary"
            size="md"
            fullWidth
            className={cn(
                'h-11 rounded-full bg-[#173B2B] text-sm font-medium text-[#FFF8EF] shadow-sm hover:bg-[#0D281D]',
                className,
            )}
            {...rest}
        >
            {children}
        </CommonButton>
    )
}

export function TrendingFilterButton({
    isLoading,
    isActive = false,
    className,
    children,
    ...rest
}: HeaderButtonProps) {
    if (isLoading) {
        return <ButtonSkeleton size="sm" className="h-8 w-24 bg-[#E5D7C6]" />
    }

    return (
        <CommonButton
            variant={isActive ? 'primary' : 'ghost'}
            size="sm"
            aria-pressed={isActive}
            className={cn(
                'h-8 px-4 text-xs sm:text-sm font-medium transition-colors',
                isActive
                    ? 'bg-[#173B2B] text-[#FFF8EF] hover:bg-[#0D281D] shadow-xs'
                    : 'bg-transparent text-[#211F1A] hover:bg-[#F7EBDD]',
                className,
            )}
            {...rest}
        >
            {children}
        </CommonButton>
    )
}

export function MostRecentButton({
    children = 'Most Recent',
    ...rest
}: HeaderButtonProps) {
    return <TrendingFilterButton {...rest}>{children}</TrendingFilterButton>
}

export function MostLikedButton({
    children = 'Most Liked',
    ...rest
}: HeaderButtonProps) {
    return <TrendingFilterButton {...rest}>{children}</TrendingFilterButton>
}

export function HighestRatedButton({
    children = 'Highest Rated',
    ...rest
}: HeaderButtonProps) {
    return <TrendingFilterButton {...rest}>{children}</TrendingFilterButton>
}

export interface FavoriteRecipeButtonProps extends HeaderButtonProps {
    isFavorited?: boolean
}

export function FavoriteRecipeButton({
    isLoading,
    isFavorited = false,
    className,
    ...rest
}: FavoriteRecipeButtonProps) {
    if (isLoading) {
        return <ButtonSkeleton size="icon" className="h-8 w-8 rounded-full bg-[#E5D7C6]" />
    }

    return (
        <CommonButton
            variant="ghost"
            size="icon"
            aria-pressed={isFavorited}
            aria-label={isFavorited ? 'Remove from favourites' : 'Add to favourites'}
            className={cn(
                'h-8 w-8 rounded-full border border-white/60 bg-black/35 text-white backdrop-blur-xs transition-transform duration-150 hover:scale-105 hover:bg-black/55',
                isFavorited && 'bg-[#B84D3D]/90 border-[#B84D3D] hover:bg-[#B84D3D]',
                className,
            )}
            {...rest}
        >
            <Heart
                className={cn('h-4 w-4', isFavorited && 'fill-current')}
                aria-hidden="true"
            />
        </CommonButton>
    )
}

export function BackButton({
    isLoading,
    className,
    children = 'Back to Recipes',
    ...rest
}: HeaderButtonProps) {
    if (isLoading) {
        return <ButtonSkeleton size="sm" className="h-9 w-32 bg-[#E5D7C6]" />
    }

    return (
        <CommonButton
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            className={cn(
                'h-9 px-4 text-xs sm:text-sm font-medium border-[#E5D7C6] bg-[#FFFAF4] text-[#211F1A] hover:bg-[#F7EBDD]',
                className,
            )}
            {...rest}
        >
            {children}
        </CommonButton>
    )
}

export function AddRecipeButton({
    isLoading,
    className,
    children = 'Add Recipe',
    ...rest
}: HeaderButtonProps) {
    if (isLoading) {
        return <ButtonSkeleton size="md" className="h-10 w-36 bg-[#315B43]" />
    }

    return (
        <CommonButton
            variant="primary"
            size="md"
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            className={cn(
                'h-10 px-5 text-sm font-medium bg-[#173B2B] text-[#FFF8EF] hover:bg-[#0D281D]',
                className,
            )}
            {...rest}
        >
            {children}
        </CommonButton>
    )
}

export function PublishRecipeButton({
    isLoading,
    className,
    children = 'Publish Recipe',
    ...rest
}: HeaderButtonProps) {
    if (isLoading) {
        return <ButtonSkeleton size="md" className="h-10 w-40 bg-[#D9824F]" />
    }

    return (
        <CommonButton
            type="submit"
            variant="accent"
            size="md"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            className={cn(
                'h-10 px-5 text-sm font-medium bg-[#D9824F] text-[#FFF8EF] hover:bg-[#c57240]',
                className,
            )}
            {...rest}
        >
            {children}
        </CommonButton>
    )
}
