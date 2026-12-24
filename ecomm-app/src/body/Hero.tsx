import { ChefHat } from 'lucide-react'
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
}

const Hero = ({ isSidebarOpen = false, onOpenSidebar }: HeroProps) => {
    return (
        <section
            aria-label="Hero"
            className="relative flex w-full flex-col justify-between overflow-hidden lg:aspect-[4/1]"
            style={{ backgroundColor: colors.primaryDark }}
        >
            {/* Background banner image */}
            <img
                src={foodBanner}
                alt="Traditional spiced biryani served in a carved brass bowl"
                className="absolute inset-0 h-full w-full object-cover object-right"
            />

            {/* Left-to-right gradient overlay for text legibility */}
            <div
                aria-hidden="true"
                className="absolute inset-0"
            />

            {/* Subtle bottom vignette */}
            <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-20"
            />

            {/* Top header bar */}
            <header className="relative z-10 flex w-full items-center justify-between gap-4 px-6 pt-4 pb-2 sm:px-10 lg:px-12">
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
                    <HomeButton />
                    <DiscoverButton />
                    <CategoryButton />
                    <CommunityButton />
                </nav>

                <div className="flex items-center gap-2.5">
                    <JoinCommunityButton />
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
