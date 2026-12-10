"use client";

import {
  ArrowUpRight,
  BookOpen,
  Boxes,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plug,
  ShoppingCart,
  Tag,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import type { AdminUserContext } from "@/lib/admin-auth";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
  disabled?: boolean;
}

const ACTIVE_NAV: NavItem[] = [
  { href: "/admin", label: "Огляд", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Замовлення та оплати", icon: ShoppingCart },
  { href: "/admin/customers", label: "Клієнти (CRM)", icon: Users },
  { href: "/admin/crm", label: "Промо та сертифікати", icon: Tag },
  { href: "/admin/inventory", label: "Склад (FEFO) · Outbox", icon: Boxes },
  { href: "/admin/integrations", label: "Нова Пошта · Checkbox", icon: Plug },
  { href: "/admin/products", label: "Товари та фото", icon: Package },
  { href: "/admin/journal", label: "Журнал / Блог", icon: BookOpen },
  { href: "/admin/seo", label: "SEO · AI · Акції", icon: Globe },
];

const ROADMAP_NAV: NavItem[] = [];

export function AdminShell({
  user,
  children,
}: {
  user: AdminUserContext;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.refresh();
  }

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname?.startsWith(href) ?? false;
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#12100E] text-[#F5F0E8]">
      <div className="border-b border-white/10 px-5 py-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium tracking-[0.22em] text-[#B58E58] uppercase">
              Sophie Bilynska
            </p>
            <h1 className="mt-0.5 text-base font-medium tracking-wide text-[#FBF8F3]">
              Atelier Backoffice
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Закрити меню"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <div>
          <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.18em] text-white/40 uppercase">
            Контент і Пошук
          </p>
          <ul className="space-y-1">
            {ACTIVE_NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                      active
                        ? "bg-[#B58E58]/20 font-medium text-[#FBF8F3] ring-1 ring-[#B58E58]/40"
                        : "text-white/75 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${
                        active ? "text-[#B58E58]" : "text-white/50"
                      }`}
                    />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {ROADMAP_NAV.length > 0 && (
          <div>
            <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.18em] text-white/40 uppercase">
              Операційка (наступні етапи)
            </p>
            <ul className="space-y-1">
              {ROADMAP_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.label}>
                    <div
                      className="flex cursor-not-allowed items-center justify-between rounded-lg px-3 py-2 text-sm text-white/40"
                      title="Заплановано у наступних етапах"
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4 text-white/30" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge && (
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/60">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 rounded-lg bg-white/5 px-3 py-2.5">
          <p className="truncate text-xs font-medium text-[#FBF8F3]">
            {user.name || user.email}
          </p>
          <p className="truncate text-[11px] text-white/50">{user.email}</p>
          <span className="mt-1.5 inline-block rounded bg-[#B58E58]/20 px-2 py-0.5 text-[10px] font-medium tracking-wider text-[#E6C796] uppercase">
            {user.role}
          </span>
        </div>
        <div className="flex gap-2">
          <Link
            href="/"
            target="_blank"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <span>Вітрина</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/70 transition hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-200"
            title="Вийти з адмін-панелі"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Вийти</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F0E8] text-[#12100E]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 max-w-[85vw] shadow-2xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#12100E]/10 bg-[#FBF8F3]/95 px-4 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg border border-[#12100E]/15 p-2 text-[#12100E]"
            aria-label="Відкрити меню"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="text-xs font-semibold tracking-[0.2em] uppercase">
            SB Atelier Backoffice
          </span>
          <Link
            href="/"
            target="_blank"
            className="text-xs font-medium text-[#B58E58]"
          >
            Вітрина ↗
          </Link>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
