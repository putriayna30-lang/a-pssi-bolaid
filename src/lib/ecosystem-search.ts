import { academies, competitionSchedule, competitions, ktaRecords, person, roster } from "./boladid-data";
export type SearchEntry = {
  id: string; group: string; title: string; detail: string;
  to: "/akademi" | "/kompetisi" | "/verifikasi" | "/app/journey" | "/app/team" | "/app/education" | "/app/competition";
  public: boolean;
};
export function ecosystemEntries(workspace: boolean): SearchEntry[] {
  const entries: SearchEntry[] = [
    ...academies.map((a) => ({ id: `ssb-${a.name}`, group: "SSB & Akademi", title: a.name, detail: `${a.city} · ${a.groups} · ${a.players} pemain`, to: "/akademi" as const, public: true })),
    ...competitions.map((c) => ({ id: `cmp-${c.name}`, group: "Kompetisi", title: c.name, detail: `${c.org} · ${c.date} · ${c.status}`, to: "/kompetisi" as const, public: true })),
    ...Object.values(ktaRecords).map((c) => ({ id: c.number, group: "Pelatih & KTA", title: c.name, detail: `${c.number} · ${c.license} · ${c.region} · ${c.status === "verified" ? "Aktif" : "Kedaluwarsa"}`, to: workspace ? "/app/education" as const : "/verifikasi" as const, public: true })),
    ...roster.map((p) => ({ id: `player-${p.name}`, group: "Pemain", title: p.name, detail: `${p.pos} · ${person.org}${p.name === person.name ? ` · ${person.footballId}` : ""}`, to: p.name === person.name ? "/app/journey" as const : "/app/team" as const, public: false })),
    ...competitionSchedule.map((m, i) => ({ id: `match-${i}`, group: "Jadwal Laga", title: `${m.home} vs ${m.away}`, detail: `${m.time} · ${m.venue} · ${m.round}`, to: "/app/competition" as const, public: false })),
    ...["Statuta Grassroots PSSI", "Pedoman Child Safeguarding PSSI", "SOP Medis & AED", "Standar Akreditasi SSB"].map((title) => ({ id: title, group: "Dokumen Regulasi", title, detail: "Repositori regulasi · dokumen contoh", to: "/app/education" as const, public: false })),
  ];
  return entries.filter((entry) => workspace || entry.public);
}
export function searchEcosystem(query: string, workspace: boolean): SearchEntry[] {
  const words = query.toLocaleLowerCase("id").trim().split(/\s+/).filter(Boolean);
  return ecosystemEntries(workspace).filter((entry) => words.every((word) => `${entry.title} ${entry.detail} ${entry.group}`.toLocaleLowerCase("id").includes(word)));
}
