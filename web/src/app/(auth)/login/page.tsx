'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { ROLE_DASHBOARD_HOME, ROLES, type Role } from '@/constants/roles';
import { authClient, getAuthReturnUrls, signIn, useSession } from '@/lib/auth-client';
import { AuthDivider, GoogleAuthButton } from '@/components/auth/GoogleAuthButton';

const schema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});
type Values = z.infer<typeof schema>;

function roleOf(value: unknown): Role | null {
  return ROLES.find((role) => role === value) ?? null;
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { data, isPending } = useSession();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });

  useEffect(() => {
    const oauthError = params.get('error');
    if (oauthError) {
      const messages: Record<string, string> = {
        unable_to_link_account: 'Google returned successfully, but Feastify could not save the Google account link. Please retry; if it continues, contact support with error code unable_to_link_account.',
        account_not_linked: 'This email already has a Feastify account that is not verified. Sign in with its password and verify that email before linking Google.',
        account_already_linked_to_different_user: 'This Google account is already linked to another Feastify account.',
        email_does_not_match: 'The Google email does not match the Feastify account being linked.',
        access_denied: 'Google sign in was cancelled.',
      };
      setFormError(messages[oauthError] || `Google sign in could not be completed (${oauthError}). Please try again.`);
    }
    if (!isPending && data?.user) {
      const role = roleOf((data.user as { role?: unknown }).role) ?? 'CUSTOMER';
      router.replace(ROLE_DASHBOARD_HOME[role]);
    }
  }, [data, isPending, params, router]);

  async function submit(values: Values) {
    setBusy(true); setFormError('');
    try {
      const requestedCallback = params.get('callbackUrl');
      const result = await signIn.email({
        ...values,
        callbackURL: requestedCallback && requestedCallback !== '/' ? requestedCallback : '/auth/callback',
      });
      if (result.error) {
        setFormError(result.error.message || 'Email or password was not accepted.');
        setBusy(false); return;
      }
      let resolvedRole = roleOf((result.data?.user as { role?: unknown } | undefined)?.role);
      if (!resolvedRole) {
        const session = await authClient.getSession();
        resolvedRole = roleOf((session.data?.user as { role?: unknown } | undefined)?.role);
      }
      const targetRole = resolvedRole ?? 'CUSTOMER';
      const destination =
        requestedCallback &&
        requestedCallback.startsWith('/') &&
        requestedCallback !== '/' &&
        requestedCallback !== '/login' &&
        requestedCallback !== '/register'
          ? requestedCallback
          : ROLE_DASHBOARD_HOME[targetRole];
      router.replace(destination);
      router.refresh();
    } catch {
      setFormError('Unable to reach Feastify. Check your connection and try again.');
      setBusy(false); return;
    }
  }

  async function google() {
    setFormError(''); setBusy(true);
    try {
      const result = await signIn.social({ provider: 'google', ...getAuthReturnUrls() });
      if (result.error) { setFormError(result.error.message || 'Google sign in failed.'); setBusy(false); }
    } catch {
      setFormError('Unable to reach Feastify. Check your connection and try again.'); setBusy(false);
    }
  }

  return <main className="mx-auto flex min-h-[72vh] max-w-md items-center px-4 py-12"><section className="w-full rounded-3xl border border-[#E8D8C6] bg-white p-7 shadow-sm sm:p-9">
    <p className="text-sm font-semibold uppercase tracking-widest text-[#A65D6A]">Welcome back</p><h1 className="mt-2 text-3xl font-semibold text-[#493B38]">Sign in</h1><p className="mt-2 text-sm text-[#766762]">Access your Feastify account.</p>
    <form className="mt-7 space-y-4" onSubmit={handleSubmit(submit)} noValidate>
      <label className="block text-sm font-medium">Email<input {...register('email')} type="email" autoComplete="email" className="mt-1.5 w-full rounded-xl border border-[#D9C8B9] px-3 py-2.5 outline-none focus:border-[#A65D6A]" />{errors.email && <span className="mt-1 block text-xs text-red-700">{errors.email.message}</span>}</label>
      <label className="block text-sm font-medium">Password<span className="mt-1.5 flex rounded-xl border border-[#D9C8B9] focus-within:border-[#A65D6A]"><input {...register('password')} type={showPassword ? 'text' : 'password'} autoComplete="current-password" className="min-w-0 flex-1 rounded-l-xl px-3 py-2.5 outline-none" /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} className="px-3 text-[#854653]">{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></span>{errors.password && <span className="mt-1 block text-xs text-red-700">{errors.password.message}</span>}</label>
      {formError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{formError}</p>}
      <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#854653] px-4 py-3 font-semibold text-white disabled:opacity-60">{busy && <LoaderCircle size={17} className="animate-spin"/>}Sign in</button>
    </form>
    <AuthDivider/>
    <GoogleAuthButton label="Continue with Google" busy={busy} onClick={() => void google()}/>
    <p className="mt-6 text-center text-sm text-[#766762]">New to Feastify? <Link className="font-semibold text-[#854653]" href="/register">Create an account</Link></p>
  </section></main>;
}

export default function LoginPage() { return <Suspense><LoginForm /></Suspense>; }
