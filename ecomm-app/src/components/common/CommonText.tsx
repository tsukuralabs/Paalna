import type { CSSProperties, ElementType, HTMLAttributes, ReactNode } from 'react'
import { colors, type ColorToken } from '../../theme/colors'
import {
  fonts,
  fontSizes,
  fontWeights,
  type FontFamilyToken,
  type FontSizeToken,
  type FontWeightToken,
} from '../../theme/fonts'
import { cn } from '../../utils/cn'

export type TextVariant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'body'
  | 'bodySm'
  | 'caption'
  | 'label'
  | 'accent'
  | 'numeric'

interface VariantPreset {
  as: ElementType
  family: FontFamilyToken
  size: FontSizeToken
  weight: FontWeightToken
  color: ColorToken
  lineHeight: string
}

const VARIANT_PRESETS: Record<TextVariant, VariantPreset> = {
  display: {
    as: 'h1',
    family: 'heading',
    size: '5xl',
    weight: 'bold',
    color: 'text',
    lineHeight: '1.1',
  },
  h1: {
    as: 'h1',
    family: 'heading',
    size: '3xl',
    weight: 'bold',
    color: 'text',
    lineHeight: '1.2',
  },
  h2: {
    as: 'h2',
    family: 'heading',
    size: '2xl',
    weight: 'semibold',
    color: 'text',
    lineHeight: '1.25',
  },
  h3: {
    as: 'h3',
    family: 'body',
    size: 'lg',
    weight: 'semibold',
    color: 'text',
    lineHeight: '1.35',
  },
  body: {
    as: 'p',
    family: 'body',
    size: 'md',
    weight: 'regular',
    color: 'text',
    lineHeight: '1.5',
  },
  bodySm: {
    as: 'p',
    family: 'body',
    size: 'sm',
    weight: 'regular',
    color: 'textSecondary',
    lineHeight: '1.5',
  },
  caption: {
    as: 'span',
    family: 'body',
    size: 'xs',
    weight: 'regular',
    color: 'textMuted',
    lineHeight: '1.4',
  },
  label: {
    as: 'span',
    family: 'body',
    size: 'sm',
    weight: 'medium',
    color: 'text',
    lineHeight: '1.4',
  },
  accent: {
    as: 'span',
    family: 'accent',
    size: '2xl',
    weight: 'semibold',
    color: 'accent',
    lineHeight: '1.2',
  },
  numeric: {
    as: 'span',
    family: 'numeric',
    size: 'sm',
    weight: 'semibold',
    color: 'text',
    lineHeight: '1.4',
  },
}

const ALIGN_CLASSES: Record<'left' | 'center' | 'right', string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
}

export interface CommonTextProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
  as?: ElementType
  variant?: TextVariant
  family?: FontFamilyToken
  weight?: FontWeightToken
  size?: FontSizeToken
  color?: ColorToken
  align?: 'left' | 'center' | 'right'
  truncate?: boolean
  children: ReactNode
}

/**
 * Shared typography component backed by `src/theme/fonts.ts` and `src/theme/colors.ts`.
 */
export function CommonText({
  as,
  variant = 'body',
  family,
  weight,
  size,
  color,
  align,
  truncate = false,
  className,
  style,
  children,
  ...rest
}: CommonTextProps) {
  const preset = VARIANT_PRESETS[variant]
  const Component = as ?? preset.as

  const resolvedFamily = fonts[family ?? preset.family]
  const resolvedSize = fontSizes[size ?? preset.size]
  const resolvedWeight = fontWeights[weight ?? preset.weight]
  const resolvedColor = colors[color ?? preset.color]

  const mergedStyle: CSSProperties = {
    fontFamily: `"${resolvedFamily}", sans-serif`,
    fontSize: `${resolvedSize}px`,
    fontWeight: resolvedWeight,
    color: resolvedColor,
    lineHeight: preset.lineHeight,
    ...style,
  }

  return (
    <Component
      className={cn(
        variant === 'numeric' && 'tabular-nums',
        align && ALIGN_CLASSES[align],
        truncate && 'truncate',
        className,
      )}
      style={mergedStyle}
      {...rest}
    >
      {children}
    </Component>
  )
}
