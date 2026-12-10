import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BrandMark } from "./brand";
import { GlobalSearchTrigger } from "./global-search";

export function PublicShell({ children }: { children: ReactNode }) {
  const links = [
    { to: "/kompetisi" as const, label: "Kompetisi" },
    { to: "/akademi" as const, label: "Akademi & Klub" },
    { to: "/verifikasi" as const, label: "Verifikasi KTA" },
  ];
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/"><BrandMark /></Link>
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            {links.map((l) => (
              <Link key={l.to} to={l.to} className="text-muted-foreground hover:text-foreground data-[status=active]:text-primary">{l.label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <GlobalSearchTrigger compact />
            <Link to="/masuk" className="rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-secondary">Masuk</Link>
            <Link to="/daftar" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground shadow-elegant hover:opacity-90">Daftar</Link>
          </div>
        </div>
      </header>
      {children}
      <footer className="border-t bg-sidebar text-sidebar-foreground">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <BrandMark light />
            <p className="mt-3 max-w-sm text-sm text-sidebar-foreground/70">Ekosistem sepakbola usia muda & akar rumput Indonesia. Satu Football ID untuk setiap perjalanan.</p>
          </div>
          <div className="text-sm">
            <div className="mb-2 font-semibold">Jelajah</div>
            {links.map((l) => (<Link key={l.to} to={l.to} className="block py-1 text-sidebar-foreground/70 hover:text-sidebar-foreground">{l.label}</Link>))}
          </div>
          <div className="text-xs text-sidebar-foreground/60">Prototipe UI/UX. Alur institusional diaktifkan sesuai perjanjian dan kewenangan resmi PSSI & APSSI.</div>
        </div>
      </footer>
    </div>
  );
}
