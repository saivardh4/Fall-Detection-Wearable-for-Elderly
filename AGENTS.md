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

- Device (ESP32) writes go through `/api/public/readings` and `/api/public/events`, guarded by the DEVICE_API_KEY header check; the dashboard reads tables directly with public SELECT + realtime. Why: hardware can't hold a user session, viewers need live data without login.
- Demo mode is a client-side simulator that never writes to the database. Why: works with no hardware and doesn't pollute real history.
