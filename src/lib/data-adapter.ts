import { supabase } from "@/integrations/supabase/client";
import { person, competitions } from "@/lib/boladid-data";

interface SupabaseFootballIdRow {
  bid_number: string;
  birth_date: string;
  primary_position: string | null;
  preferred_foot: string | null;
}

interface SupabaseCompetitionRow {
  name: string;
  status: string;
  start_date: string;
  end_date: string;
  organizations?: { legal_name: string } | null;
}

interface SupabaseAdapterClient {
  from(table: string): {
    select(columns: string): {
      eq(column: string, value: unknown): {
        maybeSingle(): Promise<{ data: SupabaseFootballIdRow | null; error: unknown }>;
      };
      order(column: string, options: { ascending: boolean }): Promise<{ data: SupabaseCompetitionRow[] | null; error: unknown }>;
    };
  };
  rpc(name: string, args: { payload: Record<string, unknown>[] }): Promise<{ data: unknown; error: unknown }>;
}

const adapterClient = supabase as unknown as SupabaseAdapterClient;

/**
 * Adapter transparan: Membaca dari Supabase jika tersedia,
 * atau melakukan fallback otomatis ke data mock.
 */
export async function fetchPlayerProfile(bidNumber: string = "BID-3273-0815-2011") {
  try {
    const { data, error } = await adapterClient
      .from("football_ids")
      .select("*")
      .eq("bid_number", bidNumber)
      .maybeSingle();

    if (error || !data) return person;
    return {
      name: person.name,
      footballId: data.bid_number,
      dob: data.birth_date,
      position: data.primary_position || person.position,
      foot: data.preferred_foot || person.foot,
      org: person.org,
      team: person.team,
      city: person.city,
    };
  } catch {
    return person;
  }
}

export async function fetchPublicCompetitions() {
  try {
    const { data, error } = await adapterClient
      .from("competitions")
      .select("*, organizations(legal_name)")
      .order("start_date", { ascending: false });

    if (error || !data || data.length === 0) return competitions;
    return data.map((competition) => ({
      name: competition.name,
      org: competition.organizations?.legal_name || "Asprov Jawa Barat",
      status: competition.status,
      teams: 24,
      date: `${competition.start_date} – ${competition.end_date}`,
    }));
  } catch {
    return competitions;
  }
}

export async function syncFieldAttendanceBatch(payload: Array<{
  session_id: string;
  football_id: string;
  status: string;
  checkin_method?: string;
  recorded_at?: string;
}>) {
  try {
    const { data, error } = await adapterClient.rpc("batch_sync_field_attendance", {
      payload: payload as unknown as Record<string, unknown>[],
    });
    if (error) throw error;
    return data;
  } catch (error) {
    console.warn("Gagal sinkronisasi ke Supabase, antrean dipertahankan di lokal:", error);
    return null;
  }
}
