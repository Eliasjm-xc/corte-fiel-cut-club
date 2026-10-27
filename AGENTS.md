<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Loyalty rules and business info live in src/lib/loyalty.ts (single source; tested in loyalty.test.ts).
- Public client actions (signup, card lookup by code) go through server functions in src/lib/public.functions.ts; clients table is admin-only via RLS (first registered account becomes admin).
