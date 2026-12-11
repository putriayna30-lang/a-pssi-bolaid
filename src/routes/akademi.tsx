import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, MapPin, Search, SearchX } from "lucide-react";
import { PublicShell } from "@/components/boladid/public-shell";
import { EmptyState } from "@/components/boladid/ui-bits";
import { fetchPublicAcademies, type PublicAcademy } from "@/lib/data-adapter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/akademi")({
  head: () => ({ meta: [{ title: "Akademi & Klub - A-PSSI BoladID" }, { name: "description", content: "Direktori akademi, SSB, dan klub sepakbola usia muda yang terdaftar." }, { property: "og:title", content: "Akademi & Klub - A-PSSI BoladID" }, { property: "og:description", content: "Direktori akademi, SSB, dan klub sepakbola usia muda yang terdaftar." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Page,
});

function Page() {
  const [academyList, setAcademyList] = useState<PublicAcademy[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  useEffect(() => { fetchPublicAcademies().then(setAcademyList); }, []);

  const filteredAcademies = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return academyList;
    return academyList.filter((academy) =>
      academy.name.toLowerCase().includes(query)
      || academy.city.toLowerCase().includes(query)
    );
  }, [academyList, searchQuery]);
  return <PublicShell><div className="mx-auto max-w-6xl px-4 py-12">
    <h1 className="font-display text-4xl font-black text-foreground">Akademi & Klub</h1>
    <p className="mt-2 text-muted-foreground">Profil publik hanya menampilkan informasi yang telah disetujui organisasi.</p>
    <div className="mt-6 flex justify-end">
      <div className="relative w-full sm:w-72">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Cari nama SSB atau kota..."
          className="pl-9 text-xs"
        />
      </div>
    </div>
    {filteredAcademies.length === 0 ? (
      <div className="mt-6">
        <EmptyState
          icon={SearchX}
          title={searchQuery ? "Akademi Tidak Ditemukan" : "Belum Ada Akademi Terdaftar"}
          description={searchQuery ? `Tidak ada akademi atau SSB yang cocok dengan kata kunci "${searchQuery}".` : "Akademi dan SSB yang menyetujui publikasi akan ditampilkan di sini."}
          action={<Button variant="outline" size="sm" onClick={() => setSearchQuery("")}>Bersihkan Pencarian</Button>}
        />
      </div>
    ) : (
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {filteredAcademies.map((academy) => <div key={academy.name} className="rounded-xl border bg-card p-6"><div className="flex items-start justify-between gap-3"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-primary font-display font-black text-gold">{academy.name.split(" ").map((word) => word[0]).join("").slice(0, 2)}</div>{academy.verified && <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success"><BadgeCheck className="h-3.5 w-3.5" />Terverifikasi</span>}</div><div className="mt-4 font-display text-lg font-bold">{academy.name}</div><div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{academy.city} · {academy.groups}{academy.players !== null && ` · ${academy.players} pemain`}</div></div>)}
      </div>
    )}

  </div></PublicShell>;
}
