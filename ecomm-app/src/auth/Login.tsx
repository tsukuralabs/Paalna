import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { CommonText } from '../components'
import { AuthSubmitButton } from '../components/buttons/Buttons'
import { fetchProfile, loginUser } from '../services/authService'
import { setCredentials } from '../store/authSlice'
import { useAppDispatch } from '../store/hooks'

export interface LoginProps {
    isAdminPortal?: boolean
    onSwitchToSignup: () => void
    onSuccess?: (mode: 'login', email: string) => void
}

export function Login({
    isAdminPortal = false,
    onSwitchToSignup,
    onSuccess,
}: LoginProps) {
    const dispatch = useAppDispatch()
    const [identifier, setIdentifier] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [rememberMe, setRememberMe] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [statusMessage, setStatusMessage] = useState<string | null>(null)

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setError(null)
        setStatusMessage(null)

        const trimmedIdentifier = identifier.trim()
        if (!trimmedIdentifier || !password.trim()) {
            setError('Please enter your email or phone number and password.')
            return
        }

        const payload = trimmedIdentifier.includes('@')
            ? { email: trimmedIdentifier, password }
            : { phoneNumber: trimmedIdentifier, password }

        try {
            setIsSubmitting(true)
            const res = await loginUser(payload)
            const profileUser = await fetchProfile(res.token).catch(() => null)

            if (isAdminPortal && !profileUser?.isAdmin) {
                setError('Forbidden. Admin access required.')
                return
            }

            dispatch(
                setCredentials({
                    token: res.token,
                    ...(profileUser ? { user: profileUser } : {}),
                }),
            )
            setStatusMessage(res.message)
            onSuccess?.('login', trimmedIdentifier)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Login failed.')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="w-full">
            <div className="text-center">
                {isAdminPortal && (
                    <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#D9BD7A] bg-[#F7EBDD] px-3 py-1 text-[11px] font-semibold text-[#173B2B]">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Administrator Portal
                    </span>
                )}
                <CommonText
                    as="h1"
                    family="heading"
                    weight="bold"
                    color="text"
                    className="text-[32px] leading-tight tracking-tight sm:text-[36px]"
                    style={{ fontSize: undefined }}
                >
                    {isAdminPortal ? 'Admin Sign In' : 'Welcome Back'}
                </CommonText>
                <CommonText
                    as="p"
                    family="body"
                    weight="regular"
                    color="textSecondary"
                    className="mt-1.5 text-sm"
                    style={{ fontSize: undefined }}
                >
                    {isAdminPortal
                        ? 'Sign in with your Recipe Haven administrator account'
                        : 'Sign in to your Recipe Haven account'}
                </CommonText>
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
                <div>
                    <label
                        htmlFor="login-identifier"
                        className="mb-1.5 block text-xs font-medium text-[#211F1A]"
                    >
                        Email or Phone Number
                    </label>
                    <input
                        id="login-identifier"
                        type="text"
                        autoComplete="username"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="e.g., aditi.sharma@recipehaven.com or +91 9876543210"
                        className="h-11 w-full rounded-lg border border-[#E5D7C6] bg-white px-3.5 text-sm text-[#211F1A] placeholder:text-[#8A8175] transition-colors focus:border-[#173B2B] focus:outline-none"
                    />
                </div>

                <div>
                    <div className="mb-1.5 flex items-center justify-between">
                        <label
                            htmlFor="login-password"
                            className="block text-xs font-medium text-[#211F1A]"
                        >
                            Password
                        </label>
                        <button
                            type="button"
                            onClick={() =>
                                setStatusMessage('Password reset instructions would be sent to your email.')
                            }
                            className="cursor-pointer text-xs font-medium text-[#665F55] transition-colors hover:text-[#173B2B]"
                        >
                            Forgot password?
                        </button>
                    </div>
                    <div className="relative">
                        <input
                            id="login-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••••"
                            className="h-11 w-full rounded-lg border border-[#E5D7C6] bg-white pr-10 pl-3.5 text-sm text-[#211F1A] placeholder:text-[#8A8175] transition-colors focus:border-[#173B2B] focus:outline-none"
                        />
                        <button
                            type="button"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3 text-[#8A8175] transition-colors hover:text-[#211F1A]"
                        >
                            {showPassword ? (
                                <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                                <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                        </button>
                    </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 select-none">
                    <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-[#E5D7C6] accent-[#173B2B]"
                    />
                    <span className="text-xs text-[#665F55]">Remember me</span>
                </label>

                {error && (
                    <p role="alert" className="text-xs font-medium text-[#B84D3D]">
                        {error}
                    </p>
                )}
                {statusMessage && !error && (
                    <p role="status" className="text-xs font-medium text-[#3F7650]">
                        {statusMessage}
                    </p>
                )}

                <AuthSubmitButton isLoading={isSubmitting} className="mt-1">
                    Sign In
                </AuthSubmitButton>
            </form>

            <p className="mt-4 text-center text-xs leading-relaxed text-[#8A8175]">
                By signing in, you agree to our{' '}
                <a
                    href="#terms"
                    className="font-semibold text-[#211F1A] hover:underline"
                >
                    Terms of Service
                </a>{' '}
                and{' '}
                <a
                    href="#privacy"
                    className="font-semibold text-[#211F1A] hover:underline"
                >
                    Privacy Policy
                </a>
                .
            </p>

            {!isAdminPortal && (
                <p className="mt-3 text-center text-xs text-[#665F55]">
                    New User ?{' '}
                    <button
                        type="button"
                        onClick={onSwitchToSignup}
                        className="cursor-pointer font-semibold text-[#173B2B] underline-offset-2 hover:underline"
                    >
                        Create Account
                    </button>
                </p>
            )}
        </div>
    )
}

export default Login
