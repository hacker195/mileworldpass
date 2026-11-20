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

- Treat the invitation as a mobile-first experience; avoid continuous scroll transforms, full-screen filters, and more than two simultaneous videos because phone smoothness is the primary constraint.
- Keep event start and display time in a shared client-safe module so countdown and exported passes stay consistent.
- Store visit events in Cloud through a narrow server function; validate guest names against the roster and use event UUIDs for idempotency without delaying the invitation.
- Gate all visit statistics on the server with an encrypted shared-PIN session; credentials stay in server secrets and visit tables permit service-role access only.
- Aggregate visit counts in SQL and merge with the canonical roster to include zero-visit guests; refresh the private panel only while visible.
