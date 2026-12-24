import { useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { CommonText } from '../components'
import { AuthSubmitButton } from '../components/buttons/Buttons'
import { signupUser } from '../services/authService'
import { setCredentials } from '../store/authSlice'
import { useAppDispatch } from '../store/hooks'

export interface SignUpProps {
    onSwitchToLogin: () => void
    onSuccess?: (mode: 'signup', email: string) => void
}

export function Signup({ onSwitchToLogin, onSuccess }: SignUpProps) {
    const dispatch = useAppDispatch()
    const [fullName, setFullName] = useState('')
    const [email, setEmail] = useState('')
    const [phoneNumber, setPhoneNumber] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)
    const [agreeTerms, setAgreeTerms] = useState(true)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [statusMessage, setStatusMessage] = useState<string | null>(null)

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setError(null)
        setStatusMessage(null)

        const trimmedName = fullName.trim()
        const trimmedEmail = email.trim()
        const trimmedPhone = phoneNumber.trim()

        if (!trimmedName || !trimmedEmail || !trimmedPhone || !password.trim()) {
            setError('Please fill in your name, email address, phone number, and password.')
            return
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters long.')
            return
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match.')
            return
        }

        if (!agreeTerms) {
            setError('Please agree to the Terms of Service and Privacy Policy.')
            return
        }

        try {
            setIsSubmitting(true)
            const res = await signupUser({
                username: trimmedName,
                email: trimmedEmail,
                phoneNumber: trimmedPhone,
                password,
            })
            dispatch(setCredentials({ token: res.token, user: res.user }))
            setStatusMessage(res.message)
            onSuccess?.('signup', trimmedEmail)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to create account.')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="w-full">
            <div className="text-center">
                <CommonText
                    as="h1"
                    family="heading"
                    weight="bold"
                    color="text"
                    className="text-[28px] leading-tight tracking-tight sm:text-[32px]"
                    style={{ fontSize: undefined }}
                >
                    Join Recipe Haven
                </CommonText>
                <CommonText
                    as="p"
                    family="body"
                    weight="regular"
                    color="textSecondary"
                    className="mt-1 text-xs sm:text-sm"
                    style={{ fontSize: undefined }}
                >
                    Create your account to share and discover global recipes
                </CommonText>
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="signup-name"
                            className="mb-1 block text-xs font-medium text-[#211F1A]"
                        >
                            Full Name
                        </label>
                        <input
                            id="signup-name"
                            type="text"
                            autoComplete="name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="e.g., Aditi Sharma"
                            className="h-10 w-full rounded-lg border border-[#E5D7C6] bg-white px-3 text-sm text-[#211F1A] placeholder:text-[#8A8175] transition-colors focus:border-[#173B2B] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="signup-phone"
                            className="mb-1 block text-xs font-medium text-[#211F1A]"
                        >
                            Phone Number
                        </label>
                        <input
                            id="signup-phone"
                            type="tel"
                            autoComplete="tel"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            placeholder="e.g., +91 9876543210"
                            className="h-10 w-full rounded-lg border border-[#E5D7C6] bg-white px-3 text-sm text-[#211F1A] placeholder:text-[#8A8175] transition-colors focus:border-[#173B2B] focus:outline-none"
                        />
                    </div>
                </div>

                <div>
                    <label
                        htmlFor="signup-email"
                        className="mb-1 block text-xs font-medium text-[#211F1A]"
                    >
                        Email Address
                    </label>
                    <input
                        id="signup-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="e.g., aditi.sharma@recipehaven.com"
                        className="h-10 w-full rounded-lg border border-[#E5D7C6] bg-white px-3 text-sm text-[#211F1A] placeholder:text-[#8A8175] transition-colors focus:border-[#173B2B] focus:outline-none"
                    />
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="signup-password"
                            className="mb-1 block text-xs font-medium text-[#211F1A]"
                        >
                            Password
                        </label>
                        <div className="relative">
                            <input
                                id="signup-password"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="new-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Min. 8 characters"
                                className="h-10 w-full rounded-lg border border-[#E5D7C6] bg-white pr-9 pl-3 text-sm text-[#211F1A] placeholder:text-[#8A8175] transition-colors focus:border-[#173B2B] focus:outline-none"
                            />
                            <button
                                type="button"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-2.5 text-[#8A8175] transition-colors hover:text-[#211F1A]"
                            >
                                {showPassword ? (
                                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                                ) : (
                                    <Eye className="h-4 w-4" aria-hidden="true" />
                                )}
                            </button>
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="signup-confirm-password"
                            className="mb-1 block text-xs font-medium text-[#211F1A]"
                        >
                            Confirm Password
                        </label>
                        <div className="relative">
                            <input
                                id="signup-confirm-password"
                                type={showConfirmPassword ? 'text' : 'password'}
                                autoComplete="new-password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Repeat password"
                                className="h-10 w-full rounded-lg border border-[#E5D7C6] bg-white pr-9 pl-3 text-sm text-[#211F1A] placeholder:text-[#8A8175] transition-colors focus:border-[#173B2B] focus:outline-none"
                            />
                            <button
                                type="button"
                                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                                onClick={() => setShowConfirmPassword((prev) => !prev)}
                                className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-2.5 text-[#8A8175] transition-colors hover:text-[#211F1A]"
                            >
                                {showConfirmPassword ? (
                                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                                ) : (
                                    <Eye className="h-4 w-4" aria-hidden="true" />
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 select-none">
                    <input
                        type="checkbox"
                        checked={agreeTerms}
                        onChange={(e) => setAgreeTerms(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-[#E5D7C6] accent-[#173B2B]"
                    />
                    <span className="text-xs text-[#665F55]">
                        I agree to receive weekly recipe inspiration
                    </span>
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

                <AuthSubmitButton isLoading={isSubmitting} className="mt-1 h-10">
                    Create Account
                </AuthSubmitButton>
            </form>

            <p className="mt-3 text-center text-xs leading-relaxed text-[#8A8175]">
                By creating an account, you agree to our{' '}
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

            <p className="mt-2.5 text-center text-xs text-[#665F55]">
                Already have an account ?{' '}
                <button
                    type="button"
                    onClick={onSwitchToLogin}
                    className="cursor-pointer font-semibold text-[#173B2B] underline-offset-2 hover:underline"
                >
                    Login
                </button>
            </p>
        </div>
    )
}

export default Signup
