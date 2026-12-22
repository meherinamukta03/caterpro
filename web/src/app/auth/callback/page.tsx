'use client';

import { useEffect } from 'react';
import { LoaderCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth-client';
import { ROLE_DASHBOARD_HOME, ROLES, type Role } from '@/constants/roles';

export default function AuthCallbackPage() {
  const router = useRouter();
  const { data, isPending } = useSession();
  useEffect(() => {
    if (isPending || !data?.user) return;
    const value = (data.user as { role?: unknown }).role;
    const role = ROLES.find((candidate): candidate is Role => candidate === value) ?? 'CUSTOMER';
    router.replace(ROLE_DASHBOARD_HOME[role]);
    router.refresh();
  }, [data, isPending, router]);
  if (isPending || data?.user) return <main className="flex min-h-[60vh] items-center justify-center gap-3 text-sm text-[#766762]" aria-live="polite"><LoaderCircle size={20} className="animate-spin text-[#854653]"/>Signing you in to Feastify…</main>;
  return <main className="mx-auto max-w-md px-4 py-20 text-center"><h1 className="text-xl font-semibold text-[#493B38]">Sign in was not completed</h1><p className="mt-2 text-sm text-[#766762]">You can try Google again or use your email and password.</p><Link className="mt-5 inline-block rounded-xl bg-[#854653] px-5 py-3 text-sm font-semibold text-white" href="/login">Return to sign in</Link></main>;
}
