import { cn } from '../../utils/cn'
import type { ButtonSize } from '../common/CommonButton'
import { Skeleton } from './Skeleton'

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 w-20',
  md: 'h-10 w-28',
  lg: 'h-12 w-36',
  icon: 'h-10 w-10',
}

export interface ButtonSkeletonProps {
  size?: ButtonSize
  pill?: boolean
  fullWidth?: boolean
  className?: string
}

/**
 * Skeleton placeholder matching `CommonButton` dimensions.
 */
export function ButtonSkeleton({
  size = 'md',
  pill = true,
  fullWidth = false,
  className,
}: ButtonSkeletonProps) {
  return (
    <Skeleton
      rounded={pill ? 'full' : 'lg'}
      className={cn(SIZE_CLASSES[size], fullWidth && 'w-full', className)}
    />
  )
}
