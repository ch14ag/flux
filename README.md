# Flux 5.0

[Open Flux](https://ch14ag.github.io/flux/)

Draw together, share files and leave notes on a live canvas. Create a room and send an invitation to a friend, or reopen a saved board from My boards.

The GitHub Pages link forwards to [the live Render app](https://flux-5jya.onrender.com/), where Flux keeps your browser profile and room history.

[Set up a public demo on Render and Supabase](HOSTING.md) · [Render Blueprint](render.yaml)

Run with Node.js 24 and npm. Double-click Start-Flux.cmd on Windows or run `npm ci` and `npm start` in this directory. Open http://127.0.0.1:4321/. Keep the server running. Run `npm run build` after editing the React source. Run `npm test` with Chrome installed for isolated browser and expiry checks.

## Finding your way around

Share defaults to **Can edit** for board owners. Choose **Can view** before copying a read-only link or showing the QR code. Your choice stays selected until you reload or leave the board. Previously shared links keep their permissions.

Choose Create room or Join room on the illustrated title screen. My boards opens the library, where you can change the layout, find favourites and manage folders. Templates scrolls to the starter boards. Click the Flux logo to return to the title screen. The picture button in the upper right changes the wallpaper on this device. Board backgrounds are independent.

The drawing rail sits on the left on larger screens and along the bottom on compact screens. Ctrl K opens search on Home and commands in a room. Wallpaper animations start On. Choose System to follow your device’s reduced motion preference or Off to pause them. Flux remembers the choice in this browser.

## Living wallpapers

Meadow, Woodland, Harbor and Rain café have animated scenery. Orbit and Midnight are also available on the title screen. Saved Twilight and Dawn scenes still load. The scene animation stops when hidden or off screen. Turn on reduced motion in your system settings to disable the animated scenery, avatar blinking and menu motion. Avatar downloads are still PNGs.

Use **Animations** in Wallpaper or Board Background to follow your device setting (System), enable motion in Flux (On), or pause it (Off). Your choice is saved in this browser.

## Ending and deleting boards

Click the board name in the top left and choose **End board** → **End for everyone**. Only the owner can end a session. Everyone disconnects and all previous editor and viewer invites stop working. Reopen from Recents and share new links to resume. A temporary board still expires on schedule.

On Home or Recent, click the trash icon beside a board. Owners can permanently delete the board and its uploads. Guests can remove the shortcut from their own device. Downloaded copies are unaffected.

## Flux AI

Open Flux AI at the top of a board. On a new computer run Setup-AI.cmd or `node setup-model.cjs` once to download and verify the [Qwen2.5 0.5B Instruct Q4_K_M model](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF) (491 MB, curl required). The model runs on the Flux host CPU, handles one request at a time, and unloads after three idle minutes. No AI service key is needed. Other devices send prompts, selected text and relevant PDF excerpts to the Flux host, so use a trusted host and network. The host processes drafts without adding them to shared room history. Review generated text for mistakes before adding it.

- Flowchart generates a sequence of connected cards. You can also type Draft → Review → Publish without installing the model.
- Summarize uses board text and optionally chat and comments, up to 6,000 characters.
- Ask PDF searches selectable text and includes up to four matching page excerpts. Check the answer against the excerpts. Scanned pages need separate OCR.
- Handwriting reads pen strokes or an image with browser-based English OCR. Select just the lettering for best results. Cursive and elaborate sketches may be misread.
- Organize uses shared words, type or colour to arrange up to 100 movable objects. Preview the result and apply it, then use Ctrl Z to undo.

## Sharing files

Open Files to see the total size of current room files and the breakdown by file type. Choose the folder icon to create a shared folder. Select a folder before uploading, or move an existing file with its three-dot menu. Search matches filenames. Download ZIP includes the displayed files, or just the checked files when there is a selection. Folders are preserved and duplicate names are numbered. Keep ZIP selections small enough for your browser's memory.

Use Expiry before an upload to set a timer for the next batch. The three-dot menu can change or clear an existing timer. Room expiry always takes precedence. Expired files become unavailable for new downloads and are cleaned up in the background or at startup. Previews and downloaded copies already on another device cannot be recalled. Supported code and text formats preview up to the first 64 KB.

Set a password when creating a room, or use Share → Set password on a room you own. Use 8 to 128 characters. Owners retain access via their private owner key. Guests need both the invite and password. Changing the password disconnects guests. Keep the password separate from your invite. A room password controls guest access, and does not encrypt local files.

## Joining by phone

The default launcher listens on this computer only. To allow phones, stop the running Flux server and use Start-Flux-WiFi.cmd in the same project directory. Choose the private network adapter connected to your trusted Wi-Fi. Keep the terminal open. Open the usual local address on the PC, then Share → QR invite. Select viewer or editor before scanning. Both devices must be on the same network with peer connections allowed. The Wi-Fi listener exposes the app to that network over unencrypted HTTP. Use only on trusted networks. Stop the Wi-Fi launcher with Ctrl+C and return to Start-Flux.cmd for local-only use. Run `node wifi-test.cjs` to check the dual listener using loopback addresses.

## Avatars and collaboration

Click the portrait next to Your name or choose People → Customize avatar inside a room. Pick a starting look, then use Hair, Face, Style and Scene. Shuffle generates a new look. Download exports a 1040 × 1040 PNG. Save avatar stores your selection in this browser and shares it with people in your current room. Profiles are local to the browser, with no separate account service.

The collaboration toolbar below Share offers chat, reactions, laser pointer, voice, version history and slides. Everyone with a link can chat and comment, including viewers. Select an object and choose Comment or Room chat → Comment on selection. The room keeps up to 300 messages and comments combined. Follow another participant from People. Click the canvas to stop following.

Voice only starts when you choose Join voice and grant browser permission. Use the microphone to mute or the phone to leave. Audio uses direct WebRTC peer connections without TURN relays. Localhost and HTTPS support microphone access. Remote users behind restrictive networks may need a relay. Audio is not recorded by Flux.

Editors can save named versions and restore snapshots. Flux keeps the 12 latest snapshots, including automatic snapshots taken before an edit when at least two minutes have elapsed since the previous snapshot. Restore keeps current files and locked objects and clears undo stacks. Deleted files cannot be recovered. Frame a section with pan and zoom, then choose Slides → Add current view. Save up to 40 live views and use arrow keys to present. Others can follow your viewport from People. Escape ends the presentation.

## Home and workspace

Enter your name, then choose Create room, Join room or a template. Paste the full Share link or the code after the # symbol. A room's address in the browser is specific to that session. Use Share for invitations. Use the Flux logo to return home.

Choose Brainstorm, Mind map, Kanban, Wireframe or Cosmic Drift to create an editable copy. The dashboard shows board layout previews. Favourites, folders, personal activity, recent room links, background choices and names use local browser storage. Open an existing 1.0 room from Recent in the same browser at the same address.

## Canvas controls

Press Ctrl K or Command K for search and commands. Select a canvas object to change its colour, size, angle or lock state. Select multiple with Shift-click or the multi-select control. Ctrl G toggles grouping and Ctrl D duplicates the selection. Group edits undo together. File duplication and deletion are outside the undo history. Click the map icon to show a minimap, then click within it to navigate. The palette opens backgrounds, colours and wallpapers.

## Working together

Choose the board title to create a blank room or reopen a recent one. Use Share to copy an editor or viewer link. Open it in a second browser profile on this computer to try collaboration. Owner access is stored in the creating browser. Clearing browser storage can lose access. Anyone with a link can reuse and forward it. Display names are self-reported. There is no account sign-in.

Use V for select, H or space for pan, P for pen, N for note, T for text, R for rectangle, O for ellipse and U for upload. Scroll to zoom, double-click notes to edit, or use the selection controls. Ctrl+Z and Ctrl+Shift+Z undo and redo local object changes. File deletion is permanent. Pen strokes stream while drawing. Other edits sync when released. Simultaneous edits on one object use the last saved version.

Drop files up to 25 MB each. Click to preview JPG, PNG, GIF, WebP, PDF and browser-compatible MP4, WebM and Ogg videos. Other files are download-only. Each board holds up to 800 objects. Temporary boards expire 24 hours from creation. Cleanup runs at startup and every 30 seconds. Copies already downloaded are outside the server's control.

## Storage

SQLite uses flux.sqlite in this folder. Keep it private. For optional Supabase storage, run supabase.sql in a fresh project and set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the server environment before starting. Never put the service credential in the frontend. Existing local boards are separate. The server manages access, Socket.IO and cleanup in both modes.

Run a single Flux process. Browser profiles use a 180-day device cookie and local storage to restore a display name and recent boards. Run `node device-test.cjs` with Chrome installed to check browser isolation and recovery across restarts. See [hosting and privacy notes](HOSTING.md) before sharing a public URL.
