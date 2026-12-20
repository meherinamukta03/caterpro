'use client';

import {
  ChefHat,
  ChevronDown,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  UserRound,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  ADMIN_ROUTES,
  AUTH_ROUTES,
  CUSTOMER_ROUTES,
  MANAGER_ROUTES,
  PUBLIC_ROUTES,
} from '@/constants/routes';
import {
  ROLE_DASHBOARD_HOME,
  ROLES,
  type Role,
} from '@/constants/roles';
import { signOut, useSession } from '@/lib/auth-client';

const PRIMARY_NAV = [
  { label: 'Home', href: PUBLIC_ROUTES.HOME },
  { label: 'Catering Services', href: PUBLIC_ROUTES.PACKAGES },
  { label: 'About Us', href: PUBLIC_ROUTES.ABOUT },
  { label: 'Contact', href: PUBLIC_ROUTES.CONTACT },
] as const;

const ROLE_PROFILE_HOME: Record<Role, string> = {
  CUSTOMER: CUSTOMER_ROUTES.PROFILE,
  MANAGER: MANAGER_ROUTES.PROFILE,
  ADMIN: ADMIN_ROUTES.PROFILE,
};

const STYLES = {
  focusRing:
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A65D6A]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF]',
  header: 'border-b border-[#E8D8C6] bg-[#FFFFFF]/95 backdrop-blur supports-[backdrop-filter]:bg-[#FFFFFF]/88',
  brandMark:
    'bg-[#854653] text-[#FFFFFF] ring-1 ring-[#A65D6A]/25 transition-colors group-hover:bg-[#A65D6A]',
  brandName: 'text-[#493B38]',
  brandCaption: 'text-[#A65D6A]',
  navIdle: 'text-[#493B38] hover:text-[#854653]',
  navActive: 'text-[#854653]',
  navIndicator: 'bg-[#A65D6A]',
  guestLogin: 'bg-[#854653] text-[#FFFFFF] hover:bg-[#493B38]',
  guestRegister: 'bg-[#A65D6A] text-[#FFFFFF] hover:bg-[#854653]',
  profileButton:
    'border-[#E8D8C6] bg-[#FFFFFF]/80 hover:border-[#D9B9B0] hover:bg-[#F3E9DC]',
  menuPanel: 'border-[#E8D8C6] bg-[#FFFFFF]',
  menuPanelMobile: 'border-[#E8D8C6] bg-[#F3E9DC]',
  menuItem: 'text-[#493B38] hover:bg-[#F3E9DC] hover:text-[#854653]',
  logoutItem: 'text-[#854653] hover:bg-[#F3E9DC]',
  skeleton: 'bg-[#F3E9DC]',
} as const;

interface AuthUser {
  name: string | null;
  email: string | null;
  image: string | null;
}

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

function isActivePath(pathname: string, href: string): boolean {
  if (href === PUBLIC_ROUTES.HOME) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function readRole(value: unknown): Role | null {
  return ROLES.find((role): role is Role => role === value) ?? null;
}

function readUserRole(user: unknown): Role | null {
  if (typeof user !== 'object' || user === null) return null;
  return readRole((user as { role?: unknown }).role);
}

function readSessionRole(session: unknown): Role | null {
  if (typeof session !== 'object' || session === null) return null;
  const candidate = session as { role?: unknown; user?: unknown };

  return readUserRole(candidate.user) ?? readRole(candidate.role);
}

function toAuthUser(user: unknown): AuthUser | null {
  if (typeof user !== 'object' || user === null) return null;

  const candidate = user as Record<string, unknown>;

  return {
    name: typeof candidate.name === 'string' ? candidate.name : null,
    email: typeof candidate.email === 'string' ? candidate.email : null,
    image: typeof candidate.image === 'string' ? candidate.image : null,
  };
}

function displayNameFor(user: AuthUser): string {
  return user.name?.trim() || user.email?.trim() || 'Account';
}

function initialsFor(user: AuthUser): string {
  const source = user.name?.trim() || user.email?.trim() || '';
  if (!source) return '';

  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.charAt(0) ?? ''}${parts[1]?.charAt(0) ?? ''}`.toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
}

function Avatar({ user }: { user: AuthUser }) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [user.image]);

  const showImage = Boolean(user.image) && !imageFailed;
  const initials = initialsFor(user);

  if (showImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.image ?? ''}
        alt=""
        onError={() => setImageFailed(true)}
        className="size-9 shrink-0 rounded-full border border-[#D9B9B0] object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[#D9B9B0] bg-[#F3E9DC] text-xs font-semibold text-[#854653]"
    >
      {initials || <UserRound className="size-4" strokeWidth={1.8} />}
    </span>
  );
}

function AuthButtons({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      <Link
        href={AUTH_ROUTES.LOGIN}
        onClick={onNavigate}
        className={cn(
          'inline-flex h-9 items-center justify-center rounded-full px-4 text-sm font-medium transition-colors',
          STYLES.guestLogin,
          STYLES.focusRing,
        )}
      >
        Login
      </Link>
      <Link
        href={AUTH_ROUTES.REGISTER}
        onClick={onNavigate}
        className={cn(
          'inline-flex h-9 items-center justify-center rounded-full px-4 text-sm font-medium transition-colors',
          STYLES.guestRegister,
          STYLES.focusRing,
        )}
      >
        Register
      </Link>
    </>
  );
}

interface ProfileMenuProps {
  user: AuthUser;
  dashboardHref: string | null;
  profileHref: string | null;
  isSigningOut: boolean;
  signOutError: string | null;
  onSignOut: () => void;
  onNavigate?: () => void;
  variant?: 'desktop' | 'mobile';
}

function ProfileMenu({
  user,
  dashboardHref,
  profileHref,
  isSigningOut,
  signOutError,
  onSignOut,
  onNavigate,
  variant = 'desktop',
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const displayName = displayNameFor(user);
  const isMobile = variant === 'mobile';

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function closeAfterNavigate() {
    setOpen(false);
    onNavigate?.();
  }

  return (
    <div ref={wrapperRef} className={cn('relative', isMobile && 'w-full')}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Open profile menu for ${displayName}`}
        className={cn(
          'flex items-center gap-2 rounded-full border text-left transition-colors',
          STYLES.profileButton,
          STYLES.focusRing,
          isMobile ? 'w-full p-2' : 'py-1 pl-1 pr-2.5',
        )}
      >
        <Avatar user={user} />
        <span
          className={cn(
            'min-w-0 truncate text-sm font-medium text-[#493B38]',
            isMobile ? 'flex-1' : 'hidden max-w-28 xl:block',
          )}
        >
          {displayName}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'size-4 shrink-0 text-[#854653] transition-transform',
            open && 'rotate-180',
          )}
          strokeWidth={1.8}
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Profile menu"
          className={cn(
            'rounded-2xl border p-2',
            isMobile ? STYLES.menuPanelMobile : STYLES.menuPanel,
            isMobile
              ? 'mt-2 w-full'
              : 'absolute right-0 top-[calc(100%+0.6rem)] z-50 w-64 shadow-sm',
          )}
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-[#493B38]">
              {displayName}
            </p>
            <p className="mt-0.5 truncate text-xs text-[#854653]">
              {user.email ?? 'No email available'}
            </p>
          </div>

          <div className="my-1 h-px bg-[#E8D8C6]" />

          {dashboardHref ? (
            <Link
              role="menuitem"
              href={dashboardHref}
              onClick={closeAfterNavigate}
              className={cn(
                'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                STYLES.menuItem,
                STYLES.focusRing,
              )}
            >
              <LayoutDashboard className="size-4 shrink-0" strokeWidth={1.8} />
              My Dashboard
            </Link>
          ) : null}

          {profileHref ? (
            <Link
              role="menuitem"
              href={profileHref}
              onClick={closeAfterNavigate}
              className={cn(
                'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                STYLES.menuItem,
                STYLES.focusRing,
              )}
            >
              <UserRound className="size-4 shrink-0" strokeWidth={1.8} />
              My Profile
            </Link>
          ) : null}

          {!dashboardHref && !profileHref ? (
            <p className="px-3 py-2 text-xs leading-5 text-[#854653]">
              Role-based links appear when your account role is available.
            </p>
          ) : null}

          <button
            type="button"
            role="menuitem"
            onClick={onSignOut}
            disabled={isSigningOut}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors disabled:cursor-wait disabled:opacity-70',
              STYLES.logoutItem,
              STYLES.focusRing,
            )}
          >
            {isSigningOut ? (
              <LoaderCircle className="size-4 shrink-0 animate-spin" strokeWidth={1.8} />
            ) : (
              <LogOut className="size-4 shrink-0" strokeWidth={1.8} />
            )}
            {isSigningOut ? 'Signing out…' : 'Logout'}
          </button>

          {signOutError ? (
            <p role="alert" className="px-3 pb-1 pt-2 text-xs text-[#854653]">
              {signOutError}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function SessionSkeleton() {
  return (
    <div className="flex items-center gap-2" aria-hidden="true">
      <span className={cn('h-9 w-20 animate-pulse rounded-full', STYLES.skeleton)} />
      <span className={cn('size-9 animate-pulse rounded-full', STYLES.skeleton)} />
    </div>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data, isPending } = useSession();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const user = toAuthUser(data?.user);
  const role = readSessionRole(data);
  const dashboardHref = role ? ROLE_DASHBOARD_HOME[role] : null;
  const profileHref = role ? ROLE_PROFILE_HOME[role] : null;
  const isAuthenticated = user !== null;

  const closeMobileMenu = useCallback(() => setMobileOpen(false), []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMobileOpen(false);
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  async function handleSignOut() {
    if (isSigningOut) return;

    setIsSigningOut(true);
    setSignOutError(null);

    try {
      const result = await signOut();

      if (result?.error) {
        throw new Error(result.error.message || 'Unable to sign out.');
      }

      setMobileOpen(false);
      router.replace(PUBLIC_ROUTES.HOME);
      router.refresh();
    } catch (error) {
      setSignOutError(
        error instanceof Error
          ? error.message
          : 'Unable to sign out. Please try again.',
      );
    } finally {
      setIsSigningOut(false);
    }
  }

  function renderAuthArea(variant: 'desktop' | 'mobile') {
    if (isPending) {
      return variant === 'desktop' ? <SessionSkeleton /> : null;
    }

    if (isAuthenticated && user) {
      return (
        <ProfileMenu
          user={user}
          dashboardHref={dashboardHref}
          profileHref={profileHref}
          isSigningOut={isSigningOut}
          signOutError={signOutError}
          onSignOut={handleSignOut}
          onNavigate={closeMobileMenu}
          variant={variant}
        />
      );
    }

    return <AuthButtons onNavigate={closeMobileMenu} />;
  }

  return (
    <>
      <header className={cn('sticky top-0 z-50 w-full', STYLES.header)}>
        <div className="relative mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href={PUBLIC_ROUTES.HOME}
            aria-label="Feastify home"
            className={cn(
              'group flex min-w-0 items-center gap-2.5 rounded-lg',
              STYLES.focusRing,
            )}
          >
            <span
              className={cn(
                'flex size-10 shrink-0 items-center justify-center rounded-xl',
                STYLES.brandMark,
              )}
            >
              <ChefHat className="size-5" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="min-w-0 leading-none">
              <span
                className={cn(
                  'block truncate text-lg font-semibold tracking-tight',
                  STYLES.brandName,
                )}
              >
                Feastify
              </span>
              <span
                className={cn(
                  'mt-1 block text-[10px] font-medium uppercase tracking-[0.22em]',
                  STYLES.brandCaption,
                )}
              >
                Catering
              </span>
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 lg:flex"
          >
            {PRIMARY_NAV.map((link) => {
              const active = isActivePath(pathname, link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
                    STYLES.focusRing,
                    active ? STYLES.navActive : STYLES.navIdle,
                  )}
                >
                  {link.label}
                  {active ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute inset-x-3.5 -bottom-0.5 h-0.5 rounded-full',
                        STYLES.navIndicator,
                      )}
                    />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center justify-end gap-2 lg:flex">
            {renderAuthArea('desktop')}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            className={cn(
              'inline-flex size-10 items-center justify-center justify-self-end rounded-full border bg-[#FFFFFF] text-[#493B38] transition-colors hover:border-[#A65D6A] hover:text-[#854653] lg:hidden',
              STYLES.focusRing,
            )}
          >
            {mobileOpen ? (
              <X className="size-5" strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <Menu className="size-5" strokeWidth={1.8} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {mobileOpen ? (
        <div
          id="mobile-navigation"
          className="fixed inset-x-0 top-16 z-40 w-full overflow-x-hidden lg:hidden"
        >
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={closeMobileMenu}
            className="fixed inset-x-0 bottom-0 top-16 -z-10 w-full cursor-default bg-[#493B38]/20"
          />

          <div className="mx-auto w-full max-w-7xl px-4 pb-4 sm:px-6">
            <nav
              aria-label="Mobile navigation"
              className="w-full max-w-full rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] p-3 shadow-sm"
            >
              <ul className="space-y-1">
                {PRIMARY_NAV.map((link) => {
                  const active = isActivePath(pathname, link.href);

                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={closeMobileMenu}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'block rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                          STYLES.focusRing,
                          active
                            ? 'bg-[#F3E9DC] text-[#854653]'
                            : 'text-[#493B38] hover:bg-[#F3E9DC] hover:text-[#854653]',
                        )}
                      >
                        {link.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="my-3 h-px bg-[#E8D8C6]" />

              {isPending ? (
                <div className="px-3 py-2" aria-hidden="true">
                  <span
                    className={cn(
                      'block h-4 w-32 animate-pulse rounded',
                      STYLES.skeleton,
                    )}
                  />
                </div>
              ) : isAuthenticated && user ? (
                renderAuthArea('mobile')
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <AuthButtons onNavigate={closeMobileMenu} />
                </div>
              )}
            </nav>
          </div>
        </div>
      ) : null}
    </>
  );
}
