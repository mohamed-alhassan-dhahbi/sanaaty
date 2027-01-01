"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UserRole } from "@/lib/types";

interface NavTab {
  href: string;
  label: string;
}

function tabsFor(role: UserRole): NavTab[] {
  if (role === "ADMIN") {
    return [
      { href: "/espace", label: "Tableau de bord" },
      { href: "/espace/admin/utilisateurs", label: "Utilisateurs" },
      { href: "/espace/admin/contenus", label: "Contenus" },
      { href: "/espace/admin/signalements", label: "Signalements" },
      { href: "/espace/admin/campagnes", label: "Campagnes" },
      { href: "/espace/admin/journal", label: "Journal" },
      { href: "/espace/notifications", label: "Notifications" },
      { href: "/espace/profil", label: "Profil" },
    ];
  }
  return [
    { href: "/espace", label: "Tableau de bord" },
    { href: "/espace/profil", label: "Profil" },
    { href: "/espace/favoris", label: "Favoris" },
    {
      href: "/espace/demandes",
      label: role === "ARTISAN" ? "Demandes reçues" : "Demandes",
    },
    { href: "/espace/notifications", label: "Notifications" },
    { href: "/espace/boutique", label: "Boutique" },
    { href: "/espace/annonces", label: "Annonces" },
    { href: "/espace/campagnes", label: "Campagnes" },
  ];
}

export function EspaceNav({ role }: { role: UserRole }) {
  const pathname = usePathname() ?? "/espace";
  const tabs = tabsFor(role);

  return (
    <nav
      aria-label="Navigation de l’espace personnel"
      className="border-b border-neutral-200 pb-3"
    >
      <ul className="flex flex-wrap gap-1">
        {tabs.map((tab) => {
          const active =
            tab.href === "/espace"
              ? pathname === "/espace"
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-lg px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                  active
                    ? "bg-brand-primary text-brand-white"
                    : "text-brand-black hover:bg-neutral-100 hover:text-brand-primary"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
