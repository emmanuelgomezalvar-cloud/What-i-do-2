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

## Project rules
- The site's visual design lives in `src/site.css` (ported from the original static site); Tailwind loads without preflight so that design is not reset. Add new styles there, reusing its CSS variables.
- Test scoring lives in `src/lib/riasec.ts` (port of the original `riasec.py` v2) with rules covered by `src/lib/riasec.test.ts`; change both together.
- Content data (questions, Holland weights, universities, life hacks) is bundled JSON in `src/data/`; edit the JSON, not the components.
- User data (profiles, test_results, favorite_careers) is read/written from the browser client under owner-only RLS; avatars go to the private `avatars` bucket under `<user_id>/` and are stored in `profiles.avatar_url` as `storage:<path>` (shown via signed URLs) or a plain Google photo URL.
- Test drafts use `test_progress` with one owner-only row per account; serialize pending writes and flush before sign-out to retain answers without mixing accounts. Guest unfinished answers remain in React state only; session storage is only a completed-result handoff for Google sign-in.
- Sign-in is Google only (Lovable managed); the login modal returns to the current public page, and `/cuenta` sits under `_authenticated` (redirects to `/auth`).
