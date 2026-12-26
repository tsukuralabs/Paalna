import {
    ChefHat,
    ChevronLeft,
    ChevronRight,
    Clock,
    Search,
    SlidersHorizontal,
    Sparkles,
    Star,
    Utensils,
    UtensilsCrossed,
    X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CardsSkeleton, CommonButton, CommonSelect, CommonText, RecipeImage } from '../components'
import {
    FavoriteRecipeButton,
    HighestRatedButton,
    MostLikedButton,
    MostRecentButton,
} from '../components/buttons/Buttons'
import { addFavorite, getUserFavorites, removeFavorite } from '../services/favoriteService'
import {
    DIETARY_PREFERENCES,
    filterRecipes,
    getAllRecipes,
    getRecipesByCategory,
    searchRecipes,
    type Recipe,
    type RecipePagination,
} from '../services/recipeService'
import { selectAuthToken, selectAuthUser } from '../store/authSlice'
import { useAppSelector } from '../store/hooks'
import { colors } from '../theme/colors'

type TrendingFilter = 'recent' | 'liked' | 'rated'

interface TrendingRecipesProps {
    category?: string
    onCategoryChange?: (category: string) => void
    searchQuery?: string
    onClearSearch?: () => void
    page?: number
    onPageChange?: (page: number) => void
}

const CUISINE_OPTIONS = [
    'All',
    'North Indian',
    'South Indian',
    'Indian',
    'Italian',
    'Asian',
    'Mexican',
    'Mediterranean',
    'American',
    'Continental',
]

const PREP_TIME_OPTIONS = [
    { label: 'Any Prep Time', value: '' },
    { label: '15 mins or less', value: '15' },
    { label: '30 mins or less', value: '30' },
    { label: '45 mins or less', value: '45' },
    { label: '60 mins or less', value: '60' },
]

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
        recipe.author?.username ||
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

const TrendingRecipes = ({
    category: controlledCategory,
    onCategoryChange,
    searchQuery = '',
    onClearSearch,
    page: controlledPage,
    onPageChange,
}: TrendingRecipesProps) => {
    const navigate = useNavigate()
    const token = useAppSelector(selectAuthToken)
    const user = useAppSelector(selectAuthUser)

    const [recipes, setRecipes] = useState<Recipe[]>([])
    const [pagination, setPagination] = useState<RecipePagination>({
        totalRecipes: 0,
        currentPage: 1,
        totalPages: 1,
        pageSize: 10,
    })
    const [internalPage, setInternalPage] = useState<number>(1)
    const [activeSort, setActiveSort] = useState<TrendingFilter>('recent')

    const appliedSearch = searchQuery.trim()
    const [internalCategory, setInternalCategory] = useState<string>('All')
    const [dietaryPreference, setDietaryPreference] = useState<string>('All')
    const [difficulty, setDifficulty] = useState<string>('All')
    const [maxPrepTime, setMaxPrepTime] = useState<string>('')

    const page = controlledPage ?? internalPage
    const setPage = (next: number | ((prev: number) => number)) => {
        if (onPageChange) {
            const resolved = typeof next === 'function' ? next(page) : next
            onPageChange(resolved)
        } else {
            setInternalPage(next)
        }
    }

    const category = controlledCategory ?? internalCategory
    const updateCategory = (nextCategory: string) => {
        if (onCategoryChange) {
            onCategoryChange(nextCategory)
        } else {
            setInternalCategory(nextCategory)
        }
    }

    const [likedIds, setLikedIds] = useState<Record<number, boolean>>({})
    const [loadedRequestKey, setLoadedRequestKey] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState<number>(0)

    const currentRequestKey = `${page}|${appliedSearch}|${category}|${dietaryPreference}|${difficulty}|${maxPrepTime}|${reloadKey}`
    const isLoading = loadedRequestKey !== currentRequestKey

    const hasFilters =
        dietaryPreference !== 'All' ||
        difficulty !== 'All' ||
        maxPrepTime !== '' ||
        category !== 'All'

    const isDefaultBrowse = !appliedSearch && !hasFilters

    useEffect(() => {
        let isCancelled = false

        const fetchRecipes = async () => {
            if (isDefaultBrowse) {
                const firstPage = await getAllRecipes({ page: 1, limit: 100 }, token)
                if (firstPage.pagination.totalPages <= 1) {
                    return firstPage
                }
                const allRecipes = [...firstPage.recipes]
                for (let nextPage = 2; nextPage <= firstPage.pagination.totalPages; nextPage++) {
                    const pageRes = await getAllRecipes({ page: nextPage, limit: 100 }, token)
                    allRecipes.push(...pageRes.recipes)
                }
                return {
                    ...firstPage,
                    recipes: allRecipes,
                    pagination: {
                        totalRecipes: allRecipes.length,
                        currentPage: 1,
                        totalPages: 1,
                        pageSize: allRecipes.length || 100,
                    },
                }
            }
            if (appliedSearch && !hasFilters && appliedSearch.length >= 2) {
                return searchRecipes({ q: appliedSearch, page, limit: 10 }, token)
            }
            if (
                !appliedSearch &&
                category !== 'All' &&
                dietaryPreference === 'All' &&
                difficulty === 'All' &&
                maxPrepTime === ''
            ) {
                return getRecipesByCategory(category, { page, limit: 10 }, token)
            }
            return filterRecipes(
                {
                    q: appliedSearch || undefined,
                    category: category !== 'All' ? category : undefined,
                    dietaryPreference:
                        dietaryPreference !== 'All' ? dietaryPreference : undefined,
                    difficulty: difficulty !== 'All' ? difficulty : undefined,
                    preparationTime: maxPrepTime ? Number(maxPrepTime) : undefined,
                    page,
                    limit: 10,
                },
                token,
            )
        }

        Promise.all([
            fetchRecipes(),
            getUserFavorites(user?.userId, token).catch(() => null),
        ])
            .then(([recipesRes, favoritesRes]) => {
                if (isCancelled) return
                setRecipes(recipesRes.recipes)
                setPagination(recipesRes.pagination)
                const favMap: Record<number, boolean> = {}
                if (favoritesRes) {
                    for (const fav of favoritesRes.recipes) {
                        favMap[fav.recipeId] = true
                    }
                }
                for (const rec of recipesRes.recipes) {
                    if (rec.isFavorite) {
                        favMap[rec.recipeId] = true
                    }
                }
                setLikedIds(favMap)
                setError(null)
            })
            .catch((err) => {
                if (isCancelled) return
                setError(err instanceof Error ? err.message : 'Unable to load recipes.')
            })
            .finally(() => {
                if (!isCancelled) {
                    setLoadedRequestKey(currentRequestKey)
                }
            })

        return () => {
            isCancelled = true
        }
    }, [
        token,
        user?.userId,
        page,
        appliedSearch,
        category,
        dietaryPreference,
        difficulty,
        maxPrepTime,
        isDefaultBrowse,
        hasFilters,
        currentRequestKey,
    ])

    const handleClearAll = () => {
        onClearSearch?.()
        updateCategory('All')
        setDietaryPreference('All')
        setDifficulty('All')
        setMaxPrepTime('')
        setPage(1)
    }

    const handleRetry = () => {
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
        if (activeSort === 'recent') {
            return list.sort(
                (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
            )
        }
        if (activeSort === 'liked') {
            return list.sort((a, b) => {
                const aLikes = (a.likesCount ?? 0) + (likedIds[a.recipeId] ? 1 : 0)
                const bLikes = (b.likesCount ?? 0) + (likedIds[b.recipeId] ? 1 : 0)
                if (bLikes !== aLikes) return bLikes - aLikes
                return (b.reviewsCount ?? 0) - (a.reviewsCount ?? 0)
            })
        }
        return list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    }, [recipes, activeSort, likedIds])

    const hasActiveSearchOrFilters = Boolean(appliedSearch || hasFilters)

    return (
        <section
            id="browse-recipes"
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
                        {hasActiveSearchOrFilters ? 'Discover Recipes' : 'Recipes'}
                    </CommonText>
                    <CommonText
                        as="p"
                        variant="bodySm"
                        color="textSecondary"
                        className="mt-1"
                    >
                        {hasActiveSearchOrFilters
                            ? `${pagination.totalRecipes} matching ${pagination.totalRecipes === 1 ? 'recipe' : 'recipes'} found`
                            : 'Handpicked favourites from our global community'}
                    </CommonText>
                </div>

                {/* Sort segmented control */}
                <div
                    role="group"
                    aria-label="Sort recipes"
                    className="inline-flex w-fit items-center gap-1 rounded-full border p-1 shadow-xs"
                    style={{
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                    }}
                >
                    <MostRecentButton
                        isLoading={isLoading}
                        isActive={activeSort === 'recent'}
                        onClick={() => setActiveSort('recent')}
                    />
                    <MostLikedButton
                        isLoading={isLoading}
                        isActive={activeSort === 'liked'}
                        onClick={() => setActiveSort('liked')}
                    />
                    <HighestRatedButton
                        isLoading={isLoading}
                        isActive={activeSort === 'rated'}
                        onClick={() => setActiveSort('rated')}
                    />
                </div>
            </div>

            {/* Inline Filters Bar */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
                <span
                    className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold"
                    style={{ color: colors.textSecondary }}
                >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    Filter by:
                </span>

                {appliedSearch && (
                    <span
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium shadow-xs"
                        style={{
                            backgroundColor: '#173B2B',
                            borderColor: '#173B2B',
                            color: '#FFF8EF',
                        }}
                    >
                        <Search className="h-3 w-3 text-[#D9BD7A]" aria-hidden="true" />
                        &ldquo;{appliedSearch}&rdquo;
                        {onClearSearch && (
                            <button
                                type="button"
                                aria-label="Clear search"
                                onClick={onClearSearch}
                                className="ml-0.5 cursor-pointer rounded-full text-[#FFF8EF]/80 hover:text-[#FFF8EF]"
                            >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                        )}
                    </span>
                )}

                <CommonSelect
                    ariaLabel="Filter by category"
                    variant="pill"
                    isActive={category !== 'All'}
                    leftIcon={<Utensils className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />}
                    value={category}
                    onChange={(val) => {
                        updateCategory(val)
                        setPage(1)
                    }}
                    options={CUISINE_OPTIONS.map((c) => ({
                        value: c,
                        label: c === 'All' ? 'All Categories' : c,
                    }))}
                />

                <CommonSelect
                    ariaLabel="Filter by dietary preference"
                    variant="pill"
                    isActive={dietaryPreference !== 'All'}
                    leftIcon={<Sparkles className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />}
                    value={dietaryPreference}
                    onChange={(val) => {
                        setDietaryPreference(val)
                        setPage(1)
                    }}
                    options={[
                        { value: 'All', label: 'All Dietary' },
                        ...DIETARY_PREFERENCES.map((pref) => ({
                            value: pref,
                            label: pref,
                        })),
                    ]}
                />

                <CommonSelect
                    ariaLabel="Filter by difficulty"
                    variant="pill"
                    isActive={difficulty !== 'All'}
                    leftIcon={<ChefHat className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />}
                    value={difficulty}
                    onChange={(val) => {
                        setDifficulty(val)
                        setPage(1)
                    }}
                    options={[
                        { value: 'All', label: 'All Difficulty' },
                        { value: 'Easy', label: 'Easy' },
                        { value: 'Medium', label: 'Medium' },
                        { value: 'Hard', label: 'Hard' },
                    ]}
                />

                <CommonSelect
                    ariaLabel="Filter by preparation time"
                    variant="pill"
                    isActive={maxPrepTime !== ''}
                    leftIcon={<Clock className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />}
                    value={maxPrepTime}
                    onChange={(val) => {
                        setMaxPrepTime(val)
                        setPage(1)
                    }}
                    options={PREP_TIME_OPTIONS}
                />

                {hasActiveSearchOrFilters && (
                    <button
                        type="button"
                        onClick={handleClearAll}
                        className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-[#E5D7C6] bg-white px-3 text-xs font-semibold text-[#B84D3D] transition-colors hover:bg-[#FDECEC]"
                    >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        Clear
                    </button>
                )}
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
                            {hasActiveSearchOrFilters
                                ? 'Try adjusting your search keywords or filter criteria.'
                                : 'Check back soon for new community recipes.'}
                        </CommonText>
                        {hasActiveSearchOrFilters && (
                            <CommonButton
                                variant="secondary"
                                size="sm"
                                className="mt-2"
                                onClick={handleClearAll}
                            >
                                Reset Filters
                            </CommonButton>
                        )}
                    </div>
                ) : (
                    <>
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
                                            <RecipeImage
                                                src={imageUrl}
                                                alt={recipe.recipeTitle}
                                                loading="lazy"
                                                className="h-full w-full scale-110 object-cover transition-transform duration-300 group-hover:scale-115"
                                                fallback={
                                                    <div className="flex h-full w-full items-center justify-center">
                                                        <UtensilsCrossed
                                                            className="h-7 w-7 opacity-40"
                                                            style={{ color: colors.textMuted }}
                                                            aria-hidden="true"
                                                        />
                                                    </div>
                                                }
                                            />

                                            {recipe.dietaryPreference && (
                                                <span
                                                    className="absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-xs"
                                                    style={{
                                                        backgroundColor:
                                                            'rgba(255, 248, 239, 0.92)',
                                                        color: colors.primary,
                                                    }}
                                                >
                                                    {recipe.dietaryPreference}
                                                </span>
                                            )}

                                            <div className="absolute top-2 right-2">
                                                <FavoriteRecipeButton
                                                    isFavorited={isFavorited}
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        void toggleFavorite(recipe.recipeId)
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
                                                {typeof recipe.reviewsCount === 'number' &&
                                                recipe.reviewsCount > 0 ? (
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
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    const targetId =
                                                        recipe.author?.userId ??
                                                        recipe.user?.userId ??
                                                        recipe.userId
                                                    if (targetId) {
                                                        navigate(`/chefs/${targetId}`)
                                                    }
                                                }}
                                                className="mt-auto flex cursor-pointer items-center gap-1.5 pt-1 text-left hover:underline"
                                            >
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
                                            </button>
                                        </div>
                                    </article>
                                )
                            })}
                        </div>

                        {/* Pagination */}
                        {pagination.totalPages > 1 && (
                            <div className="mt-8 flex items-center justify-center gap-3">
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

export default TrendingRecipes
