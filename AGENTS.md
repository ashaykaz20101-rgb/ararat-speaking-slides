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

## Slides architecture
- Slides are React components registered in `src/slides/deck.ts`; add new slides there so the viewer, grid and `/print` PDF pick them up automatically.
- Every slide wraps `SlideLayout` (the master: tone, footer, page number, shared spark/light-sweep effects) — never hand-roll a footer on a slide.
- Slides render at 1920x1080 via `ScaledSlide`; thumbnails and `/print` use static mode (`.slide-static`) so animations never freeze mid-state in previews or PDF.
- Fade half-bleed photos with mask utilities or `--slide-bg`-based edge gradients so fades always match the slide's tone.
- Audience voting: questions (`POLLS`), percentage math and DB calls live in `src/lib/poll.ts`; votes go to `poll_votes` (anon insert only, one row per device per question) and results are read via the `get_poll_results` security-definer function, so voter rows are never publicly readable. Adding a question or answer also needs a migration updating the `poll_votes` option check and insert policy.
- The vote QR encodes the published site URL (`PUBLIC_SITE_URL` in `src/lib/poll.ts`), never `window.location`, because preview links require sign-in; update it if the domain changes.
- Phone answer selection submits immediately and advances only after a successful save; use an in-flight guard to prevent duplicate submissions and never fetch aggregate results on the phone page.
- All presenter questions share the same full-width results layout bounded above the slide footer, so long question titles and percentages remain visible.
- The title slide's talking presenter video (~31 s Armenian speech that adds context beyond the slide text) lives in `public/media/`, not a Lovable CDN asset, because the app is also hosted on Vercel where `/__l5e/` asset URLs do not resolve; its first frame is the poster and static mode shows only the poster.
- Target Chrome 109 and Firefox ESR 115 for client JavaScript and CSS. The post-Tailwind `build/browser-css.ts` transform lowers nested CSS and transparent theme color mixes because Windows 7 Chrome cannot evaluate them; keep slide sweep RGB tone variables in the master layout.
