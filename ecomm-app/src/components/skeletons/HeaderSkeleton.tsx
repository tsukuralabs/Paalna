import { cn } from '../../utils/cn'
import { ButtonSkeleton } from './ButtonSkeleton'
import { Skeleton } from './Skeleton'

export interface HeaderSkeletonProps {
  className?: string
}

/**
 * Skeleton placeholder for the top navigation header bar.
 */
export function HeaderSkeleton({ className }: HeaderSkeletonProps) {
  return (
    <header
      role="status"
      aria-label="Loading header"
      className={cn(
        'w-full bg-[#173B2B] px-6 py-4 flex items-center justify-between gap-4 rounded-xl',
        className,
      )}
    >
      {/* Brand logo + name */}
      <div className="flex items-center gap-2.5">
        <Skeleton rounded="lg" className="h-9 w-9 bg-[#315B43]" />
        <Skeleton rounded="md" className="h-5 w-28 bg-[#315B43]" />
      </div>

      {/* Navigation links */}
      <nav className="hidden md:flex items-center gap-6" aria-hidden="true">
        <Skeleton rounded="full" className="h-7 w-16 bg-[#315B43]" />
        <Skeleton rounded="md" className="h-4 w-16 bg-[#315B43]" />
        <Skeleton rounded="md" className="h-4 w-20 bg-[#315B43]" />
        <Skeleton rounded="md" className="h-4 w-20 bg-[#315B43]" />
      </nav>

      {/* Right actions: language selector + Login + Join CTA */}
      <div className="flex items-center gap-3">
        <Skeleton rounded="md" className="hidden sm:block h-5 w-20 bg-[#315B43]" />
        <ButtonSkeleton size="sm" className="hidden sm:block bg-[#315B43]" />
        <ButtonSkeleton size="sm" className="w-32 bg-[#315B43]" />
      </div>
    </header>
  )
}
