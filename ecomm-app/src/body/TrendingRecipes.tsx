import { Star, UtensilsCrossed } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CardsSkeleton, CommonButton, CommonText } from '../components'
import {
    FavoriteRecipeButton,
    HighestRatedButton,
    MostLikedButton,
    MostRecentButton,
} from '../components/buttons/Buttons'
import { addFavorite, getUserFavorites, removeFavorite } from '../services/favoriteService'
import { getAllRecipes, type Recipe } from '../services/recipeService'
import { selectAuthToken, selectAuthUser } from '../store/authSlice'
import { useAppSelector } from '../store/hooks'
import { colors } from '../theme/colors'

type TrendingFilter = 'recent' | 'liked' | 'rated'

function formatCount(count: number): string {
    if (count >= 1000) {
        return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}k`
    }
    return String(count)
}

function getTotalTimeMinutes(recipe: Recipe): number {
    const prep = Number(recipe.preparationTime) || 0
    const cook = Number(recipe.cookingTime) || 0
    return prep + cook
}

function getAuthorName(recipe: Recipe): string {
    return (
        recipe.user?.username ||
        recipe.authorName ||
        `Chef #${recipe.userId}`
    )
}

function getAuthorAvatar(recipe: Recipe): string | null {
    return recipe.user?.avatar || recipe.user?.profileImage || recipe.authorAvatar || null
}

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    }
    return name.slice(0, 2).toUpperCase()
}

const TrendingRecipes = () => {
    const navigate = useNavigate()
    const token = useAppSelector(selectAuthToken)
    const user = useAppSelector(selectAuthUser)

    const [recipes, setRecipes] = useState<Recipe[]>([])
    const [activeFilter, setActiveFilter] = useState<TrendingFilter>('recent')
    const [likedIds, setLikedIds] = useState<Record<number, boolean>>({})
    const [isLoading, setIsLoading] = useState<boolean>(true)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState<number>(0)

    useEffect(() => {
        let isCancelled = false

        Promise.all([
            getAllRecipes({ page: 1, limit: 10 }, token),
            getUserFavorites(user?.userId, token).catch(() => null),
        ])
            .then(([recipesRes, favoritesRes]) => {
                if (isCancelled) return
                setRecipes(recipesRes.recipes)
                if (favoritesRes) {
                    const favMap: Record<number, boolean> = {}
                    for (const fav of favoritesRes.recipes) {
                        favMap[fav.recipeId] = true
                    }
                    setLikedIds(favMap)
                }
                setError(null)
            })
            .catch((err) => {
                if (isCancelled) return
                setError(err instanceof Error ? err.message : 'Unable to load trending recipes.')
            })
            .finally(() => {
                if (!isCancelled) {
                    setIsLoading(false)
                }
            })

        return () => {
            isCancelled = true
        }
    }, [token, user?.userId, reloadKey])

    const handleRetry = () => {
        setIsLoading(true)
        setError(null)
        setReloadKey((prev) => prev + 1)
    }

    const toggleFavorite = async (recipeId: number) => {
        const wasFavorited = Boolean(likedIds[recipeId])
        setLikedIds((prev) => ({
            ...prev,
            [recipeId]: !wasFavorited,
        }))

        try {
            if (wasFavorited) {
                await removeFavorite(recipeId, token)
            } else {
                await addFavorite(recipeId, token)
            }
        } catch {
            setLikedIds((prev) => ({
                ...prev,
                [recipeId]: wasFavorited,
            }))
        }
    }

    const sortedRecipes = useMemo(() => {
        const list = [...recipes]
        if (activeFilter === 'recent') {
            return list.sort(
                (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
            )
        }
        if (activeFilter === 'liked') {
            return list.sort((a, b) => {
                const aLikes = (a.likesCount ?? 0) + (likedIds[a.recipeId] ? 1 : 0)
                const bLikes = (b.likesCount ?? 0) + (likedIds[b.recipeId] ? 1 : 0)
                if (bLikes !== aLikes) return bLikes - aLikes
                return (b.reviewsCount ?? 0) - (a.reviewsCount ?? 0)
            })
        }
        return list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    }, [recipes, activeFilter, likedIds])

    return (
        <section
            aria-labelledby="trending-recipes-heading"
            className="w-full px-6 py-10 sm:px-10 lg:px-12"
            style={{ backgroundColor: colors.background }}
        >
            {/* Header row */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <CommonText
                        id="trending-recipes-heading"
                        as="h2"
                        variant="h1"
                        family="heading"
                        weight="bold"
                        color="text"
                        className="text-2xl sm:text-3xl tracking-tight"
                        style={{ fontSize: undefined }}
                    >
                        Trending Recipes
                    </CommonText>
                    <CommonText
                        as="p"
                        variant="bodySm"
                        color="textSecondary"
                        className="mt-1"
                    >
                        Handpicked favourites from our global community
                    </CommonText>
                </div>

                {/* Filter segmented control */}
                <div
                    role="group"
                    aria-label="Filter trending recipes"
                    className="inline-flex w-fit items-center gap-1 rounded-full border p-1 shadow-xs"
                    style={{
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                    }}
                >
                    <MostRecentButton
                        isLoading={isLoading}
                        isActive={activeFilter === 'recent'}
                        onClick={() => setActiveFilter('recent')}
                    />
                    <MostLikedButton
                        isLoading={isLoading}
                        isActive={activeFilter === 'liked'}
                        onClick={() => setActiveFilter('liked')}
                    />
                    <HighestRatedButton
                        isLoading={isLoading}
                        isActive={activeFilter === 'rated'}
                        onClick={() => setActiveFilter('rated')}
                    />
                </div>
            </div>

            {/* Content */}
            <div className="mt-6">
                {isLoading ? (
                    <CardsSkeleton variant="recipe" count={5} />
                ) : error ? (
                    <div
                        role="alert"
                        className="flex flex-col items-center justify-center gap-3 rounded-2xl border p-8 text-center"
                        style={{
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                        }}
                    >
                        <CommonText variant="body" color="error" weight="medium">
                            {error}
                        </CommonText>
                        <CommonButton variant="primary" size="sm" onClick={handleRetry}>
                            Try Again
                        </CommonButton>
                    </div>
                ) : sortedRecipes.length === 0 ? (
                    <div
                        className="flex flex-col items-center justify-center gap-2 rounded-2xl border p-10 text-center"
                        style={{
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                        }}
                    >
                        <UtensilsCrossed
                            className="h-8 w-8"
                            style={{ color: colors.textMuted }}
                            aria-hidden="true"
                        />
                        <CommonText variant="h3" color="text">
                            No recipes found
                        </CommonText>
                        <CommonText variant="bodySm" color="textSecondary">
                            Check back soon for new community recipes.
                        </CommonText>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                        {sortedRecipes.map((recipe) => {
                            const imageUrl = recipe.images?.[0]
                            const totalMinutes = getTotalTimeMinutes(recipe)
                            const authorName = getAuthorName(recipe)
                            const authorAvatar = getAuthorAvatar(recipe)
                            const isFavorited = Boolean(likedIds[recipe.recipeId])
                            const hasRating = typeof recipe.rating === 'number'

                            return (
                                <article
                                    key={recipe.recipeId}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() =>
                                        navigate(`/recipes/${recipe.recipeId}`, {
                                            state: { recipe, isFavorited },
                                        })
                                    }
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault()
                                            navigate(`/recipes/${recipe.recipeId}`, {
                                                state: { recipe, isFavorited },
                                            })
                                        }
                                    }}
                                    className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173B2B]"
                                    style={{
                                        borderColor: colors.border,
                                        boxShadow: `0 4px 12px ${colors.shadow}`,
                                    }}
                                >
                                    {/* Image & Favorite Button */}
                                    <div
                                        className="relative aspect-[21/10] w-full overflow-hidden"
                                        style={{ backgroundColor: colors.backgroundAlt }}
                                    >
                                        {imageUrl ? (
                                            <img
                                                src={imageUrl}
                                                alt={recipe.recipeTitle}
                                                loading="lazy"
                                                className="h-full w-full scale-110 object-cover transition-transform duration-300 group-hover:scale-115"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center">
                                                <UtensilsCrossed
                                                    className="h-7 w-7 opacity-40"
                                                    style={{ color: colors.textMuted }}
                                                    aria-hidden="true"
                                                />
                                            </div>
                                        )}

                                        <div className="absolute top-2 right-2">
                                            <FavoriteRecipeButton
                                                isFavorited={isFavorited}
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    toggleFavorite(recipe.recipeId)
                                                }}
                                            />
                                        </div>
                                    </div>

                                    {/* Card Details */}
                                    <div className="flex flex-1 flex-col gap-0.5 px-3.5 py-2.5">
                                        <CommonText
                                            as="h3"
                                            variant="h3"
                                            weight="bold"
                                            color="text"
                                            truncate
                                            className="text-[15px] leading-snug"
                                            style={{ fontSize: undefined }}
                                            title={recipe.recipeTitle}
                                        >
                                            {recipe.recipeTitle}
                                        </CommonText>

                                        <CommonText
                                            as="p"
                                            variant="caption"
                                            color="textSecondary"
                                            truncate
                                            className="text-[11px]"
                                            style={{ fontSize: undefined }}
                                        >
                                            {recipe.cuisine} • {totalMinutes} mins • {recipe.difficulty}
                                        </CommonText>

                                        <div className="flex items-center gap-1">
                                            <Star
                                                className="h-3 w-3 fill-[#EAB308] text-[#EAB308]"
                                                aria-hidden="true"
                                            />
                                            <CommonText
                                                as="span"
                                                variant="numeric"
                                                weight="semibold"
                                                color="text"
                                                className="text-[11px]"
                                                style={{ fontSize: undefined }}
                                            >
                                                {hasRating ? recipe.rating!.toFixed(1) : 'New'}
                                            </CommonText>
                                            {typeof recipe.reviewsCount === 'number' ? (
                                                <CommonText
                                                    as="span"
                                                    variant="caption"
                                                    color="textMuted"
                                                    className="text-[11px]"
                                                    style={{ fontSize: undefined }}
                                                >
                                                    ({formatCount(recipe.reviewsCount)})
                                                </CommonText>
                                            ) : (
                                                <CommonText
                                                    as="span"
                                                    variant="caption"
                                                    color="textMuted"
                                                    className="text-[11px]"
                                                    style={{ fontSize: undefined }}
                                                >
                                                    • {recipe.servings} servings
                                                </CommonText>
                                            )}
                                        </div>

                                        {/* Author */}
                                        <div className="mt-auto flex items-center gap-1.5 pt-1">
                                            {authorAvatar ? (
                                                <img
                                                    src={authorAvatar}
                                                    alt={authorName}
                                                    className="h-4 w-4 rounded-full object-cover"
                                                />
                                            ) : (
                                                <span
                                                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold"
                                                    style={{
                                                        backgroundColor: colors.primary,
                                                        color: colors.textOnDark,
                                                    }}
                                                    aria-hidden="true"
                                                >
                                                    {getInitials(authorName)}
                                                </span>
                                            )}
                                            <CommonText
                                                as="span"
                                                variant="caption"
                                                color="textSecondary"
                                                truncate
                                                className="text-[11px] font-medium"
                                                style={{ fontSize: undefined }}
                                            >
                                                {authorName}
                                            </CommonText>
                                        </div>
                                    </div>
                                </article>
                            )
                        })}
                    </div>
                )}
            </div>
        </section>
    )
}

export default TrendingRecipes
