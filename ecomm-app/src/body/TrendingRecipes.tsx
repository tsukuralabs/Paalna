import {
    ChevronLeft,
    ChevronRight,
    Search,
    SlidersHorizontal,
    Star,
    UtensilsCrossed,
    X,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CardsSkeleton, CommonButton, CommonText, RecipeImage } from '../components'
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
    const [page, setPage] = useState<number>(1)
    const [activeSort, setActiveSort] = useState<TrendingFilter>('recent')

    const [searchInput, setSearchInput] = useState<string>('')
    const [appliedSearch, setAppliedSearch] = useState<string>('')
    const [internalCategory, setInternalCategory] = useState<string>('All')
    const [dietaryPreference, setDietaryPreference] = useState<string>('All')
    const [difficulty, setDifficulty] = useState<string>('All')
    const [maxPrepTime, setMaxPrepTime] = useState<string>('')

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
                return getAllRecipes({ page, limit: 10 }, token)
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

    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault()
        setPage(1)
        setAppliedSearch(searchInput.trim())
    }

    const handleClearAll = () => {
        setSearchInput('')
        setAppliedSearch('')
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
                        {hasActiveSearchOrFilters ? 'Discover Recipes' : 'Trending Recipes'}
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

            {/* Search & Filters Bar */}
            <div
                className="mt-6 space-y-3 rounded-2xl border p-4"
                style={{
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                }}
            >
                <form
                    onSubmit={handleSearchSubmit}
                    className="flex flex-col gap-3 sm:flex-row"
                >
                    <div className="relative flex-1">
                        <Search
                            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                            style={{ color: colors.textMuted }}
                            aria-hidden="true"
                        />
                        <input
                            type="text"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Search by recipe name, ingredients (e.g. chicken, garlic), or cuisine..."
                            aria-label="Search recipes"
                            className="h-10 w-full rounded-full border bg-white pr-9 pl-10 text-sm outline-none focus:border-[#173B2B]"
                            style={{ borderColor: colors.border, color: colors.text }}
                        />
                        {searchInput && (
                            <button
                                type="button"
                                aria-label="Clear search text"
                                onClick={() => {
                                    setSearchInput('')
                                    if (appliedSearch) {
                                        setAppliedSearch('')
                                        setPage(1)
                                    }
                                }}
                                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#8A8175] hover:text-[#211F1A]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        )}
                    </div>

                    <CommonButton type="submit" variant="primary" size="md">
                        Search
                    </CommonButton>
                </form>

                <div className="flex flex-wrap items-center gap-2.5">
                    <span
                        className="inline-flex items-center gap-1.5 text-xs font-semibold"
                        style={{ color: colors.textSecondary }}
                    >
                        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                        Filters:
                    </span>

                    <select
                        aria-label="Filter by category"
                        value={category}
                        onChange={(e) => {
                            updateCategory(e.target.value)
                            setPage(1)
                        }}
                        className="h-9 rounded-full border bg-white px-3 text-xs font-medium outline-none focus:border-[#173B2B]"
                        style={{ borderColor: colors.border, color: colors.text }}
                    >
                        {CUISINE_OPTIONS.map((c) => (
                            <option key={c} value={c}>
                                {c === 'All' ? 'All Categories' : c}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Filter by dietary preference"
                        value={dietaryPreference}
                        onChange={(e) => {
                            setDietaryPreference(e.target.value)
                            setPage(1)
                        }}
                        className="h-9 rounded-full border bg-white px-3 text-xs font-medium outline-none focus:border-[#173B2B]"
                        style={{ borderColor: colors.border, color: colors.text }}
                    >
                        <option value="All">All Dietary</option>
                        {DIETARY_PREFERENCES.map((pref) => (
                            <option key={pref} value={pref}>
                                {pref}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Filter by difficulty"
                        value={difficulty}
                        onChange={(e) => {
                            setDifficulty(e.target.value)
                            setPage(1)
                        }}
                        className="h-9 rounded-full border bg-white px-3 text-xs font-medium outline-none focus:border-[#173B2B]"
                        style={{ borderColor: colors.border, color: colors.text }}
                    >
                        <option value="All">All Difficulty</option>
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                    </select>

                    <select
                        aria-label="Filter by preparation time"
                        value={maxPrepTime}
                        onChange={(e) => {
                            setMaxPrepTime(e.target.value)
                            setPage(1)
                        }}
                        className="h-9 rounded-full border bg-white px-3 text-xs font-medium outline-none focus:border-[#173B2B]"
                        style={{ borderColor: colors.border, color: colors.text }}
                    >
                        {PREP_TIME_OPTIONS.map((opt) => (
                            <option key={opt.label} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>

                    {hasActiveSearchOrFilters && (
                        <button
                            type="button"
                            onClick={handleClearAll}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[#B84D3D] hover:bg-[#FDECEC]"
                        >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            Clear Filters
                        </button>
                    )}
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
