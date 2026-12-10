'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, Loader2, MailCheck } from 'lucide-react';
import { FcGoogle } from 'react-icons/fc';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authClient } from '@/lib/auth-client';
import { authHref } from '@/lib/auth-next';
import { OTP_LENGTH, PASSWORD_MIN_LENGTH } from '@/lib/auth-constants';

type Mode = 'sign-in' | 'sign-up';
type AuthError = { code?: string; message?: string; status?: number };

const RESEND_COOLDOWN_SECONDS = 60;

function describe(error: AuthError) {
    if (error.status === 429) return 'Too many attempts. Wait a minute, then try again.';
    switch (error.code) {
        case 'INVALID_OTP':
            return 'That code is not correct. Check the latest email and try again.';
        case 'OTP_EXPIRED':
            return 'That code has expired. Request a new one.';
        case 'TOO_MANY_ATTEMPTS':
            return 'Too many wrong tries. Request a new code.';
        case 'PROVIDER_NOT_FOUND':
            return 'Google sign-in is not set up yet. Use your email instead.';
        default:
            return error.message || 'Something went wrong. Please try again.';
    }
}

const NETWORK_ERROR = 'Could not reach the server. Check your connection and try again.';

/** `next` is only ever the extension connect page: the server pages check it with safeNextPath. */
export default function AuthForm({ mode, initialError, next }: { mode: Mode; initialError?: string; next?: string }) {
    const isSignUp = mode === 'sign-up';
    // Once signed in, the buttons stay locked and spinning until the next page replaces this one.
    const [redirecting, setRedirecting] = useState(false);
    // Full page load, so nothing cached from the signed-out state is reused.
    const goToDashboard = () => {
        setRedirecting(true);
        window.location.assign(next ?? '/dashboard');
    };
    const [showPassword, setShowPassword] = useState(false);
    const [step, setStep] = useState<'form' | 'verify'>('form');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [otp, setOtp] = useState('');
    const [error, setError] = useState(initialError ?? '');
    const [notice, setNotice] = useState('');
    const [busy, setBusy] = useState<'submit' | 'google' | 'resend' | null>(null);
    const [cooldown, setCooldown] = useState(0);

    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
        return () => clearTimeout(timer);
    }, [cooldown]);

    function showVerifyStep() {
        setStep('verify');
        setOtp('');
        setError('');
        setNotice('');
        setCooldown(RESEND_COOLDOWN_SECONDS);
    }

    async function run(kind: 'submit' | 'google' | 'resend', action: () => Promise<void>) {
        setBusy(kind);
        setError('');
        setNotice('');
        try {
            await action();
        } catch {
            setError(NETWORK_ERROR);
        } finally {
            setBusy(null);
        }
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (isSignUp && password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }
        run('submit', async () => {
            if (isSignUp) {
                const { error } = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password });
                if (error) setError(describe(error));
                else showVerifyStep();
                return;
            }
            const { error } = await authClient.signIn.email({ email: email.trim(), password });
            // The server emails a fresh code when an unverified account signs in.
            if (error?.code === 'EMAIL_NOT_VERIFIED') showVerifyStep();
            else if (error) setError(describe(error));
            else goToDashboard();
        });
    }

    function verifyCode(code: string) {
        run('submit', async () => {
            const { error } = await authClient.emailOtp.verifyEmail({ email: email.trim(), otp: code });
            if (error) setError(describe(error));
            else goToDashboard();
        });
    }

    function handleVerify(e: React.FormEvent) {
        e.preventDefault();
        verifyCode(otp);
    }

    function handleResend() {
        run('resend', async () => {
            const { error } = await authClient.emailOtp.sendVerificationOtp({
                email: email.trim(),
                type: 'email-verification',
            });
            if (error) {
                setError(describe(error));
                return;
            }
            setOtp('');
            setNotice('We sent a new code.');
            setCooldown(RESEND_COOLDOWN_SECONDS);
        });
    }

    function handleGoogle() {
        run('google', async () => {
            const { error } = await authClient.signIn.social({
                provider: 'google',
                callbackURL: next ?? '/dashboard',
                errorCallbackURL: authHref('/sign-in', next),
            });
            if (error) setError(describe(error));
        });
    }

    const alerts = (
        <>
            {error && (
                <p role="alert" className="rounded-lg border border-red-600/20 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                    {error}
                </p>
            )}
            {notice && (
                <p role="status" className="rounded-lg border border-emerald-600/20 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                    {notice}
                </p>
            )}
        </>
    );

    const spinner = <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />;
    const locked = busy !== null || redirecting;

    if (step === 'verify') {
        return (
            <div className="space-y-5">
                <div className="text-center">
                    <span className="mx-auto mb-3 grid place-items-center w-12 h-12 rounded-full bg-cobalt-soft text-cobalt">
                        <MailCheck className="w-6 h-6" aria-hidden="true" />
                    </span>
                    <h1 className="font-display text-2xl font-bold">Check your email</h1>
                    <p className="mt-2 text-sm text-ink-muted break-words">
                        Enter the {OTP_LENGTH}-digit code we sent to <strong className="text-ink">{email.trim()}</strong>.
                    </p>
                </div>

                {alerts}

                <form onSubmit={handleVerify} className="space-y-4">
                    <div>
                        <Label htmlFor="otp">Verification code</Label>
                        <Input
                            id="otp"
                            autoFocus
                            required
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            value={otp}
                            onChange={(e) => {
                                const code = e.target.value.replace(/\D/g, '').slice(0, OTP_LENGTH);
                                setOtp(code);
                                // Verify as soon as the last digit is typed or pasted.
                                if (code.length === OTP_LENGTH && !locked) verifyCode(code);
                            }}
                            className="mt-1.5 text-center font-mono !text-2xl tracking-[0.5em]"
                        />
                    </div>
                    <Button type="submit" size="lg" className="w-full" disabled={locked || otp.length !== OTP_LENGTH}>
                        {(busy === 'submit' || redirecting) && spinner}
                        {redirecting ? 'Signing you in…' : busy === 'submit' ? 'Verifying…' : 'Verify and sign in'}
                    </Button>
                </form>

                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <button
                        type="button"
                        onClick={() => {
                            setStep('form');
                            setError('');
                            setNotice('');
                        }}
                        className="text-ink-muted hover:text-ink"
                    >
                        Back
                    </button>
                    <button
                        type="button"
                        onClick={handleResend}
                        disabled={locked || cooldown > 0}
                        className="font-semibold text-cobalt disabled:text-ink-muted disabled:font-normal"
                    >
                        {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
                    </button>
                </div>
                <p className="text-xs text-ink-muted text-center">Nothing yet? Check your spam folder.</p>
            </div>
        );
    }

    return (
        <div className="space-y-5">
            <div className="text-center">
                <span className="mx-auto mb-3 grid place-items-center w-12 h-12 rounded-2xl bg-ink overflow-hidden">
                    <img src="/images/logo.webp" alt="" width={48} height={48} className="w-full h-full object-contain" />
                </span>
                <h1 className="font-display text-2xl font-bold">{isSignUp ? 'Create your account' : 'Welcome back'}</h1>
                <p className="mt-2 text-sm text-ink-muted">
                    {isSignUp ? 'Free to start. We will email a code to confirm your address.' : 'Sign in to open your dashboard.'}
                </p>
            </div>

            <Button variant="secondary" size="lg" className="w-full" onClick={handleGoogle} disabled={locked}>
                {busy === 'google' ? spinner : <FcGoogle className="w-5 h-5" aria-hidden="true" />}
                {isSignUp ? 'Sign up with Google' : 'Sign in with Google'}
            </Button>

            <div className="flex items-center gap-3 text-xs text-ink-muted">
                <span className="h-px flex-1 bg-ink/10" />
                or use your email
                <span className="h-px flex-1 bg-ink/10" />
            </div>

            {alerts}

            <form onSubmit={handleSubmit} className="space-y-4">
                {isSignUp && (
                    <div>
                        <Label htmlFor="name">Name</Label>
                        <Input
                            id="name"
                            autoFocus
                            required
                            maxLength={80}
                            pattern=".*\S.*"
                            autoComplete="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="mt-1.5"
                        />
                    </div>
                )}
                <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        type="email"
                        autoFocus={!isSignUp}
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="mt-1.5"
                    />
                </div>
                <div>
                    <Label htmlFor="password">Password</Label>
                    <div className="relative mt-1.5">
                        <Input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={isSignUp ? PASSWORD_MIN_LENGTH : undefined}
                            autoComplete={isSignUp ? 'new-password' : 'current-password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="pr-11"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            aria-pressed={showPassword}
                            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/30"
                        >
                            {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                        </button>
                    </div>
                    {isSignUp && <p className="mt-1.5 text-xs text-ink-muted">At least {PASSWORD_MIN_LENGTH} characters.</p>}
                </div>
                {isSignUp && (
                    <div>
                        <Label htmlFor="confirm-password">Confirm password</Label>
                        <Input
                            id="confirm-password"
                            type="password"
                            required
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="mt-1.5"
                        />
                    </div>
                )}
                <Button type="submit" size="lg" className="w-full" disabled={locked}>
                    {(busy === 'submit' || redirecting) && spinner}
                    {redirecting
                        ? 'Opening your dashboard…'
                        : busy === 'submit'
                          ? isSignUp ? 'Creating account…' : 'Signing in…'
                          : isSignUp ? 'Create account' : 'Sign in'}
                </Button>
            </form>

            <p className="text-center text-sm text-ink-muted">
                {isSignUp ? 'Already have an account?' : 'New to ExamGhost?'}{' '}
                <Link href={authHref(isSignUp ? '/sign-in' : '/sign-up', next)} className="font-semibold text-cobalt hover:underline">
                    {isSignUp ? 'Sign in' : 'Create account'}
                </Link>
            </p>
        </div>
    );
}
