"use client";

import { useSession } from "next-auth/react";
import { signOut } from "next-auth/react";
import { SessionProvider } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutList, Plus, Settings, LogOut, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

function DashboardContent({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background gradient-mesh">
        <div className="flex items-center gap-3">
          <div className="h-2 w-2 rounded-full bg-primary animate-save-pulse" />
          <span className="text-sm text-muted-foreground">Загрузка...</span>
        </div>
      </div>
    );
  }

  if (!session) {
    if (typeof window !== "undefined") window.location.href = "/login";
    return null;
  }

  const isRunPage = pathname.includes("/run") || pathname.includes("/presentation") || pathname.includes("/calculator") || pathname.includes("/report");

  if (isRunPage) {
    return <>{children}</>;
  }

  const navItems = [
    { href: "/audits", label: "Аудиты", icon: LayoutList },
    { href: "/audits/new", label: "Новый аудит", icon: Plus },
    { href: "/admin/templates", label: "Шаблоны", icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-background">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-60 border-r border-[hsl(var(--color-border)/0.4)] flex flex-col bg-[hsl(var(--color-bg-panel))] transition-transform duration-200 lg:relative lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-4 border-b border-[hsl(var(--color-border)/0.3)]">
          <Link href="/" className="flex items-center gap-1.5" onClick={() => setSidebarOpen(false)}>
            <span className="text-primary font-bold text-lg tracking-tight">AI</span>
            <span className="font-semibold text-lg text-foreground tracking-tight">Delivery</span>
            <span className="text-[hsl(var(--color-border))] text-sm mx-1">/</span>
            <span className="text-muted-foreground text-xs">Аудит</span>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all duration-150 btn-press",
                pathname === item.href || pathname.startsWith(item.href + "/")
                  ? "bg-[hsl(var(--color-accent)/0.08)] text-primary border border-[hsl(var(--color-accent)/0.15)]"
                  : "text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--color-bg-elevated))] border border-transparent"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="p-3 border-t border-[hsl(var(--color-border)/0.3)]">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="h-8 w-8 rounded-full bg-[hsl(var(--color-accent)/0.08)] border border-[hsl(var(--color-accent)/0.15)] flex items-center justify-center text-xs font-semibold text-primary">
              {session.user?.name?.[0] || "A"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{session.user?.name}</p>
              <p className="text-[11px] text-muted-foreground truncate">{session.user?.email}</p>
            </div>
            <button
              onClick={() => signOut()}
              className="text-muted-foreground hover:text-foreground transition-colors"
              title="Выйти"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-12 border-b border-[hsl(var(--color-border)/0.3)] flex items-center justify-between px-4 lg:hidden flex-shrink-0 glass-panel">
          <div className="flex items-center">
            <button onClick={() => setSidebarOpen(true)} className="text-muted-foreground hover:text-foreground">
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="ml-3 flex items-center gap-1.5">
              <span className="text-primary font-bold text-sm">AI</span>
              <span className="font-semibold text-sm">Delivery</span>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-auto">
          <div className="p-6 lg:p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <DashboardContent>{children}</DashboardContent>
    </SessionProvider>
  );
}
