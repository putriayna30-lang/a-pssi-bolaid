import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BrandMark } from "./brand";

export function AuthLayout({ children, title, subtitle }: { children: ReactNode; title: string; subtitle: string }) {
  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="hidden flex-col justify-between bg-hero p-10 text-primary-foreground md:flex">
        <Link to="/"><BrandMark light /></Link>
        <div>
          <p className="font-display text-4xl font-black leading-tight">One person.<br /><span className="text-gold">One Football ID.</span></p>
          <p className="mt-3 max-w-sm text-primary-foreground/75">Pemain memiliki perjalanan sepakbolanya. Organisasi mengelola dalam lingkup kewenangannya.</p>
        </div>
        <p className="text-xs text-primary-foreground/60">© 2026 A-PSSI BoladID</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 md:hidden"><BrandMark /></div>
          <h1 className="font-display text-3xl font-black">{title}</h1>
          <p className="mt-1 text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

export const inputCls = "w-full rounded-lg border bg-card px-4 py-3 text-sm outline-hidden focus:ring-3 focus:ring-ring/30";

