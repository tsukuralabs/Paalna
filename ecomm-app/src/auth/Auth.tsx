import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, ChefHat, ChevronDown, Star } from 'lucide-react'
import authImg from '../assets/images/auth-img.png'
import { CommonText } from '../components'
import { JoinCommunityButton } from '../components/buttons/Buttons'
import { colors } from '../theme/colors'
import { Login } from './Login'
import { Signup } from './SignUp'

export type AuthMode = 'login' | 'signup'

interface AuthProps {
    initialMode?: AuthMode
    isAdminPortal?: boolean
    onBackHome?: () => void
    onSuccess?: (mode: AuthMode, email: string) => void
}

const LANGUAGES = ['English (US)', 'English (UK)', 'Hindi', 'Español', 'Français']

export { Login, Signup }

export default function Auth({
    initialMode = 'login',
    isAdminPortal = false,
    onBackHome,
    onSuccess,
}: AuthProps) {
    const [mode, setMode] = useState<AuthMode>(initialMode)
    const [language, setLanguage] = useState(LANGUAGES[0])
    const [langOpen, setLangOpen] = useState(false)
    const langMenuRef = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
        if (!langOpen) return
        const handleOutside = (e: MouseEvent) => {
            if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
                setLangOpen(false)
            }
        }
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setLangOpen(false)
        }
        document.addEventListener('mousedown', handleOutside)
        document.addEventListener('keydown', handleEscape)
        return () => {
            document.removeEventListener('mousedown', handleOutside)
            document.removeEventListener('keydown', handleEscape)
        }
    }, [langOpen])

    const isLogin = mode === 'login'

    return (
        <div className="grid h-screen w-full grid-cols-1 overflow-hidden lg:grid-cols-2">
            {/* Left Showcase Panel */}
            <aside
                aria-label="Recipe Haven Community"
                className="relative hidden h-full flex-col justify-between overflow-hidden lg:flex"
                style={{ backgroundColor: colors.primaryDark }}
            >
                {/* Food photography with baked-in "Good Food Brings Us Closer" */}
                <div className="relative h-[64%] w-full shrink-0 overflow-hidden">
                    <img
                        src={authImg}
                        alt="Friends and family sharing spiced biryani, curry, and fresh bread around a wooden table"
                        className="h-full w-full object-cover object-top"
                    />
                    <div
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#0D281D]/70 to-transparent"
                    />
                    <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0D281D] to-transparent"
                    />
                </div>

                {/* Top-left brand */}
                <a
                    href="/"
                    className="absolute top-6 left-8 z-10 flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9BD7A]"
                >
                    <ChefHat
                        className="h-8 w-8 shrink-0"
                        style={{ color: colors.secondary }}
                        aria-hidden="true"
                    />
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

                {/* Bottom copy & social proof */}
                <div className="relative z-10 -mt-6 flex flex-1 flex-col justify-end px-8 pb-8 xl:px-10 xl:pb-10">
                    <CommonText
                        as="h2"
                        family="heading"
                        weight="bold"
                        color="textOnDark"
                        className="text-4xl leading-[1.12] tracking-tight xl:text-[42px]"
                        style={{ fontSize: undefined }}
                    >
                        Share. Discover.
                        <br />
                        Cook{' '}
                        <span
                            className="italic font-semibold"
                            style={{ color: colors.secondary }}
                        >
                            Together.
                        </span>
                    </CommonText>

                    <CommonText
                        as="p"
                        family="body"
                        weight="regular"
                        color="textOnDark"
                        className="mt-3.5 max-w-md text-sm leading-relaxed opacity-85"
                        style={{ fontSize: undefined }}
                    >
                        {isLogin
                            ? 'Log in to explore global flavors, save your favorite recipes, and connect with home cooks worldwide.'
                            : 'Join our global table to share family recipes, discover new cuisines, and connect with passionate home cooks.'}
                    </CommonText>

                    <div className="mt-6">
                        <span className="inline-flex items-center gap-2 rounded-full border border-[#FFF8EF]/15 bg-[#173B2B]/70 px-4 py-2 text-xs font-medium text-[#FFF8EF]/90">
                            <Star
                                className="h-3.5 w-3.5 fill-[#D9BD7A] text-[#D9BD7A]"
                                aria-hidden="true"
                            />
                            Join 1.2M+ home cooks on Recipe Haven
                        </span>
                    </div>
                </div>
            </aside>

            {/* Right Auth Panel */}
            <section
                aria-label={isLogin ? 'Sign in' : 'Create account'}
                className="relative flex h-full flex-col justify-between overflow-hidden bg-[#FCF9F4] px-6 py-4 sm:px-10"
            >
                {/* Top Navigation Bar */}
                <header className="flex w-full shrink-0 items-center justify-between gap-4">
                    <a
                        href="/"
                        onClick={(e) => {
                            if (onBackHome) {
                                e.preventDefault()
                                onBackHome()
                            }
                        }}
                        className="inline-flex items-center gap-2 text-xs font-medium text-[#211F1A] transition-colors hover:text-[#173B2B]"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        Back to Homepage
                    </a>

                    {!isAdminPortal && (
                        <div className="hidden items-center gap-3 sm:flex">
                            <span className="text-xs text-[#665F55]">
                                {isLogin ? 'New here?' : 'Already have an account?'}
                            </span>
                            <JoinCommunityButton
                                onClick={() => setMode(isLogin ? 'signup' : 'login')}
                                className="border-transparent bg-[#173B2B] hover:bg-[#0D281D]"
                            >
                                {isLogin ? 'Join the Community' : 'Login'}
                            </JoinCommunityButton>
                        </div>
                    )}
                </header>

                {/* Centered Form Area */}
                <div className="mx-auto my-auto flex w-full max-w-[410px] flex-col items-center">
                    {/* Brand Emblem */}
                    <div className="mb-3 flex items-center gap-2.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5D7C6] bg-[#F7EBDD]">
                            <ChefHat
                                className="h-6 w-6 text-[#173B2B]"
                                aria-hidden="true"
                            />
                        </div>
                        <CommonText
                            as="span"
                            family="heading"
                            weight="bold"
                            color="text"
                            className="text-lg leading-[1.05] tracking-tight"
                            style={{ fontSize: undefined }}
                        >
                            Recipe
                            <br />
                            Haven
                        </CommonText>
                    </div>

                    {isLogin ? (
                        <Login
                            isAdminPortal={isAdminPortal}
                            onSwitchToSignup={() => setMode('signup')}
                            onSuccess={onSuccess}
                        />
                    ) : (
                        <Signup
                            onSwitchToLogin={() => setMode('login')}
                            onSuccess={onSuccess}
                        />
                    )}
                </div>

                {/* Bottom Language Selector */}
                <footer className="flex w-full items-center justify-end">
                    <div ref={langMenuRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setLangOpen((prev) => !prev)}
                            aria-expanded={langOpen}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5D7C6] bg-[#FFFAF4] px-3 py-1.5 text-xs font-medium text-[#211F1A] shadow-[0_1px_2px_rgba(40,28,15,0.05)] transition-colors hover:border-[#CBB8A0] hover:bg-[#F7EBDD]/65"
                        >
                            <span>{language}</span>
                            <ChevronDown
                                className={`h-3.5 w-3.5 text-[#8A8175] transition-transform duration-150 ${langOpen ? 'rotate-180' : ''}`}
                                aria-hidden="true"
                            />
                        </button>

                        {langOpen && (
                            <ul
                                role="listbox"
                                aria-label="Select language"
                                className="absolute right-0 bottom-10 z-20 min-w-[160px] rounded-2xl border border-[#E5D7C6] bg-[#FFFAF4] p-1.5 shadow-[0_12px_32px_rgba(40,28,15,0.14)]"
                            >
                                {LANGUAGES.map((lang) => {
                                    const isSelected = lang === language
                                    return (
                                        <li key={lang} role="presentation">
                                            <button
                                                type="button"
                                                role="option"
                                                aria-selected={isSelected}
                                                onClick={() => {
                                                    setLanguage(lang)
                                                    setLangOpen(false)
                                                }}
                                                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                                                    isSelected
                                                        ? 'bg-[#173B2B] font-medium text-[#FFF8EF]'
                                                        : 'text-[#211F1A] hover:bg-[#F7EBDD]'
                                                }`}
                                            >
                                                <span>{lang}</span>
                                                {isSelected && (
                                                    <Check className="h-3.5 w-3.5 text-[#D9BD7A]" aria-hidden="true" />
                                                )}
                                            </button>
                                        </li>
                                    )
                                })}
                            </ul>
                        )}
                    </div>
                </footer>
            </section>
        </div>
    )
}
