import {
  Bookmark,
  Check,
  FolderPlus,
  Pencil,
  Plus,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CardsSkeleton, CommonButton, CommonText, Skeleton } from '../components'
import {
  addRecipeToCollection,
  createCollection,
  deleteCollection,
  getCollectionDetails,
  getMyCollections,
  removeRecipeFromCollection,
  updateCollection,
  type RecipeCollection,
} from '../services/collectionService'
import { getFavoriteRecipes } from '../services/favoriteService'
import { getAllRecipes, type Recipe } from '../services/recipeService'
import { selectAuthToken } from '../store/authSlice'
import { useAppSelector } from '../store/hooks'
import { colors } from '../theme/colors'
import { cn } from '../utils/cn'

const Collections = () => {
  const navigate = useNavigate()
  const token = useAppSelector(selectAuthToken)

  const [collections, setCollections] = useState<RecipeCollection[]>([])
  const [selectedCollection, setSelectedCollection] = useState<RecipeCollection | null>(null)
  const [availableRecipes, setAvailableRecipes] = useState<Recipe[]>([])

  const [isLoading, setIsLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const [newCollectionName, setNewCollectionName] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  const [isEditingName, setIsEditingName] = useState(false)
  const [editNameValue, setEditNameValue] = useState('')
  const [isSavingName, setIsSavingName] = useState(false)

  const [deletingCollectionId, setDeletingCollectionId] = useState<number | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)

  const [showAddRecipesModal, setShowAddRecipesModal] = useState(false)
  const [addingRecipeId, setAddingRecipeId] = useState<number | null>(null)
  const [removingRecipeId, setRemovingRecipeId] = useState<number | null>(null)

  useEffect(() => {
    let isCancelled = false

    getMyCollections({ page: 1, limit: 50 }, token)
      .then((res) => {
        if (isCancelled) return
        setCollections(res.collections)
        setError(null)
        if (res.collections.length > 0) {
          setSelectedCollection((prev) => {
            if (!prev) return res.collections[0]
            return (
              res.collections.find((c) => c.collectionId === prev.collectionId) ??
              res.collections[0]
            )
          })
        } else {
          setSelectedCollection(null)
        }
      })
      .catch((err) => {
        if (isCancelled) return
        setError(err instanceof Error ? err.message : 'Unable to load collections.')
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })

    return () => {
      isCancelled = true
    }
  }, [token, reloadKey])

  const handleRetryCollections = () => {
    setIsLoading(true)
    setError(null)
    setReloadKey((prev) => prev + 1)
  }

  const handleSelectCollection = async (collection: RecipeCollection) => {
    setSelectedCollection(collection)
    setIsEditingName(false)
    setConfirmDeleteId(null)
    setActionError(null)
    setStatusMessage(null)
    setIsLoadingDetail(true)

    try {
      const details = await getCollectionDetails(collection.collectionId, token)
      setSelectedCollection(details)
      setCollections((prev) =>
        prev.map((c) => (c.collectionId === details.collectionId ? details : c)),
      )
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to load collection details.',
      )
    } finally {
      setIsLoadingDetail(false)
    }
  }

  const handleCreateCollection = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = newCollectionName.trim()
    if (!trimmed) return

    setActionError(null)
    setStatusMessage(null)
    setIsCreating(true)
    try {
      const created = await createCollection({ collectionName: trimmed }, token)
      const hydrated: RecipeCollection = { ...created, recipes: [] }
      setCollections((prev) => [hydrated, ...prev])
      setSelectedCollection(hydrated)
      setNewCollectionName('')
      setStatusMessage(`Collection "${created.collectionName}" created.`)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to create collection.',
      )
    } finally {
      setIsCreating(false)
    }
  }

  const handleRenameCollection = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedCollection) return
    const trimmed = editNameValue.trim()
    if (!trimmed) return

    setActionError(null)
    setStatusMessage(null)
    setIsSavingName(true)
    try {
      const updated = await updateCollection(
        selectedCollection.collectionId,
        trimmed,
        token,
      )
      setCollections((prev) =>
        prev.map((c) =>
          c.collectionId === updated.collectionId
            ? { ...c, collectionName: updated.collectionName }
            : c,
        ),
      )
      setSelectedCollection((prev) =>
        prev ? { ...prev, collectionName: updated.collectionName } : prev,
      )
      setIsEditingName(false)
      setStatusMessage('Collection renamed successfully.')
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to rename collection.',
      )
    } finally {
      setIsSavingName(false)
    }
  }

  const handleDeleteCollection = async (collectionId: number) => {
    setActionError(null)
    setStatusMessage(null)
    setDeletingCollectionId(collectionId)
    try {
      await deleteCollection(collectionId, token)
      const remaining = collections.filter((c) => c.collectionId !== collectionId)
      setCollections(remaining)
      setSelectedCollection(remaining[0] ?? null)
      setConfirmDeleteId(null)
      setStatusMessage('Collection deleted.')
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to delete collection.',
      )
    } finally {
      setDeletingCollectionId(null)
    }
  }

  const openAddRecipesPicker = async () => {
    setShowAddRecipesModal(true)
    setActionError(null)
    if (availableRecipes.length > 0) return

    try {
      const [favsRes, allRes] = await Promise.all([
        getFavoriteRecipes(token).catch(() => ({ recipes: [] as Recipe[] })),
        getAllRecipes({ page: 1, limit: 30 }, token),
      ])
      const combined = new Map<number, Recipe>()
      for (const r of [...favsRes.recipes, ...allRes.recipes]) {
        combined.set(r.recipeId, r)
      }
      setAvailableRecipes(Array.from(combined.values()))
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to load recipes to add.',
      )
    }
  }

  const handleAddRecipe = async (recipe: Recipe) => {
    if (!selectedCollection) return
    setActionError(null)
    setAddingRecipeId(recipe.recipeId)

    try {
      await addRecipeToCollection(
        selectedCollection.collectionId,
        recipe.recipeId,
        token,
      )
      const updatedRecipes = [...(selectedCollection.recipes ?? []), recipe]
      setSelectedCollection({ ...selectedCollection, recipes: updatedRecipes })
      setCollections((prev) =>
        prev.map((c) =>
          c.collectionId === selectedCollection.collectionId
            ? { ...c, recipes: updatedRecipes }
            : c,
        ),
      )
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to add recipe to collection.',
      )
    } finally {
      setAddingRecipeId(null)
    }
  }

  const handleRemoveRecipe = async (recipeId: number) => {
    if (!selectedCollection) return
    setActionError(null)
    setRemovingRecipeId(recipeId)

    try {
      await removeRecipeFromCollection(
        selectedCollection.collectionId,
        recipeId,
        token,
      )
      const updatedRecipes = (selectedCollection.recipes ?? []).filter(
        (r) => r.recipeId !== recipeId,
      )
      setSelectedCollection({ ...selectedCollection, recipes: updatedRecipes })
      setCollections((prev) =>
        prev.map((c) =>
          c.collectionId === selectedCollection.collectionId
            ? { ...c, recipes: updatedRecipes }
            : c,
        ),
      )
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to remove recipe.',
      )
    } finally {
      setRemovingRecipeId(null)
    }
  }

  const selectedRecipeIds = new Set(
    (selectedCollection?.recipes ?? []).map((r) => Number(r.recipeId)),
  )

  return (
    <section
      aria-labelledby="collections-heading"
      className="min-h-screen w-full px-6 py-10 pl-16 sm:px-10 sm:pl-16 lg:px-12 lg:pl-16"
      style={{ backgroundColor: colors.background }}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header + Create Form */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <CommonText
              id="collections-heading"
              as="h1"
              variant="h1"
              family="heading"
              weight="bold"
              color="text"
              className="text-3xl tracking-tight sm:text-4xl"
              style={{ fontSize: undefined }}
            >
              Recipe Collections
            </CommonText>
            <CommonText as="p" variant="bodySm" color="textSecondary" className="mt-1">
              Organize your favorite dishes into custom boards like Desserts or Weeknight Dinners
            </CommonText>
          </div>

          <form onSubmit={handleCreateCollection} className="flex items-center gap-2">
            <input
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              placeholder="e.g., Weeknight Dinners"
              aria-label="New collection name"
              className="h-10 w-56 rounded-full border bg-white px-4 text-sm outline-none focus:border-[#173B2B]"
              style={{ borderColor: colors.border, color: colors.text }}
            />
            <CommonButton
              type="submit"
              variant="primary"
              size="md"
              isLoading={isCreating}
              leftIcon={<FolderPlus className="h-4 w-4" aria-hidden="true" />}
            >
              Create
            </CommonButton>
          </form>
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

        {isLoading ? (
          <CardsSkeleton variant="recipe" count={4} />
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 rounded-2xl border p-8 text-center"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <CommonText variant="body" color="error" weight="medium">
              {error}
            </CommonText>
            <CommonButton variant="primary" size="sm" onClick={handleRetryCollections}>
              Try Again
            </CommonButton>
          </div>
        ) : collections.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center gap-3 rounded-2xl border p-12 text-center"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <Bookmark
              className="h-10 w-10"
              style={{ color: colors.textMuted }}
              aria-hidden="true"
            />
            <CommonText variant="h3" color="text">
              No collections yet
            </CommonText>
            <CommonText variant="bodySm" color="textSecondary">
              Create your first collection above to group your favorite recipes together.
            </CommonText>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Sidebar List of Collections */}
            <div className="space-y-2.5 lg:col-span-4">
              {collections.map((col) => {
                const isSelected =
                  selectedCollection?.collectionId === col.collectionId
                const count = col.recipes?.length ?? 0
                return (
                  <button
                    key={col.collectionId}
                    type="button"
                    onClick={() => void handleSelectCollection(col)}
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition-all',
                      isSelected
                        ? 'border-[#173B2B] bg-[#173B2B] text-[#FFF8EF] shadow-sm'
                        : 'border-[#E5D7C6] bg-[#FFFAF4] text-[#211F1A] hover:bg-[#F7EBDD]',
                    )}
                  >
                    <div className="min-w-0 flex-1 pr-3">
                      <p className="truncate text-sm font-semibold">
                        {col.collectionName}
                      </p>
                      <p
                        className={cn(
                          'mt-0.5 text-xs',
                          isSelected ? 'text-[#FFF8EF]/75' : 'text-[#665F55]',
                        )}
                      >
                        {count} {count === 1 ? 'recipe' : 'recipes'}
                      </p>
                    </div>
                    <Bookmark
                      className="h-4 w-4 shrink-0"
                      style={{
                        color: isSelected ? colors.secondary : colors.primary,
                      }}
                      aria-hidden="true"
                    />
                  </button>
                )
              })}
            </div>

            {/* Selected Collection Details */}
            <div className="lg:col-span-8">
              {selectedCollection && (
                <div
                  className="space-y-5 rounded-2xl border p-5 sm:p-6"
                  style={{
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: colors.border }}>
                    {isEditingName ? (
                      <form
                        onSubmit={handleRenameCollection}
                        className="flex flex-1 flex-wrap items-center gap-2"
                      >
                        <input
                          type="text"
                          value={editNameValue}
                          onChange={(e) => setEditNameValue(e.target.value)}
                          className="h-9 flex-1 rounded-lg border bg-white px-3 text-sm outline-none focus:border-[#173B2B]"
                          style={{ borderColor: colors.border }}
                        />
                        <CommonButton
                          type="submit"
                          variant="primary"
                          size="sm"
                          isLoading={isSavingName}
                        >
                          Save
                        </CommonButton>
                        <CommonButton
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setIsEditingName(false)}
                        >
                          Cancel
                        </CommonButton>
                      </form>
                    ) : (
                      <>
                        <div>
                          <CommonText
                            as="h2"
                            variant="h2"
                            family="heading"
                            weight="bold"
                            color="text"
                          >
                            {selectedCollection.collectionName}
                          </CommonText>
                          <CommonText variant="caption" color="textSecondary">
                            {(selectedCollection.recipes ?? []).length} saved{' '}
                            {(selectedCollection.recipes ?? []).length === 1
                              ? 'recipe'
                              : 'recipes'}
                          </CommonText>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <CommonButton
                            variant="primary"
                            size="sm"
                            leftIcon={<Plus className="h-3.5 w-3.5" />}
                            onClick={() => void openAddRecipesPicker()}
                          >
                            Add Recipes
                          </CommonButton>
                          <CommonButton
                            variant="outline"
                            size="sm"
                            leftIcon={<Pencil className="h-3.5 w-3.5" />}
                            onClick={() => {
                              setEditNameValue(selectedCollection.collectionName)
                              setIsEditingName(true)
                            }}
                          >
                            Rename
                          </CommonButton>

                          {confirmDeleteId === selectedCollection.collectionId ? (
                            <div className="flex items-center gap-1.5">
                              <CommonButton
                                variant="outline"
                                size="sm"
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Cancel
                              </CommonButton>
                              <CommonButton
                                variant="accent"
                                size="sm"
                                className="bg-[#B84D3D] hover:bg-[#9c3e30]"
                                isLoading={
                                  deletingCollectionId === selectedCollection.collectionId
                                }
                                onClick={() =>
                                  void handleDeleteCollection(
                                    selectedCollection.collectionId,
                                  )
                                }
                              >
                                Confirm
                              </CommonButton>
                            </div>
                          ) : (
                            <CommonButton
                              variant="outline"
                              size="sm"
                              className="text-[#B84D3D] hover:bg-[#FDECEC]"
                              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                              onClick={() =>
                                setConfirmDeleteId(selectedCollection.collectionId)
                              }
                            >
                              Delete
                            </CommonButton>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  {isLoadingDetail ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Skeleton rounded="xl" className="h-44 w-full" />
                      <Skeleton rounded="xl" className="h-44 w-full" />
                    </div>
                  ) : (selectedCollection.recipes ?? []).length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                      <UtensilsCrossed
                        className="h-8 w-8"
                        style={{ color: colors.textMuted }}
                        aria-hidden="true"
                      />
                      <CommonText variant="h3" color="text">
                        This collection is empty
                      </CommonText>
                      <CommonText variant="bodySm" color="textSecondary">
                        Add recipes to start organizing this collection.
                      </CommonText>
                      <CommonButton
                        variant="secondary"
                        size="sm"
                        className="mt-2"
                        onClick={() => void openAddRecipesPicker()}
                      >
                        Browse Recipes to Add
                      </CommonButton>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {(selectedCollection.recipes ?? []).map((recipe) => {
                        const imageUrl = recipe.images?.[0]
                        const totalMins =
                          (Number(recipe.preparationTime) || 0) +
                          (Number(recipe.cookingTime) || 0)
                        return (
                          <article
                            key={recipe.recipeId}
                            className="flex flex-col overflow-hidden rounded-xl border bg-white"
                            style={{ borderColor: colors.border }}
                          >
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
                              className="relative aspect-[21/10] w-full cursor-pointer overflow-hidden"
                              style={{ backgroundColor: colors.backgroundAlt }}
                            >
                              {imageUrl ? (
                                <img
                                  src={imageUrl}
                                  alt={recipe.recipeTitle}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                  <UtensilsCrossed
                                    className="h-6 w-6 opacity-40"
                                    style={{ color: colors.textMuted }}
                                  />
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                              <div
                                className="min-w-0 flex-1 cursor-pointer"
                                onClick={() =>
                                  navigate(`/recipes/${recipe.recipeId}`, {
                                    state: { recipe },
                                  })
                                }
                              >
                                <CommonText
                                  as="h3"
                                  variant="label"
                                  weight="bold"
                                  color="text"
                                  truncate
                                >
                                  {recipe.recipeTitle}
                                </CommonText>
                                <CommonText variant="caption" color="textSecondary">
                                  {recipe.cuisine} • {totalMins} mins
                                </CommonText>
                              </div>

                              <button
                                type="button"
                                disabled={removingRecipeId === recipe.recipeId}
                                onClick={() => void handleRemoveRecipe(recipe.recipeId)}
                                aria-label={`Remove ${recipe.recipeTitle} from collection`}
                                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#B84D3D] hover:bg-[#FDECEC] disabled:opacity-50"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </article>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modal to pick recipes to add to the selected collection */}
        {showAddRecipesModal && selectedCollection && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Add recipes to collection"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <div
              className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-2xl border p-5 shadow-2xl"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              <div className="mb-3 flex items-center justify-between border-b pb-3" style={{ borderColor: colors.border }}>
                <div>
                  <CommonText as="h3" variant="h3" weight="bold" color="text">
                    Add to {selectedCollection.collectionName}
                  </CommonText>
                  <CommonText variant="caption" color="textSecondary">
                    Select recipes to include in this collection
                  </CommonText>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddRecipesModal(false)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-[#F7EBDD]"
                  aria-label="Close modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                {availableRecipes.length === 0 ? (
                  <p className="py-6 text-center text-sm text-[#665F55]">
                    No recipes available to add yet.
                  </p>
                ) : (
                  availableRecipes.map((recipe) => {
                    const alreadyAdded = selectedRecipeIds.has(Number(recipe.recipeId))
                    return (
                      <div
                        key={recipe.recipeId}
                        className="flex items-center justify-between gap-3 rounded-xl border bg-white px-3.5 py-2.5"
                        style={{ borderColor: colors.border }}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#211F1A]">
                            {recipe.recipeTitle}
                          </p>
                          <p className="text-xs text-[#665F55]">
                            {recipe.cuisine} • {recipe.difficulty}
                          </p>
                        </div>

                        {alreadyAdded ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F3EC] px-3 py-1 text-xs font-semibold text-[#173B2B]">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Added
                          </span>
                        ) : (
                          <CommonButton
                            size="sm"
                            variant="secondary"
                            isLoading={addingRecipeId === recipe.recipeId}
                            onClick={() => void handleAddRecipe(recipe)}
                          >
                            Add
                          </CommonButton>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export default Collections
