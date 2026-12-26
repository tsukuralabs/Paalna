import { Check, ChefHat, ChevronDown, Plus, Search, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import foodBanner from '../assets/images/food-banner.png'
import { CommonText } from '../components'
import {
    CategoryButton,
    CommunityButton,
    DiscoverButton,
    HomeButton,
    JoinCommunityButton,
} from '../components/buttons/Buttons'
import { colors } from '../theme/colors'

interface HeroProps {
    isSidebarOpen?: boolean
    onOpenSidebar?: () => void
    onSelectCategory?: (category: string) => void
    searchInput?: string
    onSearchInputChange?: (value: string) => void
    onSearchSubmit?: (query: string) => void
}

const CATEGORIES = [
    'All',
    'North Indian',
    'South Indian',
    'Italian',
    'Asian',
    'Mexican',
    'Mediterranean',
    'American',
    'Continental',
]

const Hero = ({
    isSidebarOpen = false,
    onOpenSidebar,
    onSelectCategory,
    searchInput = '',
    onSearchInputChange,
    onSearchSubmit,
}: HeroProps) => {
    const navigate = useNavigate()
    const [categoriesOpen, setCategoriesOpen] = useState(false)
    const [selectedCategory, setSelectedCategory] = useState('All')
    const [internalSearch, setInternalSearch] = useState('')
    const categoryMenuRef = useRef<HTMLDivElement | null>(null)

    const currentSearch = onSearchInputChange ? searchInput : internalSearch
    const updateSearch = (value: string) => {
        if (onSearchInputChange) {
            onSearchInputChange(value)
        } else {
            setInternalSearch(value)
        }
    }

    const handleSearchFormSubmit = (e: FormEvent) => {
        e.preventDefault()
        onSearchSubmit?.(currentSearch.trim())
        scrollToBrowse()
    }

    useEffect(() => {
        if (!categoriesOpen) return
        const handleOutside = (e: MouseEvent) => {
            if (categoryMenuRef.current && !categoryMenuRef.current.contains(e.target as Node)) {
                setCategoriesOpen(false)
            }
        }
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setCategoriesOpen(false)
        }
        document.addEventListener('mousedown', handleOutside)
        document.addEventListener('keydown', handleEscape)
        return () => {
            document.removeEventListener('mousedown', handleOutside)
            document.removeEventListener('keydown', handleEscape)
        }
    }, [categoriesOpen])

    const scrollToBrowse = () => {
        const el = document.getElementById('browse-recipes')
        el?.scrollIntoView({ behavior: 'smooth' })
    }

    return (
        <section
            aria-label="Hero"
            className="relative flex w-full flex-col justify-between overflow-visible lg:aspect-[4/1]"
            style={{ backgroundColor: colors.primaryDark }}
        >
            {/* Background banner image */}
            <div className="absolute inset-0 overflow-hidden">
                <img
                    src={foodBanner}
                    alt="Traditional spiced biryani served in a carved brass bowl"
                    className="h-full w-full object-cover object-right"
                />
            </div>

            {/* Top header bar */}
            <header className="relative z-20 flex w-full items-center justify-between gap-4 px-6 pt-4 pb-2 sm:px-10 lg:px-12">
                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={onOpenSidebar}
                        aria-label="Open sidebar"
                        aria-expanded={isSidebarOpen}
                        className="flex cursor-pointer items-center justify-center rounded-full bg-transparent p-1 transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9BD7A]"
                    >
                        <ChefHat
                            className="h-8 w-8 shrink-0"
                            style={{ color: colors.secondary }}
                            aria-hidden="true"
                        />
                    </button>
                    <a
                        href="/"
                        className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9BD7A]"
                    >
                        <CommonText
                            as="span"
                            family="heading"
                            weight="bold"
                            color="textOnDark"
                            className="text-base leading-[1.05] tracking-tight"
                            style={{ fontSize: undefined }}
                        >
                            Recipe
                            <br />
                            Haven
                        </CommonText>
                    </a>
                </div>

                <nav
                    aria-label="Primary"
                    className="hidden items-center gap-1 md:flex lg:gap-3"
                >
                    <HomeButton
                        onClick={() => {
                            onSelectCategory?.('All')
                            navigate('/')
                        }}
                    />
                    <DiscoverButton onClick={scrollToBrowse} />
                    <div ref={categoryMenuRef} className="relative">
                        <CategoryButton
                            isActive={categoriesOpen || selectedCategory !== 'All'}
                            onClick={() => setCategoriesOpen((prev) => !prev)}
                            aria-expanded={categoriesOpen}
                            rightIcon={
                                <ChevronDown
                                    className={`h-3.5 w-3.5 opacity-85 transition-transform duration-150 ${categoriesOpen ? 'rotate-180' : ''}`}
                                    aria-hidden="true"
                                />
                            }
                        />
                        {categoriesOpen && (
                            <div
                                role="menu"
                                className="absolute top-11 left-0 z-30 w-48 rounded-2xl border border-[#E5D7C6] bg-[#FFFAF4] p-1.5 shadow-[0_12px_32px_rgba(40,28,15,0.18)]"
                            >
                                {CATEGORIES.map((cat) => {
                                    const isSelected = cat === selectedCategory
                                    return (
                                        <button
                                            key={cat}
                                            type="button"
                                            role="menuitemradio"
                                            aria-checked={isSelected}
                                            onClick={() => {
                                                setSelectedCategory(cat)
                                                setCategoriesOpen(false)
                                                onSelectCategory?.(cat)
                                                scrollToBrowse()
                                            }}
                                            className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                                                isSelected
                                                    ? 'bg-[#173B2B] text-[#FFF8EF]'
                                                    : 'text-[#211F1A] hover:bg-[#F7EBDD]'
                                            }`}
                                        >
                                            <span>{cat === 'All' ? 'All Categories' : cat}</span>
                                            {isSelected && (
                                                <Check className="h-3.5 w-3.5 text-[#D9BD7A]" aria-hidden="true" />
                                            )}
                                        </button>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                    <CommunityButton onClick={() => navigate('/collections')}>
                        Collections
                    </CommunityButton>
                </nav>

                <div className="flex items-center gap-2.5">
                    <form
                        onSubmit={handleSearchFormSubmit}
                        className="flex h-9 items-center gap-2 rounded-full border border-white/80 bg-white pr-2.5 pl-3.5 shadow-sm transition-all focus-within:border-[#D9BD7A] focus-within:ring-2 focus-within:ring-[#D9BD7A]/35"
                    >
                        <Search
                            className="h-3.5 w-3.5 shrink-0 text-[#665F55]"
                            aria-hidden="true"
                        />
                        <input
                            type="text"
                            value={currentSearch}
                            onChange={(e) => updateSearch(e.target.value)}
                            placeholder="Search recipes..."
                            aria-label="Search recipes"
                            className="w-28 bg-transparent text-xs font-medium text-[#211F1A] placeholder:text-[#8A8175] outline-none sm:w-44 md:w-56"
                        />
                        {currentSearch && (
                            <button
                                type="button"
                                aria-label="Clear search"
                                onClick={() => {
                                    updateSearch('')
                                    onSearchSubmit?.('')
                                }}
                                className="flex cursor-pointer items-center justify-center rounded-full p-0.5 text-[#8A8175] transition-colors hover:text-[#211F1A]"
                            >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                        )}
                    </form>

                    <JoinCommunityButton
                        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                        onClick={() => navigate('/recipes/new')}
                    >
                        Share a Recipe
                    </JoinCommunityButton>
                </div>
            </header>

            {/* Main hero content */}
            <div className="relative z-10 w-full px-6 py-6 sm:px-10 md:py-8 lg:my-auto lg:px-12 lg:py-0">
                <div className="max-w-xl">
                    <CommonText
                        as="h1"
                        family="heading"
                        weight="bold"
                        color="textOnDark"
                        className="text-4xl leading-[1.1] tracking-tight sm:text-5xl lg:text-[54px]"
                        style={{ fontSize: undefined }}
                    >
                        Share. Discover.
                        <br />
                        Cook{' '}
                        <span
                            className="italic font-semibold"
                            style={{ color: colors.accent }}
                        >
                            Together.
                        </span>
                    </CommonText>

                    <CommonText
                        as="p"
                        family="body"
                        weight="regular"
                        color="textOnDark"
                        className="mt-4 max-w-md text-sm leading-relaxed opacity-90 sm:text-base"
                        style={{ fontSize: undefined }}
                    >
                        A global food community where anyone can share their favourite
                        recipes and explore delicious dishes from around the world.
                    </CommonText>
                </div>
            </div>

            {/* Subtle curved transition into page cream background */}
            <svg
                aria-hidden="true"
                viewBox="0 0 1440 36"
                preserveAspectRatio="none"
                className="relative z-10 -mb-px block h-5 w-full sm:h-7"
            >
                <path
                    d="M0,18 C360,36 1080,0 1440,22 L1440,36 L0,36 Z"
                    fill={colors.background}
                />
            </svg>
        </section>
    )
}

export default Hero
