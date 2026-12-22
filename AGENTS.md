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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Records are read in the browser through the query options in `src/lib/data.ts`; access is enforced by row-level security, never by UI checks alone. Why: investigators must only reach their own cases.
- Signed-in pages live under `src/routes/_authenticated/`; `/` and `/auth` stay public. Why: one gate for the whole workspace.
- Author names, case numbers and access-log entries are written by database triggers, not by the client. Why: the log must not be forgeable from the browser.
- AI calls live in `src/lib/analysis.functions.ts` behind `requireSupabaseAuth` and save results as unverified suggestions. Why: AI output is never proof.
- Rules that decide what the app allows live as pure functions in `src/lib/*.ts` with a test in `src/test/`. Why: they must be testable without rendering.
