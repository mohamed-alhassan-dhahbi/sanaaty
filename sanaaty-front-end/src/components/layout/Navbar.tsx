"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Sana3tyLogo } from "@/components/brand/Sana3tyLogo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import type { SessionUser } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/services", label: "Services" },
  { href: "/artisans", label: "Artisans" },
  { href: "/marketplace", label: "Marketplace" },
  { href: "/boutiques", label: "Boutiques" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const syncTheme = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    syncTheme();
    window.addEventListener("sanaaty:theme-changed", syncTheme);
    return () => {
      window.removeEventListener("sanaaty:theme-changed", syncTheme);
    };
  }, []);

  useEffect(() => {
    let active = true;
    function loadSession() {
      fetch("/api/session", { cache: "no-store" })
        .then((response) => {
          if (!response.ok) {
            return null;
          }
          return response.json() as Promise<{ user?: SessionUser }>;
        })
        .then((data) => {
          if (active) {
            setUser(data?.user ?? null);
          }
        })
        .catch(() => {
          if (active) {
            setUser(null);
          }
        });
    }
    loadSession();
    const handleSessionUpdated = () => loadSession();
    window.addEventListener("sanaaty:session-updated", handleSessionUpdated);
    return () => {
      active = false;
      window.removeEventListener(
        "sanaaty:session-updated",
        handleSessionUpdated,
      );
    };
  }, [pathname]);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    let active = true;
    function loadUnread() {
      fetch("/api/espace/notifications/unread-count", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { unreadCount?: number } | null) => {
          if (active && typeof data?.unreadCount === "number") {
            setUnreadCount(data.unreadCount);
          }
        })
        .catch(() => {});
    }
    loadUnread();
    window.addEventListener("sanaaty:notifications-updated", loadUnread);
    return () => {
      active = false;
      window.removeEventListener("sanaaty:notifications-updated", loadUnread);
    };
  }, [user, pathname]);

  async function handleLogout() {
    setMenuOpen(false);
    try {
      await fetch("/api/session", { method: "DELETE" });
    } finally {
      setUser(null);
      router.push("/");
      router.refresh();
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-brand-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          aria-label="Accueil Sana3ty"
        >
          <Sana3tyLogo variant={isDark ? "dark" : "light"} />
        </Link>

        <nav
          aria-label="Navigation principale"
          className="hidden md:flex md:items-center md:gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                  active
                    ? "bg-brand-primary/10 text-brand-primary"
                    : "text-brand-black hover:bg-neutral-100 hover:text-brand-primary"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/assistant"
            className={`ml-1 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
              pathname?.startsWith("/assistant")
                ? "bg-brand-violet text-brand-white"
                : "bg-brand-violet/15 text-brand-primary hover:bg-brand-violet hover:text-brand-white"
            }`}
          >
            <span aria-hidden="true">✦</span>
            Assistant IA
          </Link>
        </nav>

        <div className="hidden md:flex md:items-center md:gap-2">
          <ThemeToggle />
          {user ? (
            <>
              <Link
                href="/espace/notifications"
                aria-label={
                  unreadCount > 0
                    ? `Notifications (${unreadCount} non lues)`
                    : "Notifications"
                }
                title="Notifications"
                className="relative inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-neutral-300 text-brand-primary transition-colors hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-brand-violet px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
              <span className="px-1 text-sm font-medium text-brand-black">
                Bonjour, {user.firstName}
              </span>
              <Link
                href="/espace"
                className="inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-primary px-4 text-sm font-medium text-brand-white transition-colors hover:bg-[#140f4c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan"
              >
                Mon espace
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-lg border border-brand-primary px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-brand-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link
                href="/connexion"
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-brand-primary px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-brand-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                Connexion
              </Link>
              <Link
                href="/espace"
                className="inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-primary px-4 text-sm font-medium text-brand-white transition-colors hover:bg-[#140f4c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan"
              >
                Mon espace
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          {user && (
            <Link
              href="/espace/notifications"
              aria-label={
                unreadCount > 0
                  ? `Notifications (${unreadCount} non lues)`
                  : "Notifications"
              }
              className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-neutral-300 text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-brand-violet px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>
          )}
          <ThemeToggle className="min-h-11 min-w-11" />
          <button
            type="button"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-neutral-300 text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="text-lg font-semibold" aria-hidden="true">
              {menuOpen ? "✕" : "☰"}
            </span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Navigation mobile"
          className="border-t border-neutral-200 bg-brand-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="min-h-11 flex items-center rounded-lg px-3 text-base font-medium text-brand-black hover:bg-neutral-100 hover:text-brand-primary"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/assistant"
              onClick={() => setMenuOpen(false)}
              className="min-h-11 flex items-center gap-2 rounded-lg bg-brand-violet/15 px-3 text-base font-medium text-brand-primary hover:bg-brand-violet hover:text-brand-white"
            >
              <span aria-hidden="true">✦</span>
              Assistant IA
            </Link>
            <div className="mt-3 flex flex-col gap-2 border-t border-neutral-200 pt-3">
              {user ? (
                <>
                  <p className="px-1 text-sm font-medium text-brand-black">
                    Bonjour, {user.firstName}
                  </p>
                  <Link
                    href="/espace"
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-4 text-sm font-medium text-brand-white"
                  >
                    Mon espace
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-brand-primary px-4 text-sm font-medium text-brand-primary"
                  >
                    Déconnexion
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/connexion"
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-brand-primary px-4 text-sm font-medium text-brand-primary"
                  >
                    Connexion
                  </Link>
                  <Link
                    href="/espace"
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-4 text-sm font-medium text-brand-white"
                  >
                    Mon espace
                  </Link>
                </>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
