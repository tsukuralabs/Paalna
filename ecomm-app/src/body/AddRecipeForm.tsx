import {
  Check,
  ChefHat,
  Clock,
  GripVertical,
  Image as ImageIcon,
  Leaf,
  ListOrdered,
  Pencil,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { CommonButton, CommonText, RecipeImage, Skeleton } from '../components'
import { BackButton, PublishRecipeButton } from '../components/buttons/Buttons'
import {
  createRecipe,
  DIETARY_PREFERENCES,
  getRecipeById,
  updateRecipe,
  type DietaryPreference,
  type Recipe,
  type RecipeDifficulty,
} from '../services/recipeService'
import { uploadRecipeImage } from '../services/uploadService'
import { selectAuthToken } from '../store/authSlice'
import { useAppSelector } from '../store/hooks'
import { colors } from '../theme/colors'
import { cn } from '../utils/cn'

type FormTab = 'ingredients' | 'instructions' | 'images'

interface IngredientRow {
  name: string
  quantity: string
  unit: string
}

interface RecipeDraft {
  recipeTitle: string
  cuisine: string
  difficulty: RecipeDifficulty
  dietaryPreference: DietaryPreference
  preparationTime: string
  cookingTime: string
  servings: string
  description: string
  ingredients: IngredientRow[]
  instructions: string[]
  images: string[]
}

const DRAFT_STORAGE_KEY = 'recipe_haven_draft'

const CUISINE_FLAGS: Record<string, string> = {
  'North Indian': '🇮🇳',
  'South Indian': '🇮🇳',
  Indian: '🇮🇳',
  Italian: '🇮🇹',
  Asian: '🥢',
  Mexican: '🇲🇽',
  Mediterranean: '🫒',
  American: '🇺🇸',
  Continental: '🍽️',
}

const CUISINES = Object.keys(CUISINE_FLAGS)

const UNITS = ['g', 'kg', 'ml', 'l', 'cup', 'tbsp', 'tsp', 'medium', 'large', 'pcs']

function readSavedDraft(): RecipeDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as RecipeDraft
  } catch {
    return null
  }
}

function normalizeIngredients(raw: unknown): IngredientRow[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [{ name: '', quantity: '', unit: 'g' }]
  }
  return raw.map((item) => {
    if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>
      return {
        name: String(obj.name ?? ''),
        quantity: String(obj.quantity ?? ''),
        unit: String(obj.unit ?? 'g'),
      }
    }
    return { name: String(item), quantity: '', unit: 'g' }
  })
}

function normalizeInstructions(raw: unknown): string[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return ['']
  }
  return raw.map((step) => {
    if (step && typeof step === 'object') {
      const obj = step as Record<string, unknown>
      return String(obj.description ?? obj.instruction ?? '')
    }
    return String(step)
  })
}

function normalizeDietary(value?: string): DietaryPreference {
  if (
    value &&
    DIETARY_PREFERENCES.includes(value as DietaryPreference)
  ) {
    return value as DietaryPreference
  }
  return 'Vegetarian'
}

const AddRecipeForm = () => {
  const { recipeId } = useParams<{ recipeId: string }>()
  const isEditMode = Boolean(recipeId)
  const location = useLocation()
  const navigate = useNavigate()
  const token = useAppSelector(selectAuthToken)

  const stateRecipe = (location.state as { recipe?: Recipe } | null)?.recipe
  const preloadedRecipe =
    isEditMode && stateRecipe && String(stateRecipe.recipeId) === String(recipeId)
      ? stateRecipe
      : null

  const [initialDraft] = useState<RecipeDraft | null>(() =>
    isEditMode ? null : readSavedDraft(),
  )

  const [isLoadingRecipe, setIsLoadingRecipe] = useState<boolean>(
    isEditMode && !preloadedRecipe,
  )
  const [activeTab, setActiveTab] = useState<FormTab>('ingredients')
  const [recipeTitle, setRecipeTitle] = useState(
    preloadedRecipe?.recipeTitle ?? initialDraft?.recipeTitle ?? '',
  )
  const [cuisine, setCuisine] = useState(
    preloadedRecipe?.cuisine ?? initialDraft?.cuisine ?? 'North Indian',
  )
  const [difficulty, setDifficulty] = useState<RecipeDifficulty>(
    (preloadedRecipe?.difficulty as RecipeDifficulty) ??
      initialDraft?.difficulty ??
      'Medium',
  )
  const [dietaryPreference, setDietaryPreference] = useState<DietaryPreference>(
    preloadedRecipe
      ? normalizeDietary(preloadedRecipe.dietaryPreference)
      : initialDraft?.dietaryPreference ?? 'Vegetarian',
  )
  const [preparationTime, setPreparationTime] = useState(
    preloadedRecipe
      ? String(preloadedRecipe.preparationTime ?? 20)
      : initialDraft?.preparationTime ?? '20',
  )
  const [cookingTime, setCookingTime] = useState(
    preloadedRecipe
      ? String(preloadedRecipe.cookingTime ?? 30)
      : initialDraft?.cookingTime ?? '30',
  )
  const [servings, setServings] = useState(
    preloadedRecipe
      ? String(preloadedRecipe.servings ?? 4)
      : initialDraft?.servings ?? '4',
  )
  const [description, setDescription] = useState(
    preloadedRecipe?.description ?? initialDraft?.description ?? '',
  )

  const [ingredients, setIngredients] = useState<IngredientRow[]>(
    preloadedRecipe
      ? normalizeIngredients(preloadedRecipe.ingredients)
      : initialDraft?.ingredients?.length
        ? initialDraft.ingredients
        : [{ name: '', quantity: '', unit: 'g' }],
  )
  const [instructions, setInstructions] = useState<string[]>(
    preloadedRecipe
      ? normalizeInstructions(preloadedRecipe.instructions)
      : initialDraft?.instructions?.length
        ? initialDraft.instructions
        : [''],
  )
  const [images, setImages] = useState<string[]>(
    preloadedRecipe
      ? preloadedRecipe.images && preloadedRecipe.images.length > 0
        ? preloadedRecipe.images
        : ['']
      : initialDraft?.images?.length
        ? initialDraft.images
        : [''],
  )

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [localPreviews, setLocalPreviews] = useState<Record<string, string>>({})
  const [draftSaved, setDraftSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!isEditMode || !recipeId || preloadedRecipe) return

    let isCancelled = false

    getRecipeById(recipeId, token)
      .then((res) => {
        if (isCancelled) return
        const r = res.recipe
        setRecipeTitle(r.recipeTitle ?? '')
        setCuisine(r.cuisine || 'North Indian')
        setDifficulty((r.difficulty as RecipeDifficulty) || 'Medium')
        setDietaryPreference(normalizeDietary(r.dietaryPreference))
        setPreparationTime(String(r.preparationTime ?? 0))
        setCookingTime(String(r.cookingTime ?? 0))
        setServings(String(r.servings ?? 1))
        setDescription(r.description ?? '')
        setIngredients(normalizeIngredients(r.ingredients))
        setInstructions(normalizeInstructions(r.instructions))
        setImages(r.images && r.images.length > 0 ? r.images : [''])
        setError(null)
      })
      .catch((err) => {
        if (isCancelled) return
        setError(err instanceof Error ? err.message : 'Unable to load recipe.')
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingRecipe(false)
      })

    return () => {
      isCancelled = true
    }
  }, [isEditMode, recipeId, preloadedRecipe, token])

  const validImages = images.map((url) => url.trim()).filter(Boolean)
  const previewImage = validImages[0] ?? null
  const totalMinutes = (Number(preparationTime) || 0) + (Number(cookingTime) || 0)
  const cuisineOptions = CUISINES.includes(cuisine) ? CUISINES : [cuisine, ...CUISINES]

  useEffect(() => {
    if (!draftSaved) return
    const timer = window.setTimeout(() => setDraftSaved(false), 3000)
    return () => window.clearTimeout(timer)
  }, [draftSaved])

  const handleSaveDraft = () => {
    const draft: RecipeDraft = {
      recipeTitle,
      cuisine,
      difficulty,
      dietaryPreference,
      preparationTime,
      cookingTime,
      servings,
      description,
      ingredients,
      instructions,
      images,
    }
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft))
      setDraftSaved(true)
      setError(null)
    } catch {
      setError('Unable to save draft locally.')
    }
  }

  const handleIngredientChange = (
    index: number,
    field: keyof IngredientRow,
    value: string,
  ) => {
    setIngredients((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    )
  }

  const handleInstructionChange = (index: number, value: string) => {
    setInstructions((prev) => prev.map((step, idx) => (idx === index ? value : step)))
  }

  const handleImageChange = (index: number, value: string) => {
    setImages((prev) => prev.map((url, idx) => (idx === index ? value : url)))
  }

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setError(null)
    setIsUploadingImage(true)

    try {
      const uploadedKeys: string[] = []
      const previewEntries: Record<string, string> = {}

      for (const file of Array.from(files)) {
        const { key } = await uploadRecipeImage(file, token)
        uploadedKeys.push(key)
        previewEntries[key] = URL.createObjectURL(file)
      }

      setLocalPreviews((prev) => ({ ...prev, ...previewEntries }))
      setImages((prev) => {
        const existing = prev.map((v) => v.trim()).filter(Boolean)
        return [...existing, ...uploadedKeys]
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload image to S3.')
    } finally {
      setIsUploadingImage(false)
      e.target.value = ''
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    const cleanTitle = recipeTitle.trim()
    const cleanIngredients = ingredients
      .map((item) => ({
        name: item.name.trim(),
        quantity: item.quantity.trim(),
        unit: item.unit.trim(),
      }))
      .filter((item) => item.name.length > 0)
    const cleanInstructions = instructions.map((step) => step.trim()).filter(Boolean)

    if (!cleanTitle) {
      setError('Recipe title is required.')
      return
    }
    if (cleanIngredients.length === 0) {
      setError('Please add at least one ingredient.')
      setActiveTab('ingredients')
      return
    }
    if (cleanInstructions.length === 0) {
      setError('Please add at least one instruction step.')
      return
    }

    const payload = {
      recipeTitle: cleanTitle,
      cuisine,
      difficulty,
      dietaryPreference,
      preparationTime: Math.max(0, Math.round(Number(preparationTime) || 0)),
      cookingTime: Math.max(0, Math.round(Number(cookingTime) || 0)),
      servings: Math.max(1, Math.round(Number(servings) || 1)),
      description: description.trim() || undefined,
      ingredients: cleanIngredients,
      instructions: cleanInstructions,
      images: validImages,
    }

    setIsSubmitting(true)
    try {
      if (isEditMode && recipeId) {
        const res = await updateRecipe(recipeId, payload, token)
        navigate(`/recipes/${recipeId}`, { state: { recipe: res.recipe } })
      } else {
        await createRecipe(
          {
            ...payload,
            images: validImages.length > 0 ? validImages : undefined,
          },
          token,
        )
        try {
          localStorage.removeItem(DRAFT_STORAGE_KEY)
        } catch {
          // Ignore storage cleanup failures
        }
        navigate('/my-recipes')
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEditMode
            ? 'Unable to update recipe.'
            : 'Unable to publish recipe.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoadingRecipe) {
    return (
      <section
        className="min-h-screen w-full px-6 py-8 pl-16 sm:px-10 sm:pl-16 lg:px-12 lg:pl-16"
        style={{ backgroundColor: colors.background }}
      >
        <div className="mx-auto max-w-6xl space-y-6">
          <Skeleton rounded="md" className="h-10 w-64" />
          <Skeleton rounded="2xl" className="h-72 w-full" />
          <Skeleton rounded="2xl" className="h-64 w-full" />
        </div>
      </section>
    )
  }

  return (
    <section
      aria-labelledby="create-recipe-heading"
      className="min-h-screen w-full px-6 py-8 pl-16 sm:px-10 sm:pl-16 lg:px-12 lg:pl-16"
      style={{ backgroundColor: colors.background }}
    >
      <form onSubmit={handleSubmit} className="mx-auto max-w-6xl space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <BackButton
              className="h-auto border-transparent bg-transparent px-0 py-0.5 text-sm font-medium shadow-none hover:bg-transparent hover:opacity-75"
              onClick={() =>
                navigate(isEditMode && recipeId ? `/recipes/${recipeId}` : '/my-recipes')
              }
            >
              {isEditMode ? 'Back to Recipe' : 'Back to My Recipes'}
            </BackButton>
            <div>
              <CommonText
                id="create-recipe-heading"
                as="h1"
                variant="h1"
                family="heading"
                weight="bold"
                color="text"
                className="text-3xl tracking-tight sm:text-4xl"
                style={{ fontSize: undefined }}
              >
                {isEditMode ? 'Edit Recipe' : 'Create a New Recipe'}
              </CommonText>
              <CommonText as="p" variant="bodySm" color="textSecondary" className="mt-1">
                {isEditMode
                  ? 'Update your recipe details, ingredients, or instructions'
                  : 'Share your culinary creation with the community'}
              </CommonText>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!isEditMode && draftSaved && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
                style={{
                  backgroundColor: '#E8F3EC',
                  color: colors.primary,
                }}
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Draft saved
              </span>
            )}
            {!isEditMode && (
              <CommonButton
                type="button"
                variant="outline"
                size="md"
                className="bg-[#FFFAF4]"
                onClick={handleSaveDraft}
              >
                Save Draft
              </CommonButton>
            )}
            <PublishRecipeButton isLoading={isSubmitting} disabled={isUploadingImage}>
              {isEditMode ? 'Save Changes' : 'Publish Recipe'}
            </PublishRecipeButton>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border px-4 py-3 text-sm font-medium"
            style={{
              backgroundColor: '#FDECEC',
              borderColor: colors.error,
              color: colors.error,
            }}
          >
            {error}
          </div>
        )}

        {/* Two-Column Form + Live Preview */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Details + Tabs */}
          <div className="space-y-6 lg:col-span-7">
            {/* Recipe Details Card */}
            <div
              className="space-y-4 rounded-2xl border bg-[#FFFAF4] p-5 sm:p-6"
              style={{ borderColor: colors.border }}
            >
              <CommonText
                as="h2"
                variant="h3"
                weight="bold"
                color="text"
                className="text-lg"
                style={{ fontSize: undefined }}
              >
                Recipe Details
              </CommonText>

              <div className="flex flex-col gap-4 sm:flex-row">
                {/* Cover Thumbnail with Pencil Badge */}
                <button
                  type="button"
                  onClick={() => setActiveTab('images')}
                  title="Edit recipe image URL"
                  className="relative flex h-36 w-full shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border sm:w-36"
                  style={{
                    backgroundColor: colors.backgroundAlt,
                    borderColor: colors.border,
                  }}
                >
                  {previewImage ? (
                    <RecipeImage
                      src={localPreviews[previewImage] ?? previewImage}
                      alt="Recipe cover preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-center">
                      <ImageIcon
                        className="h-6 w-6 opacity-60"
                        style={{ color: colors.textMuted }}
                      />
                      <span className="text-[11px]" style={{ color: colors.textMuted }}>
                        Add Image URL
                      </span>
                    </div>
                  )}
                  <span
                    className="absolute right-2 bottom-2 flex h-7 w-7 items-center justify-center rounded-full shadow-sm"
                    style={{ backgroundColor: colors.primaryDark, color: colors.textOnDark }}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>

                {/* Title + Meta Grid */}
                <div className="flex-1 space-y-3">
                  <div>
                    <label
                      htmlFor="recipe-title"
                      className="mb-1 block text-xs font-medium"
                      style={{ color: colors.text }}
                    >
                      Recipe Title <span style={{ color: colors.error }}>*</span>
                    </label>
                    <input
                      id="recipe-title"
                      type="text"
                      value={recipeTitle}
                      onChange={(e) => setRecipeTitle(e.target.value)}
                      placeholder="e.g. Butter Chicken"
                      className="w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-[#173B2B]"
                      style={{ borderColor: colors.border, color: colors.text }}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor="recipe-cuisine"
                        className="mb-1 block text-xs font-medium"
                        style={{ color: colors.text }}
                      >
                        Cuisine
                      </label>
                      <div className="relative flex items-center">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute left-2.5 text-sm leading-none"
                        >
                          {CUISINE_FLAGS[cuisine] ?? '🍽️'}
                        </span>
                        <select
                          id="recipe-cuisine"
                          value={cuisine}
                          onChange={(e) => setCuisine(e.target.value)}
                          className="w-full rounded-lg border bg-white py-2 pr-2.5 pl-8 text-sm outline-none focus:border-[#173B2B]"
                          style={{ borderColor: colors.border, color: colors.text }}
                        >
                          {cuisineOptions.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="recipe-difficulty"
                        className="mb-1 block text-xs font-medium"
                        style={{ color: colors.text }}
                      >
                        Difficulty
                      </label>
                      <div className="relative flex items-center">
                        <ChefHat
                          className="pointer-events-none absolute left-2.5 h-4 w-4"
                          style={{ color: colors.warning }}
                        />
                        <select
                          id="recipe-difficulty"
                          value={difficulty}
                          onChange={(e) => setDifficulty(e.target.value as RecipeDifficulty)}
                          className="w-full rounded-lg border bg-white py-2 pr-2.5 pl-8 text-sm outline-none focus:border-[#173B2B]"
                          style={{ borderColor: colors.border, color: colors.text }}
                        >
                          <option value="Easy">Easy</option>
                          <option value="Medium">Medium</option>
                          <option value="Hard">Hard</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="recipe-dietary"
                        className="mb-1 block text-xs font-medium"
                        style={{ color: colors.text }}
                      >
                        Dietary Preference
                      </label>
                      <div className="relative flex items-center">
                        <Sparkles
                          className="pointer-events-none absolute left-2.5 h-4 w-4"
                          style={{ color: colors.primary }}
                        />
                        <select
                          id="recipe-dietary"
                          value={dietaryPreference}
                          onChange={(e) =>
                            setDietaryPreference(e.target.value as DietaryPreference)
                          }
                          className="w-full rounded-lg border bg-white py-2 pr-2.5 pl-8 text-sm outline-none focus:border-[#173B2B]"
                          style={{ borderColor: colors.border, color: colors.text }}
                        >
                          {DIETARY_PREFERENCES.map((pref) => (
                            <option key={pref} value={pref}>
                              {pref}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor="recipe-prep-time"
                        className="mb-1 block text-xs font-medium"
                        style={{ color: colors.text }}
                      >
                        Prep Time
                      </label>
                      <div className="relative flex items-center">
                        <Clock
                          className="pointer-events-none absolute left-2.5 h-4 w-4"
                          style={{ color: colors.textSecondary }}
                        />
                        <input
                          id="recipe-prep-time"
                          type="number"
                          min={0}
                          value={preparationTime}
                          onChange={(e) => setPreparationTime(e.target.value)}
                          className="w-full rounded-lg border bg-white py-2 pr-9 pl-8 text-sm outline-none focus:border-[#173B2B]"
                          style={{ borderColor: colors.border, color: colors.text }}
                        />
                        <span
                          className="pointer-events-none absolute right-2 text-[11px]"
                          style={{ color: colors.textMuted }}
                        >
                          m
                        </span>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="recipe-cook-time"
                        className="mb-1 block text-xs font-medium"
                        style={{ color: colors.text }}
                      >
                        Cook Time
                      </label>
                      <div className="relative flex items-center">
                        <Clock
                          className="pointer-events-none absolute left-2.5 h-4 w-4"
                          style={{ color: colors.textSecondary }}
                        />
                        <input
                          id="recipe-cook-time"
                          type="number"
                          min={0}
                          value={cookingTime}
                          onChange={(e) => setCookingTime(e.target.value)}
                          className="w-full rounded-lg border bg-white py-2 pr-9 pl-8 text-sm outline-none focus:border-[#173B2B]"
                          style={{ borderColor: colors.border, color: colors.text }}
                        />
                        <span
                          className="pointer-events-none absolute right-2 text-[11px]"
                          style={{ color: colors.textMuted }}
                        >
                          m
                        </span>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="recipe-servings"
                        className="mb-1 block text-xs font-medium"
                        style={{ color: colors.text }}
                      >
                        Servings
                      </label>
                      <div className="relative flex items-center">
                        <Users
                          className="pointer-events-none absolute left-2.5 h-4 w-4"
                          style={{ color: colors.textSecondary }}
                        />
                        <input
                          id="recipe-servings"
                          type="number"
                          min={1}
                          value={servings}
                          onChange={(e) => setServings(e.target.value)}
                          className="w-full rounded-lg border bg-white py-2 pr-2.5 pl-8 text-sm outline-none focus:border-[#173B2B]"
                          style={{ borderColor: colors.border, color: colors.text }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Short Description */}
              <div>
                <label
                  htmlFor="recipe-description"
                  className="mb-1 block text-xs font-medium"
                  style={{ color: colors.text }}
                >
                  Short Description
                </label>
                <textarea
                  id="recipe-description"
                  rows={2}
                  maxLength={300}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="A rich and creamy North Indian classic, made with tender chicken and aromatic spices."
                  className="w-full resize-none rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-[#173B2B]"
                  style={{ borderColor: colors.border, color: colors.text }}
                />
                <div className="mt-1 text-right text-[11px]" style={{ color: colors.textMuted }}>
                  {description.length}/300
                </div>
              </div>
            </div>

            {/* Tabbed Ingredients / Instructions / Images */}
            <div>
              <div className="flex gap-1.5 pl-1">
                {(
                  [
                    { id: 'ingredients', label: 'Ingredients', icon: Leaf },
                    { id: 'instructions', label: 'Instructions', icon: ListOrdered },
                    { id: 'images', label: 'Images', icon: ImageIcon },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon
                  const isActive = activeTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        'inline-flex cursor-pointer items-center gap-2 rounded-t-xl border border-b-0 px-4 py-2 text-xs font-medium transition-colors sm:text-sm',
                        isActive
                          ? 'bg-[#173B2B] text-[#FFF8EF]'
                          : 'bg-[#F3E7D7] text-[#211F1A] hover:bg-[#EADBC7]',
                      )}
                      style={{ borderColor: isActive ? '#173B2B' : colors.border }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {tab.label}
                    </button>
                  )
                })}
              </div>

              <div
                className="rounded-2xl rounded-tl-none border bg-[#FFFAF4] p-5 sm:p-6"
                style={{ borderColor: colors.border }}
              >
                {activeTab === 'ingredients' && (
                  <div className="space-y-3">
                    <div>
                      <CommonText as="h3" variant="h3" weight="bold" color="text">
                        Ingredients
                      </CommonText>
                      <CommonText variant="caption" color="textSecondary">
                        Add all the ingredients with quantities
                      </CommonText>
                    </div>

                    <div className="space-y-2.5">
                      {ingredients.map((row, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <GripVertical
                            className="h-4 w-4 shrink-0"
                            style={{ color: colors.textMuted }}
                            aria-hidden="true"
                          />
                          <input
                            type="text"
                            placeholder="Ingredient name"
                            value={row.name}
                            onChange={(e) =>
                              handleIngredientChange(idx, 'name', e.target.value)
                            }
                            className="flex-1 rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-[#173B2B]"
                            style={{ borderColor: colors.border }}
                          />
                          <input
                            type="text"
                            placeholder="Qty"
                            value={row.quantity}
                            onChange={(e) =>
                              handleIngredientChange(idx, 'quantity', e.target.value)
                            }
                            className="w-20 rounded-lg border bg-white px-2.5 py-2 text-sm outline-none focus:border-[#173B2B]"
                            style={{ borderColor: colors.border }}
                          />
                          <select
                            value={row.unit}
                            onChange={(e) =>
                              handleIngredientChange(idx, 'unit', e.target.value)
                            }
                            className="w-24 rounded-lg border bg-white px-2 py-2 text-sm outline-none focus:border-[#173B2B]"
                            style={{ borderColor: colors.border }}
                          >
                            {UNITS.map((unit) => (
                              <option key={unit} value={unit}>
                                {unit}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setIngredients((prev) =>
                                prev.length > 1
                                  ? prev.filter((_, i) => i !== idx)
                                  : prev,
                              )
                            }
                            aria-label="Remove ingredient"
                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#B84D3D] hover:bg-[#FDECEC]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <CommonButton
                      variant="secondary"
                      size="sm"
                      leftIcon={<Plus className="h-3.5 w-3.5" />}
                      onClick={() =>
                        setIngredients((prev) => [
                          ...prev,
                          { name: '', quantity: '', unit: 'g' },
                        ])
                      }
                    >
                      Add Ingredient
                    </CommonButton>
                  </div>
                )}

                {activeTab === 'instructions' && (
                  <div className="space-y-3">
                    <div>
                      <CommonText as="h3" variant="h3" weight="bold" color="text">
                        Cooking Instructions
                      </CommonText>
                      <CommonText variant="caption" color="textSecondary">
                        Add step-by-step instructions
                      </CommonText>
                    </div>

                    <div className="space-y-2.5">
                      {instructions.map((step, idx) => (
                        <div key={idx} className="flex items-center gap-2.5">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                            style={{
                              backgroundColor: colors.primary,
                              color: colors.textOnDark,
                            }}
                          >
                            {idx + 1}
                          </span>
                          <input
                            type="text"
                            placeholder={`Step ${idx + 1} instructions...`}
                            value={step}
                            onChange={(e) => handleInstructionChange(idx, e.target.value)}
                            className="flex-1 rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-[#173B2B]"
                            style={{ borderColor: colors.border }}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setInstructions((prev) =>
                                prev.length > 1
                                  ? prev.filter((_, i) => i !== idx)
                                  : prev,
                              )
                            }
                            aria-label="Remove step"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#B84D3D] hover:bg-[#FDECEC]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <CommonButton
                      variant="secondary"
                      size="sm"
                      leftIcon={<Plus className="h-3.5 w-3.5" />}
                      onClick={() => setInstructions((prev) => [...prev, ''])}
                    >
                      Add Step
                    </CommonButton>
                  </div>
                )}

                {activeTab === 'images' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <CommonText as="h3" variant="h3" weight="bold" color="text">
                          Recipe Images (S3 Upload)
                        </CommonText>
                        <CommonText variant="caption" color="textSecondary">
                          Upload images directly to S3 — only the permanent S3 key is saved in the database
                        </CommonText>
                      </div>

                      <div>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                          multiple
                          onChange={(e) => void handleFileUpload(e)}
                          className="hidden"
                        />
                        <CommonButton
                          type="button"
                          variant="primary"
                          size="sm"
                          isLoading={isUploadingImage}
                          leftIcon={<Upload className="h-3.5 w-3.5" aria-hidden="true" />}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {isUploadingImage ? 'Uploading...' : 'Upload to S3'}
                        </CommonButton>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {images.map((url, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <div
                            className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border"
                            style={{
                              borderColor: colors.border,
                              backgroundColor: colors.backgroundAlt,
                            }}
                          >
                            {url.trim() ? (
                              <RecipeImage
                                src={localPreviews[url.trim()] ?? url.trim()}
                                alt={`Image ${idx + 1}`}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <ImageIcon
                                  className="h-4 w-4 opacity-40"
                                  style={{ color: colors.textMuted }}
                                />
                              </div>
                            )}
                          </div>
                          <input
                            type="text"
                            placeholder="S3 key (e.g. recipes/1/photo.jpg) or image URL"
                            value={url}
                            onChange={(e) => handleImageChange(idx, e.target.value)}
                            className="flex-1 rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-[#173B2B]"
                            style={{ borderColor: colors.border }}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setImages((prev) =>
                                prev.length > 1
                                  ? prev.filter((_, i) => i !== idx)
                                  : [''],
                              )
                            }
                            aria-label="Remove image"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#B84D3D] hover:bg-[#FDECEC]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <CommonButton
                      variant="secondary"
                      size="sm"
                      leftIcon={<Plus className="h-3.5 w-3.5" />}
                      onClick={() => setImages((prev) => [...prev, ''])}
                    >
                      Add Image Key / URL
                    </CommonButton>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Live Recipe Preview */}
          <div className="lg:col-span-5">
            <div
              className="sticky top-6 relative space-y-4 overflow-hidden rounded-2xl border p-5 sm:p-6"
              style={{
                backgroundColor: '#FAF0E2',
                borderColor: colors.border,
              }}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 140 140"
                fill="none"
                className="pointer-events-none absolute right-2 bottom-2 h-28 w-28 select-none opacity-25"
              >
                <path
                  d="M126 132C112 96 88 68 48 44"
                  stroke="#7A7062"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <path
                  d="M104 98C96 80 100 62 114 50C116 68 112 84 104 98Z"
                  stroke="#7A7062"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
                <path
                  d="M84 74C66 72 52 78 42 90C58 92 72 86 84 74Z"
                  stroke="#7A7062"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
                <path
                  d="M68 58C64 42 68 28 80 18C84 32 80 46 68 58Z"
                  stroke="#7A7062"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
                <path
                  d="M116 116C98 114 82 118 70 128C86 132 102 128 116 116Z"
                  stroke="#7A7062"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
              </svg>
              <div className="flex items-center justify-between">
                <CommonText
                  as="h2"
                  variant="h3"
                  weight="bold"
                  color="text"
                  className="text-lg"
                  style={{ fontSize: undefined }}
                >
                  Recipe Preview
                </CommonText>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  style={{
                    backgroundColor: '#E8F3EC',
                    color: colors.primary,
                  }}
                >
                  {dietaryPreference}
                </span>
              </div>

              <div
                className="relative aspect-[16/10] w-full overflow-hidden rounded-xl"
                style={{ backgroundColor: colors.backgroundAlt }}
              >
                {previewImage ? (
                  <RecipeImage
                    src={localPreviews[previewImage] ?? previewImage}
                    alt={recipeTitle || 'Recipe preview'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <UtensilsCrossed
                      className="h-10 w-10 opacity-35"
                      style={{ color: colors.textMuted }}
                    />
                  </div>
                )}
              </div>

              <CommonText
                as="h3"
                variant="h2"
                family="heading"
                weight="bold"
                color="text"
                className="text-2xl"
                style={{ fontSize: undefined }}
              >
                {recipeTitle.trim() || 'Butter Chicken'}
              </CommonText>

              <CommonText as="p" variant="bodySm" color="textSecondary">
                {description.trim() ||
                  'Your short recipe description will appear here.'}
              </CommonText>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Star className="h-3.5 w-3.5 fill-[#EAB308] text-[#EAB308]" />
                  {cuisine}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {totalMinutes} mins
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {Number(servings) || 1} servings
                </span>
                <span className="inline-flex items-center gap-1">
                  <ChefHat className="h-3.5 w-3.5" />
                  {difficulty}
                </span>
              </div>

              <div className="border-t pt-3" style={{ borderColor: colors.divider }}>
                <CommonText
                  as="h4"
                  variant="h3"
                  family="heading"
                  weight="bold"
                  color="text"
                  className="mb-2 text-base"
                  style={{ fontSize: undefined }}
                >
                  Ingredients
                </CommonText>
                <ul className="space-y-1.5 text-xs" style={{ color: colors.text }}>
                  {ingredients
                    .filter((i) => i.name.trim())
                    .map((item, idx) => (
                      <li key={idx}>
                        • {item.name}
                        {item.quantity ? ` – ${item.quantity} ${item.unit}` : ''}
                      </li>
                    ))}
                  {ingredients.every((i) => !i.name.trim()) && (
                    <li style={{ color: colors.textSecondary }}>
                      • Add ingredients to see them here
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Full-Width Cooking Instructions Section */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between gap-4">
            <div>
              <CommonText as="h2" variant="h3" weight="bold" color="text">
                Cooking Instructions
              </CommonText>
              <CommonText variant="caption" color="textSecondary">
                Add step-by-step instructions
              </CommonText>
            </div>

            <CommonButton
              variant="outline"
              size="sm"
              className="bg-[#FFFAF4]"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => setInstructions((prev) => [...prev, ''])}
            >
              Add Step
            </CommonButton>
          </div>

          <div className="space-y-2.5">
            {instructions.map((step, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 rounded-xl border bg-[#FFFAF4] px-4 py-2.5"
                style={{ borderColor: colors.border }}
              >
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{ backgroundColor: colors.primary, color: colors.textOnDark }}
                >
                  {idx + 1}
                </span>
                <input
                  type="text"
                  placeholder={`Step ${idx + 1} instructions...`}
                  value={step}
                  onChange={(e) => handleInstructionChange(idx, e.target.value)}
                  className="flex-1 bg-transparent text-sm outline-none"
                  style={{ color: colors.text }}
                />
                <button
                  type="button"
                  onClick={() =>
                    setInstructions((prev) =>
                      prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev,
                    )
                  }
                  aria-label="Remove step"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#665F55] hover:bg-[#FDECEC] hover:text-[#B84D3D]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </form>
    </section>
  )
}

export default AddRecipeForm
