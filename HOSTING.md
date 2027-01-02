# Host a small Flux demo on free plans

Use one [Render web service](https://render.com/docs/websocket) for Node.js and Socket.IO, plus one [Supabase Free project](https://supabase.com/pricing) for rooms, returning visitors and private file storage. Anyone with the site URL can create a room. Joining another person's room requires a valid invitation and the password if one was set.

## 1. Create storage

1. Create a **Free** project in the [Supabase dashboard](https://supabase.com/dashboard). Choose a region near your Render region.
2. In SQL Editor, paste the entire [supabase.sql](supabase.sql) file and run it once. Rerun it when upgrading an older project. Confirm that Tables shows `flux_rooms` and `flux_profiles` and Storage has a private bucket named `flux`.
3. Copy your project URL from Connect. In Settings → API Keys, create or copy a [backend secret key](https://supabase.com/docs/guides/api/api-keys). Use the secret key beginning with `sb_secret_` or the legacy service_role key. Keep it private. This credential bypasses row security. Never paste it into GitHub, the browser app, a screenshot or a chat.

## 2. Start the server

1. In the [Render dashboard](https://dashboard.render.com/), choose **New → Blueprint**. Connect GitHub and select **ch14ag/flux**, branch **main**. Render reads [render.yaml](render.yaml). See the [Blueprint guide](https://render.com/docs/infrastructure-as-code).
2. Supply these two variables when prompted. Keep the service at **Free** with one instance. If the preview quotes a charge, stop and check the selected plan.

| Render variable           | Value                      |
| ------------------------- | -------------------------- |
| SUPABASE_URL              | Project URL from step 1    |
| SUPABASE_SERVICE_ROLE_KEY | Backend secret from step 1 |

3. Apply the Blueprint and wait for the service to become live. Open the HTTPS URL Render assigns. Visiting `/healthz` on that URL should return OK. If startup reports a missing relation, run the full SQL file in the matching project. If the error is authentication, check the URL and backend key belong to the same project.
4. Keep one server process. It caches rooms in memory and writes changes to Supabase. Future pushes to the connected main branch can redeploy the app. Apply any schema upgrades before restarting. Existing localhost boards stay on your computer.

## 3. Check before sharing

- Enter a name and create a permanent board. Add a note and upload a small image. Copy an editor invitation from Share.
- Open the invitation in a private window, enter a different name and draw. Check that both windows update. Use the viewer link to test read-only access.
- Close the original tab, reopen the same site in the original browser and open My boards. Repeat after a Render restart. Confirm the note and image still load. Keep private owner links and credentials out of public posts.

## What gets saved

Flux keeps a local name and recent list for quick loading. An HttpOnly cookie identifies the browser to a server-side profile containing the display name and up to 100 recent board access links. In hosted mode the cookie requires HTTPS. It renews for 180 days on profile updates. Board contents live separately. Passwords must be entered again when the browser session ends. Deleted boards, expired rooms and revoked invitations cannot be restored from a profile.

This is anonymous browser access. Anyone sharing that browser profile may reopen your boards. Clear all site data to disconnect the browser, including cookies and local storage. Doing so can lose your only owner access. There is no account recovery or automatic cross-device sync. Use an invitation on another device. Temporary rooms expire after 24 hours.

## Free plan limits

- [Render Free](https://render.com/docs/free) sleeps after 15 minutes without inbound traffic. The first visit can take about a minute. Its 750 free instance hours per month are shared across the workspace. Local disk is temporary. Hosted Flux refuses to start without cloud storage.
- [Supabase Free](https://supabase.com/pricing) includes 500 MB database space and 1 GB file storage. Projects can pause after a week of inactivity. Resume a paused project in Supabase before restarting Render.
- The hosted demo caps active rooms at 500, live uploads at 100 MiB per board and 700 MiB across the server, and individual files at 25 MiB. Creation, upload and profile request limits are shared across visitors. These limits do not guarantee free usage. Monitor storage, traffic, compute and build quotas in both dashboards. Avoid enabling paid overages.
- Intended for small demos. Public anonymous uploads are untrusted. There is no malware scanning, verified identity or moderation. Avoid sensitive work and add abuse controls before a broad launch. Voice connections may fail on restrictive networks without a TURN relay.

## Voice chat

Use an HTTPS invitation for calls between devices. Flux uses Google's public STUN service for connection discovery by default. Set FLUX_STUN_URLS to a comma-separated list of STUN URLs to use your own service, or an empty string for local candidates only.

For networks that block direct calls, use a TURN server configured for time-limited shared-secret credentials. Set both variables in the server environment and restart Flux.

- FLUX_TURN_URLS can include UDP and TLS endpoints, for example `turn:relay.example.org:3478?transport=udp,turns:relay.example.org:443?transport=tcp`. Replace these examples with your relay addresses.
- FLUX_TURN_SECRET is the matching server-side shared secret. Flux issues a one-hour credential per socket on request. Keep the shared secret out of client code and source control.

Set relay quotas before enabling TURN on a public instance. Anyone who can join a board can request temporary credentials. Test from two separate networks and verify audio in both directions.
