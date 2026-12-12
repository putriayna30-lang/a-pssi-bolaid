import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel, Stat } from "@/components/boladid/ui-bits";
import { fetchAnalyticsWorkspaceData, type AnalyticsPlayerItem } from "@/lib/data-adapter";

export const Route = createFileRoute("/app/analytics")({
  head: () => ({
    meta: [
      { title: "Ruang Kerja Analitik & Filanesia - A-PSSI BoladID" },
      { name: "description", content: "Analisis assessment Filanesia berdasarkan data database." },
    ],
  }),
  component: AnalyticsWorkspacePage,
});

export function AnalyticsWorkspacePage() {
  const [players, setPlayers] = useState<AnalyticsPlayerItem[]>([]);
  const [regionalMetrics, setRegionalMetrics] = useState<{
    totalAssessed: number;
    avgFilanesiaScore: number;
    topPillars: { teknik: number; taktik: number; fisik: number; mental: number; sosial: number };
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void fetchAnalyticsWorkspaceData()
      .then((analytics) => {
        if (!active) return;
        setPlayers(analytics.players);
        setRegionalMetrics(analytics.regionalMetrics ?? null);
      })
      .catch(() => {
        if (!active) return;
        setPlayers([]);
        setRegionalMetrics(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) {
    return <>
      <PageHeader title="Analitik Filanesia" subtitle="Memuat assessment yang tersedia untuk akun ini." />
      <Panel title="Memuat data"><p className="text-sm text-muted-foreground">Data assessment sedang dimuat dari database.</p></Panel>
    </>;
  }

  if (players.length === 0) {
    return <>
      <PageHeader title="Analitik Filanesia" subtitle="Data ditampilkan hanya setelah assessment tersedia." />
      <Panel title="Belum ada assessment Filanesia">
        <p className="text-sm text-muted-foreground">Database belum mengembalikan assessment yang dapat dianalisis untuk cakupan akun ini.</p>
      </Panel>
    </>;
  }

  return <>
    <PageHeader title="Analitik Filanesia dari Database" subtitle="Perbandingan dan agregat dihitung hanya dari assessment yang tersimpan." />
    {regionalMetrics && <Panel title="Agregat Assessment" subtitle="Rata-rata dari assessment yang tersedia pada cakupan akun ini.">
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label="Pemain Terasesmen" value={regionalMetrics.totalAssessed.toString()} hint="Jumlah assessment yang dimuat" />
        <Stat label="Rata-rata Skor Filanesia" value={regionalMetrics.avgFilanesiaScore.toFixed(1)} hint="Dihitung dari baris database" />
      </div>
      <div className="mt-4 grid grid-cols-5 gap-2 text-center text-xs">
        {Object.entries(regionalMetrics.topPillars).map(([pillar, score]) => <div key={pillar} className="rounded-md border p-2"><div className="capitalize text-muted-foreground">{pillar}</div><strong>{score}</strong></div>)}
      </div>
    </Panel>}
    <div className="grid gap-4 lg:grid-cols-2">
      {players.map((player) => <Panel key={player.id} title={player.name} subtitle={`${player.footballId || "BID belum tersedia"} · ${player.quarter}`}>
        <div className="grid grid-cols-5 gap-2 text-center text-xs">
          {Object.entries(player.pillars).map(([pillar, score]) => <div key={pillar} className="rounded-md border p-2"><div className="capitalize text-muted-foreground">{pillar}</div><strong>{score}</strong></div>)}
        </div>
        <div className="mt-3 text-sm">Skor rata-rata: <strong>{player.filanesiaScore}</strong></div>
        <div className="mt-1 text-xs text-muted-foreground">Posisi: {player.position} · Assessment: {new Date(player.assessedAt).toLocaleString("id-ID")}</div>
      </Panel>)}
    </div>
  </>;
}
