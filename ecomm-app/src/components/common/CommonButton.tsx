import { Loader2 } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { fonts } from '../../theme/fonts'
import { cn } from '../../utils/cn'

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'outline'
  | 'ghost'

export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#173B2B] text-[#FFF8EF] hover:bg-[#0D281D] active:bg-[#0D281D] border border-transparent shadow-sm',
  secondary:
    'bg-[#F7EBDD] text-[#211F1A] hover:bg-[#E5D7C6] active:bg-[#DCCDBB] border border-[#E5D7C6]',
  accent:
    'bg-[#D9824F] text-[#FFF8EF] hover:bg-[#c57240] active:bg-[#b56434] border border-transparent shadow-sm',
  outline:
    'bg-transparent text-[#211F1A] border border-[#E5D7C6] hover:bg-[#F7EBDD] active:bg-[#E5D7C6]',
  ghost:
    'bg-transparent text-[#211F1A] border border-transparent hover:bg-[#F7EBDD] active:bg-[#E5D7C6]',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3.5 text-xs gap-1.5',
  md: 'h-10 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2.5',
  icon: 'h-10 w-10 p-0',
}

export interface CommonButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  pill?: boolean
  fullWidth?: boolean
  isLoading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

/**
 * Shared accessible button component aligned with Recipe Haven theme tokens.
 */
export function CommonButton({
  variant = 'primary',
  size = 'md',
  pill = true,
  fullWidth = false,
  isLoading = false,
  leftIcon,
  rightIcon,
  disabled,
  type = 'button',
  className,
  style,
  children,
  ...rest
}: CommonButtonProps) {
  const isDisabled = Boolean(disabled || isLoading)

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-colors duration-150',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173B2B]',
        'disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none',
        pill ? 'rounded-full' : 'rounded-lg',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && 'w-full',
        className,
      )}
      style={{ fontFamily: `"${fonts.body}", sans-serif`, ...style }}
      {...rest}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
      )}
      {children}
      {!isLoading && rightIcon && (
        <span className="inline-flex shrink-0">{rightIcon}</span>
      )}
    </button>
  )
}
