import { ReactNode, useState } from "react";
import { Link, useRoute } from "wouter";
import { Terminal, ScrollText, Users, ShieldAlert, Key, Zap, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: ReactNode;
}

const navItems = [
  { href: "/",          label: "Dashboard",     icon: LayoutDashboard },
  { href: "/logs",      label: "Logs",          icon: ScrollText      },
  { href: "/users",     label: "Users",         icon: Users           },
  { href: "/blacklist", label: "Blacklist",     icon: ShieldAlert     },
  { href: "/admins",    label: "Admins",        icon: Key             },
];

function NavLink({ href, label, icon: Icon }: { href: string; label: string; icon: React.ElementType }) {
  const [isActive] = useRoute(href === "/" ? "/" : `${href}/*`);

  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-md font-mono text-sm tracking-wide transition-all group cursor-pointer",
        isActive
          ? "bg-primary/10 text-primary border border-primary/20"
          : "text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent"
      )}
    >
      <Icon className={cn("w-4 h-4 flex-shrink-0", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
      {label}
      {isActive && (
        <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(0,240,255,0.8)]" />
      )}
    </Link>
  );
}

function BottomNavItem({ href, label, icon: Icon }: { href: string; label: string; icon: React.ElementType }) {
  const [isActive] = useRoute(href === "/" ? "/" : `${href}/*`);

  return (
    <Link
      href={href}
      className={cn(
        "flex flex-col items-center justify-center gap-1 flex-1 py-2 font-mono text-[10px] tracking-widest uppercase transition-all",
        isActive ? "text-primary" : "text-muted-foreground"
      )}
    >
      <Icon className={cn("w-5 h-5", isActive ? "text-primary drop-shadow-[0_0_6px_rgba(0,240,255,0.8)]" : "")} />
      {label}
      {isActive && (
        <div className="absolute bottom-0 w-8 h-0.5 bg-primary rounded-t-full shadow-[0_0_8px_rgba(0,240,255,0.9)]" />
      )}
    </Link>
  );
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary/30">
      {/* Matrix background overlay */}
      <div className="fixed inset-0 pointer-events-none bg-grid opacity-20 z-0" />

      {/* ── Mobile top header (hidden on md+) ─────────────────────────── */}
      <header className="md:hidden flex-shrink-0 flex items-center gap-3 px-4 py-3 border-b border-border bg-card/90 backdrop-blur-md relative z-20">
        <div className="w-7 h-7 rounded bg-primary/20 border border-primary/50 flex items-center justify-center text-primary">
          <Zap className="w-3.5 h-3.5" />
        </div>
        <div>
          <h1 className="font-mono font-bold tracking-tight uppercase text-sm leading-none">Я-Инженер</h1>
          <p className="font-mono text-[9px] text-muted-foreground uppercase tracking-widest mt-0.5">Control Room</p>
        </div>
        <div className="ml-auto flex items-center gap-2 text-[10px] font-mono text-muted-foreground">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          Online
        </div>
      </header>

      {/* ── Body: sidebar (desktop) + content ─────────────────────────── */}
      <div className="flex flex-1 overflow-hidden relative z-10 md:flex-row">

        {/* Sidebar — desktop only */}
        <aside className="hidden md:flex w-64 flex-shrink-0 border-r border-border bg-card/80 backdrop-blur-md flex-col">
          <div className="p-4 border-b border-border flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-primary/20 border border-primary/50 flex items-center justify-center text-primary">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-mono font-bold tracking-tight uppercase text-sm leading-none">Я-Инженер</h1>
              <p className="font-mono text-[10px] text-muted-foreground uppercase tracking-widest mt-1">Control Room</p>
            </div>
          </div>

          <nav className="flex-1 p-4 flex flex-col gap-1 overflow-y-auto">
            {navItems.map((item) => (
              <NavLink key={item.href} {...item} />
            ))}
          </nav>

          <div className="p-4 border-t border-border">
            <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              System Online
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 md:p-8 pb-24 md:pb-8">
            <div className="max-w-6xl mx-auto">
              {children}
            </div>
          </div>
        </main>
      </div>

      {/* ── Mobile bottom navigation (hidden on md+) ───────────────────── */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 flex items-stretch border-t border-border bg-card/95 backdrop-blur-md">
        {navItems.map((item) => (
          <BottomNavItem key={item.href} {...item} />
        ))}
      </nav>
    </div>
  );
}
