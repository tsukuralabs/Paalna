import { Check, ChevronDown } from 'lucide-react'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { fonts } from '../../theme/fonts'
import { cn } from '../../utils/cn'

export interface SelectOption<T extends string = string> {
  value: T
  label: string
  icon?: ReactNode
}

export interface CommonSelectProps<T extends string = string> {
  id?: string
  value: T
  onChange: (value: T) => void
  options: ReadonlyArray<SelectOption<T>>
  placeholder?: string
  ariaLabel?: string
  leftIcon?: ReactNode
  variant?: 'field' | 'pill'
  size?: 'sm' | 'md'
  isActive?: boolean
  disabled?: boolean
  className?: string
  menuClassName?: string
  align?: 'left' | 'right'
}

/**
 * Theme-aligned accessible dropdown select replacing native OS `<select>` menus.
 */
export function CommonSelect<T extends string = string>({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  ariaLabel,
  leftIcon,
  variant = 'field',
  size = 'md',
  isActive = false,
  disabled = false,
  className,
  menuClassName,
  align = 'left',
}: CommonSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const listboxId = useId()

  const selectedOption = options.find((opt) => opt.value === value) ?? null
  const displayIcon = selectedOption?.icon ?? leftIcon

  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleSelect = (nextValue: T) => {
    onChange(nextValue)
    setIsOpen(false)
  }

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
        return
      }
      if (options.length === 0) return
      const currentIdx = options.findIndex((opt) => opt.value === value)
      const delta = event.key === 'ArrowDown' ? 1 : -1
      const nextIdx =
        currentIdx === -1
          ? 0
          : (currentIdx + delta + options.length) % options.length
      onChange(options[nextIdx].value)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setIsOpen((prev) => !prev)
    }
  }

  const isPill = variant === 'pill'

  return (
    <div ref={containerRef} className={cn('relative', isPill ? 'inline-block' : 'w-full')}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        style={{ fontFamily: `"${fonts.body}", sans-serif` }}
        className={cn(
          'flex w-full cursor-pointer items-center justify-between gap-2 border text-left transition-all duration-150 outline-none select-none',
          'disabled:cursor-not-allowed disabled:opacity-50',
          isPill
            ? cn(
                'rounded-full font-medium shadow-[0_1px_2px_rgba(40,28,15,0.05)]',
                size === 'sm' ? 'h-8 px-3 text-xs' : 'h-9 px-3.5 text-xs',
                isActive
                  ? 'border-[#173B2B] bg-[#173B2B] text-[#FFF8EF] hover:bg-[#0D281D]'
                  : 'border-[#E5D7C6] bg-[#FFFAF4] text-[#211F1A] hover:border-[#CBB8A0] hover:bg-[#F7EBDD]/65',
              )
            : cn(
                'rounded-lg bg-white text-sm text-[#211F1A] shadow-[0_1px_2px_rgba(40,28,15,0.03)]',
                size === 'sm' ? 'h-9 px-2.5 text-xs sm:text-sm' : 'h-[38px] px-3 text-sm',
                isOpen
                  ? 'border-[#173B2B] ring-2 ring-[#173B2B]/12'
                  : 'border-[#E5D7C6] hover:border-[#CBB8A0]',
              ),
          className,
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {displayIcon && (
            <span className="inline-flex shrink-0 items-center justify-center">
              {displayIcon}
            </span>
          )}
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>

        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 transition-transform duration-150',
            isOpen && 'rotate-180',
            isPill && isActive ? 'text-[#D9BD7A]' : 'text-[#8A8175]',
          )}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className={cn(
            'absolute z-40 mt-1.5 max-h-60 min-w-full overflow-y-auto rounded-2xl border border-[#E5D7C6] bg-[#FFFAF4] p-1.5 shadow-[0_12px_32px_rgba(40,28,15,0.14)]',
            align === 'right' ? 'right-0' : 'left-0',
            isPill && 'min-w-[180px]',
            menuClassName,
          )}
        >
          {options.map((option) => {
            const isSelected = option.value === value
            return (
              <li key={option.value} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(option.value)}
                  style={{ fontFamily: `"${fonts.body}", sans-serif` }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition-colors',
                    isPill ? 'text-xs' : 'text-xs sm:text-sm',
                    isSelected
                      ? 'bg-[#173B2B] font-medium text-[#FFF8EF]'
                      : 'text-[#211F1A] hover:bg-[#F7EBDD]',
                  )}
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    {option.icon && (
                      <span className="inline-flex shrink-0 items-center justify-center">
                        {option.icon}
                      </span>
                    )}
                    <span className="truncate">{option.label}</span>
                  </span>
                  {isSelected && (
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-[#D9BD7A]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
