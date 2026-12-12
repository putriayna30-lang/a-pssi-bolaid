<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

## Supabase External Workflow & Database Migrations

- External Project Binding:
  Proyek ini dapat dihubungkan ke instans Supabase eksternal menggunakan Supabase CLI:
  1. `supabase login` (jika belum memiliki auth token).
  2. `supabase link --project-ref <PROJECT_ID>` (menggunakan project ref dari Dashboard Supabase).
  3. Set kredensial di `.env` lokal: `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`.

- Migration & Schema Creation:
  1. Jangan mengubah migrasi lama yang sudah diterapkan (`supabase/migrations/*`).
  2. Buat migrasi baru dengan: `supabase migration new <nama_perubahan>`.
  3. Terapkan konvensi wajib PostgREST & RLS:
     - Selalu deklarasikan GRANT eksplisit: `GRANT SELECT ON public.<tabel> TO anon, authenticated;`.
     - Pisahkan peran pengguna dalam tabel `user_roles`, jangan simpan `role` langsung di `profiles`.
     - Gunakan fungsi helper `has_role(auth.uid(), 'admin'::app_role)` dengan `SECURITY DEFINER`.
     - Pastikan tidak ada RLS tautologi (seperti `USING (true)` pada data privat).

- Pushing Migrations to Supabase External:
  - Eksekusi migrasi ke remote database: `supabase db push`.
  - Jika memerlukan seed data awal di remote: `supabase db reset --linked` atau jalankan isi `supabase/seed.sql` melalui SQL Editor Supabase Dashboard.
  - Perbarui definisi tipe TypeScript secara otomatis setelah migrasi:
    `supabase gen types typescript --linked > src/integrations/supabase/types.ts`.

- Data Adapter & Offline-First Invariant:
  Semua pemanggilan data dari frontend WAJIB melalui `src/lib/data-adapter.ts`.
  Adapter wajib menerapkan pola "Try-Supabase, Fallback-to-Mock" agar antarmuka UI/UX tetap 100% responsif tanpa *blank screen* saat jaringan lambat atau *offline*.



- **Database.** add or edit `supabase/migrations/` or `drizzle/`.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## A-PSSI BoladID prototype
- Player registration, dashboard, journey, and Football ID use authenticated server functions via the data adapter; empty or failed reads must never substitute another athlete. Why: production identity must remain truthful.
- Active role lives in RoleProvider (src/components/boladid/role-context.tsx); /app/* pages branch on it, nav per role in app-shell.tsx. Why: one identity, many workspaces.
- Public pages wrap PublicShell; workspace pages live under /app layout (AppShell).

## CORE & field resilience
- Mount global search and field queue providers once in the root; triggers belong in public/workspace shells so navigation preserves queue state.

## Supabase External Workflow & Database Migrations
- External Project Binding:
  - Hubungkan project ke Supabase eksternal via CLI:
    1. `supabase login`
    2. `supabase link --project-ref <yhperxfuzkpyqyawhkaz>`
    3. Pastikan `.env` terisi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Aturan Migrasi & DDL:
  - Jangan mengubah migrasi lama yang sudah diterapkan di `supabase/migrations/*`.
  - Buat migrasi baru melalui `supabase migration new <nama_fitur>`.
  - Berikan hak akses eksplisit: `GRANT SELECT, INSERT ON public.<table> TO authenticated;` dan `GRANT SELECT ON public.<table> TO anon;` jika data bersifat publik.
  - Terapkan ke cloud dengan `supabase db push`.
  - Regenerasi tipe melalui `supabase gen types typescript --linked > src/integrations/supabase/types.ts`.
- Invarian Data Adapter:
  - Komponen UI tidak boleh memanggil `supabase.from()` secara langsung untuk query yang rentan gagal saat offline.
  - Semua query UI wajib melalui `src/lib/data-adapter.ts` dengan fallback otomatis ke mock `src/lib/boladid-data.ts`.
- Search indexes existing mock data and hides workspace-only entries on public pages; this is UI scoping, not authentication or authorization.
- Field actions persist minimal attendance metadata locally and are acknowledged only after successful database writes; never store medical text or files in the queue. Why: offline acknowledgments must reflect real delivery.
- Field connectivity uses browser online/offline events, not an app-shell service worker; loaded pages support queued actions, but cold offline navigation is not guaranteed.

## Player production data
- Governance finance uses a separate receiving-only view before payer checkout renders; workspace changes discard prior-role data and no bank reconciliation is claimed without bank evidence. Why: receiving and paying must not share actions or fabricated settlement states.
- Live admin testing uses explicitly assigned database roles and the shared role-access module; never bypass the active-role route guard or impersonate another identity. Why: workspace QA must not hide cross-route bugs or claim to test ordinary-user RLS.
- Auth signup uses a database lifecycle trigger to create profiles and pending player identities; only the player role can be self-assigned, and unclaimed identities require operator review. Why: identity linking and privileged role assignment must not be spoofable.
- Self-attendance uses an authenticated server function and an owner/active-roster scoped database function under RLS; it is self-reported, not GPS or QR verified. Why: the UI must not fabricate verification.
- Production field queues use a separate storage version from simulated queues and retain the attendance category. Why: old simulated acknowledgments must not appear as database delivery.

## Workspace tab layout
- Academy and competition tab bars use a width-constrained horizontal scroll wrapper and non-shrinking triggers; why: long labels remain readable without widening the workspace.
