'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Camera, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { AuthDivider, GoogleAuthButton } from '@/components/auth/GoogleAuthButton';
import { getAuthReturnUrls, authClient, signIn, signUp, useSession } from '@/lib/auth-client';
import { PROFILE_IMAGE_ACCEPT, PROFILE_IMAGE_MAX_BYTES, uploadMyProfileImage } from '@/services/profile.service';
import { ROLE_DASHBOARD_HOME, ROLES, type Role } from '@/constants/roles';
import { toast } from 'sonner';

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.').max(128).regex(/[a-z]/, 'Include a lowercase letter.').regex(/[A-Z]/, 'Include an uppercase letter.').regex(/[0-9]/, 'Include a number.'),
  confirmPassword: z.string(),
}).refine((values) => values.password === values.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });
type Values = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const { data: session } = useSession();
  useEffect(() => {
    if (busy || !session?.user) return;
    const roleValue = (session.user as { role?: unknown }).role;
    const role = ROLES.find((candidate): candidate is Role => candidate === roleValue) ?? 'CUSTOMER';
    router.replace(ROLE_DASHBOARD_HOME[role]);
  }, [busy, router, session]);
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });

  async function submit(values: Values) {
    setBusy(true); setMessage(null);
    try {
      const result = await signUp.email({ name: values.name.trim(), email: values.email.trim(), password: values.password, callbackURL: '/dashboard/customer' });
      if (result.error) {
        setMessage({ error: true, text: result.error.message || 'Unable to create your account. Please try again.' });
        setBusy(false); return;
      }
      if (profileImage) {
        try {
          const image = await uploadMyProfileImage(profileImage);
          await authClient.updateUser({ image });
        } catch {
          toast.error('Your account was created, but the image could not be uploaded. You can retry from My Profile.');
        }
      }
      setMessage({ error: false, text: 'Your customer account is ready. Redirecting…' });
      router.replace('/dashboard/customer'); router.refresh();
    } catch {
      setMessage({ error: true, text: 'Unable to reach Feastify. Check your connection and try again.' });
      setBusy(false); return;
    }
  }

  async function google() {
    setBusy(true); setMessage(null);
    try {
      const result = await signIn.social({ provider: 'google', ...getAuthReturnUrls() });
      if (result.error) { setMessage({ error: true, text: result.error.message || 'Google sign up failed.' }); setBusy(false); }
    } catch {
      setMessage({ error: true, text: 'Unable to reach Feastify. Check your connection and try again.' }); setBusy(false);
    }
  }

  return <main className="mx-auto flex min-h-[72vh] max-w-lg items-center px-4 py-12"><section className="w-full rounded-3xl border border-[#E8D8C6] bg-white p-7 shadow-sm sm:p-9">
    <p className="text-sm font-semibold uppercase tracking-widest text-[#A65D6A]">Join Feastify</p><h1 className="mt-2 text-3xl font-semibold text-[#493B38]">Create your account</h1><p className="mt-2 text-sm text-[#766762]">Sign up as a customer to plan your next event.</p>
    <form className="mt-7 space-y-4" onSubmit={handleSubmit(submit)} noValidate>
      <Field label="Name" error={errors.name?.message}><input {...register('name')} autoComplete="name" className={inputClass}/></Field>
      <Field label="Email" error={errors.email?.message}><input {...register('email')} type="email" autoComplete="email" className={inputClass}/></Field>
      <label className="block text-sm font-medium">Profile picture (optional)<span className="mt-1.5 flex items-center gap-2 rounded-xl border border-[#D9C8B9] px-3 py-2.5 text-sm text-[#645652]"><Camera size={16} className="text-[#854653]"/><input type="file" accept={PROFILE_IMAGE_ACCEPT} onChange={(event) => { const file=event.target.files?.[0]??null; if(file && !PROFILE_IMAGE_ACCEPT.split(',').includes(file.type)){toast.error('Choose a JPEG, PNG, WebP, or AVIF image.');event.currentTarget.value='';return;} if(file && (file.size===0||file.size>PROFILE_IMAGE_MAX_BYTES)){toast.error('Choose an image smaller than 5 MB.');event.currentTarget.value='';return;}setProfileImage(file); }} className="min-w-0 flex-1 text-xs"/></span><span className="mt-1 block text-xs font-normal text-[#84746E]">JPEG, PNG, WebP or AVIF · up to 5 MB{profileImage ? ` · ${profileImage.name}` : ''}</span></label>
      <Field label="Password" error={errors.password?.message}><span className="flex rounded-xl border border-[#D9C8B9] focus-within:border-[#A65D6A]"><input {...register('password')} type={showPassword ? 'text' : 'password'} autoComplete="new-password" className="min-w-0 flex-1 rounded-l-xl px-3 py-2.5 outline-none"/><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} className="px-3 text-[#854653]">{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></span><span className="mt-1 block text-xs text-[#766762]">At least 8 characters, with uppercase, lowercase, and a number.</span></Field>
      <Field label="Confirm password" error={errors.confirmPassword?.message}><input {...register('confirmPassword')} type={showPassword ? 'text' : 'password'} autoComplete="new-password" className={inputClass}/></Field>
      {message && <p role={message.error ? 'alert' : 'status'} className={`rounded-xl p-3 text-sm ${message.error ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`}>{message.text}</p>}
      <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#854653] px-4 py-3 font-semibold text-white disabled:opacity-60">{busy && <LoaderCircle size={17} className="animate-spin"/>}Create customer account</button>
    </form>
    <AuthDivider/>
    <GoogleAuthButton label="Sign up with Google" busy={busy} onClick={() => void google()}/>
    <p className="mt-6 text-center text-sm text-[#766762]">Already registered? <Link className="font-semibold text-[#854653]" href="/login">Sign in</Link></p>
  </section></main>;
}

const inputClass = 'mt-1.5 w-full rounded-xl border border-[#D9C8B9] px-3 py-2.5 outline-none focus:border-[#A65D6A]';
function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return <label className="block text-sm font-medium">{label}{children}{error && <span className="mt-1 block text-xs text-red-700">{error}</span>}</label>;
}
