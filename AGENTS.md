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

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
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
- UI-only prototype: all data is mock in src/lib/boladid-data.ts; no backend yet. Why: brief was UI/UX only.
- Active role lives in RoleProvider (src/components/boladid/role-context.tsx); /app/* pages branch on it, nav per role in app-shell.tsx. Why: one identity, many workspaces.
- Public pages wrap PublicShell; workspace pages live under /app layout (AppShell).

## CORE & field resilience
- Mount global search and field queue providers once in the root; triggers belong in public/workspace shells so navigation preserves queue state.
- Search indexes existing mock data and hides workspace-only entries on public pages; this is UI scoping, not authentication or authorization.
- Field actions persist minimal presensi/izin metadata in localStorage; sync acknowledgments are local simulations, never server delivery. Do not persist medical text or files in this queue.
- Field connectivity uses browser online/offline events, not an app-shell service worker; loaded pages support queued actions, but cold offline navigation is not guaranteed.
