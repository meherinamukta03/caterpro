'use client';

import { LoaderCircle } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { ROLE_DASHBOARD_HOME, ROLES, type Role } from '@/constants/roles';
import { useSession } from '@/lib/auth-client';

function readRole(value: unknown): Role | null {
  return ROLES.find((role) => role === value) ?? null;
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { data, isPending } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const role = readRole((data?.user as { role?: unknown } | undefined)?.role);
  const ownDashboard = role ? ROLE_DASHBOARD_HOME[role] : null;
  const allowed = ownDashboard && (pathname === ownDashboard || pathname.startsWith(`${ownDashboard}/`));

  useEffect(() => {
    if (isPending) return;
    if (!data?.user) router.replace(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
    else if (role && !allowed) router.replace(ownDashboard!);
    else if (!role) router.replace('/');
  }, [allowed, data, isPending, ownDashboard, pathname, role, router]);

  if (isPending || !data?.user || !allowed) {
    return <main className="flex min-h-[55vh] items-center justify-center" aria-live="polite"><LoaderCircle className="size-7 animate-spin text-[#854653]"/><span className="sr-only">Checking your account…</span></main>;
  }
  return children;
}
