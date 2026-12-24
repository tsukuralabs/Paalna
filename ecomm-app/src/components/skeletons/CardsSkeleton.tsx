import { cn } from '../../utils/cn'
import { ButtonSkeleton } from './ButtonSkeleton'
import { Skeleton } from './Skeleton'

export type CardSkeletonVariant = 'recipe' | 'cuisine' | 'chef'

export interface CardsSkeletonProps {
  variant?: CardSkeletonVariant
  count?: number
  className?: string
}

const GRID_CLASSES: Record<CardSkeletonVariant, string> = {
  recipe: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4',
  cuisine: 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3',
  chef: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4',
}

function RecipeCardSkeletonItem() {
  return (
    <div className="rounded-xl bg-white border border-[#E5D7C6] overflow-hidden flex flex-col">
      <Skeleton rounded="none" className="aspect-[21/10] w-full" />
      <div className="flex flex-col gap-1 px-3.5 py-2.5">
        <Skeleton rounded="md" className="h-4 w-3/4" />
        <Skeleton rounded="md" className="h-3 w-2/3" />
        <Skeleton rounded="md" className="h-3 w-1/3" />
        <div className="flex items-center gap-2 pt-1">
          <Skeleton rounded="full" className="h-4 w-4 shrink-0" />
          <Skeleton rounded="md" className="h-3 w-20" />
        </div>
      </div>
    </div>
  )
}

function CuisineCardSkeletonItem() {
  return (
    <div className="relative rounded-xl overflow-hidden border border-[#E5D7C6] bg-[#FFFAF4] p-2">
      <Skeleton rounded="lg" className="h-24 w-full" />
      <Skeleton rounded="md" className="h-4 w-2/3 mt-2" />
    </div>
  )
}

function ChefCardSkeletonItem() {
  return (
    <div className="rounded-2xl bg-[#FFFAF4] border border-[#E5D7C6] p-4 flex flex-col items-center gap-2.5">
      <Skeleton rounded="full" className="h-16 w-16" />
      <Skeleton rounded="md" className="h-4 w-24" />
      <Skeleton rounded="md" className="h-3 w-14" />
      <ButtonSkeleton size="sm" className="w-20 mt-1" />
    </div>
  )
}

const CARD_ITEM_BY_VARIANT: Record<CardSkeletonVariant, () => React.JSX.Element> = {
  recipe: RecipeCardSkeletonItem,
  cuisine: CuisineCardSkeletonItem,
  chef: ChefCardSkeletonItem,
}

/**
 * Responsive grid of card skeletons supporting recipe, cuisine, and chef cards.
 */
export function CardsSkeleton({
  variant = 'recipe',
  count = 5,
  className,
}: CardsSkeletonProps) {
  const CardItem = CARD_ITEM_BY_VARIANT[variant]

  return (
    <div
      role="status"
      aria-label={`Loading ${variant} cards`}
      className={cn('grid w-full', GRID_CLASSES[variant], className)}
    >
      {Array.from({ length: count }, (_, index) => (
        <CardItem key={index} />
      ))}
    </div>
  )
}
