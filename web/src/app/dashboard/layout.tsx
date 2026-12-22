'use client';

import { Bot, BriefcaseBusiness, CalendarDays, ClipboardList, CreditCard, Home, LayoutDashboard, LoaderCircle, LogOut, Search, UserRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';

import { ROLE_DASHBOARD_HOME, ROLES, type Role } from '@/constants/roles';
import { signOut, useSession } from '@/lib/auth-client';

function readRole(value: unknown): Role | null {
  return ROLES.find((role) => role === value) ?? null;
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { data, isPending } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [signingOut, setSigningOut] = useState(false);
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

  const profileHref = `${ownDashboard}/profile`;
  const links = role === 'CUSTOMER' ? [
    { label: 'Dashboard Overview', href: ownDashboard, icon: LayoutDashboard },
    { label: 'Explore Catering Packages', href: '/dashboard/customer/packages', icon: Search },
    { label: 'My Bookings', href: '/dashboard/customer/bookings', icon: CalendarDays },
    { label: 'Payment History', href: '/dashboard/customer/payments', icon: CreditCard },
    { label: 'CaterPro Assistant', href: '/dashboard/customer/assistant', icon: Bot },
    { label: 'My Profile', href: profileHref, icon: UserRound },
    { label: 'Back to Home', href: '/', icon: Home },
  ] : role === 'MANAGER' ? [
    { label: 'Dashboard Overview', href: ownDashboard, icon: LayoutDashboard },
    { label: 'Manage Packages', href: '/dashboard/manager/packages', icon: BriefcaseBusiness },
    { label: 'Manage Bookings', href: '/dashboard/manager/bookings', icon: ClipboardList },
    { label: 'Manage Events', href: '/dashboard/manager/events', icon: CalendarDays },
    { label: 'Payment & Revenue', href: '/dashboard/manager/payments', icon: CreditCard },
    { label: 'My Profile', href: profileHref, icon: UserRound },
    { label: 'Back to Home', href: '/', icon: Home },
  ] : role === 'ADMIN' ? [
    { label: 'Dashboard Overview', href: ownDashboard, icon: LayoutDashboard },
    { label: 'Manage Managers', href: '/dashboard/admin/managers', icon: BriefcaseBusiness },
    { label: 'Manage Customers', href: '/dashboard/admin/customers', icon: UserRound },
    { label: 'Manage Packages', href: '/dashboard/admin/packages', icon: Search },
    { label: 'Manage Categories', href: '/dashboard/admin/categories', icon: ClipboardList },
    { label: 'Manage Bookings', href: '/dashboard/admin/bookings', icon: CalendarDays },
    { label: 'Manage Transactions', href: '/dashboard/admin/transactions', icon: CreditCard },
    { label: 'My Profile', href: profileHref, icon: UserRound },
    { label: 'Back to Home', href: '/', icon: Home },
  ] : [
    { label: 'Dashboard', href: ownDashboard, icon: LayoutDashboard },
    { label: 'My Profile', href: profileHref, icon: UserRound },
  ];

  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    try { await signOut(); router.replace('/'); router.refresh(); }
    finally { setSigningOut(false); }
  }

  return (
    <div className="mx-auto flex w-full max-w-[90rem] flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row lg:gap-7 lg:px-8 lg:py-8">
      <aside className="shrink-0 lg:w-56">
        <nav aria-label="Dashboard navigation" className="flex gap-2 overflow-x-auto rounded-2xl border border-[#E8D8C6] bg-white p-2 shadow-sm lg:sticky lg:top-24 lg:flex-col">
          {links.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.href || (link.href === ownDashboard && pathname === ownDashboard);
            return (
              <Link key={link.href} href={link.href} aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${active ? 'bg-[#F3E9DC] text-[#854653]' : 'text-[#645652] hover:bg-[#FAF7F3] hover:text-[#854653]'}`}>
                <Icon size={16}/>
                {link.label}
              </Link>
            );
          })}
          <button type="button" onClick={logout} disabled={signingOut} className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium text-[#854653] hover:bg-[#FAF7F3] disabled:opacity-60 lg:mt-2 lg:border-t lg:border-[#E8D8C6] lg:pt-4">
            {signingOut ? <LoaderCircle size={16} className="animate-spin"/> : <LogOut size={16}/>}Logout
          </button>
        </nav>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
