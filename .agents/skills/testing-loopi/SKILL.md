---
name: testing-loopi
description: How to run and end-to-end test the Loopi visual agentic AI studio (Next.js 15 + Convex + React Flow), locally or against the live Vercel deployment, in a browser.
---

# Testing Loopi locally

## Services (both required)
From the repo root:
- Frontend: `npm run dev` → http://localhost:3000
- Backend: `CONVEX_AGENT_MODE=anonymous npx convex dev` → local anonymous Convex backend on :3210 (site proxy :3211)

`.env.local` holds `CONVEX_DEPLOYMENT` + `NEXT_PUBLIC_CONVEX_URL`; do not overwrite it.

If `curl localhost:3000` hangs for 90s while the port is listening, the `next dev` process is wedged (seen pegging a
core at ~90% CPU indefinitely). Kill the `next dev` / `next-server` PIDs and restart `npm run dev`; a healthy start
compiles `/` in ~2s.

## Secrets
Set on the Convex deployment, not in the shell: verify with `npx convex env list` (expects `MISTRAL_API_KEY`,
`CONTEXT_DEV_API_KEY`). Never print the values. Context.dev credits are limited — keep `search_web` runs to one or two.
Model is `mistral-small-latest` over the OpenAI-compatible endpoint, so a full 8-step run takes only a few seconds.

### Devin Secrets Needed
- `MISTRAL_API_KEY` — agent loop LLM
- `CONTEXT_DEV_API_KEY` — `search_web` / `read_webpage` tools

## Testing against the live deployment
The app is also deployed (e.g. https://loopi-sandy.vercel.app) against a hosted Convex deployment. That hosted
deployment is usually NOT authenticated for the local `npx convex` CLI (`401 Unauthorized`), so plan on driving and
verifying everything through the UI. `.env.local` may already point at the hosted deployment — do not overwrite it.

## UI map ("Toybox" redesign, single page, no auth)
Top control bar: `+ 🧠 Brain` / `+ 🚗 Toy` / `+ 📱 Phone`, `Run Agent`, `Stop`, `Reset`.
Left: React Flow canvas — 🧠 Agent Brain (avatar picker 🤖🐱🐶🚀 + name / persona / mission), and toy blocks whose
kind is a select: 🚗 Turbo Car (`use_car`), 🔍 Inspector, 📢 Megaphone (`speak_loud`), 🏠 Home Base
(`go_home` + `deposit_backpack`), plus 📱 Smart Phone (`call_web_friend`, Context.dev).
Right: Toy Drawer (🏠🚗🍕🔑🚧💎🚪 stamps) above an 8x8 board — defaults house (0,7), key (6,1), door (7,7), gem (2,5),
pizza (1,2), car (3,6), cones (3,3)(4,3)(5,3)(5,4) — a 🎒 backpack pill, and a "What your buddy did" trace panel that
only renders when logs exist. Tiles expose `aria-label="<Toy|Empty tile> at column N, row M"` (1-indexed), which is the
most reliable way to assert board state from the DOM.

## Toy Drawer placement
- Drag & drop is real HTML5 DnD (`text/loopi-toy`): press on a stamp, then several `mouse_move` steps toward the target
  tile before releasing — a single fast drag often will not fire `dragstart`. A drag image follows the cursor.
- Tap-to-select: clicking a stamp changes the helper line to "Tap a tile to drop the <toy>…"; then click a tile.
- Clicking an existing toy on the board removes it.
- Placement/removal persists via `sessions.placeGridItem` / `removeGridItem` — verify with `Ctrl+Shift+R`.
- **Reset restores the seeded default board**, so it wipes user placements; test placement persistence BEFORE Reset.

## Inspecting / driving state without the UI
- Read persisted graph + sandbox: `npx convex data projects --limit 1`, `npx convex data sandboxState`
- Force a graph state (useful when the UI cannot express it, e.g. removing the goal node):
  `npx convex run sessions:saveGraph '{"projectId":"<id>","nodes":[...],"edges":[]}'` then hard-reload the page
  (the graph is loaded once on mount, so a reload is required to see it).
- Clear board + logs: `npx convex run sessions:resetGrid '{"projectId":"<id>"}'`
Use these only for setup/verification; drive the actual assertions through the UI.

## Deleting nodes / connections
Nodes have an X button in the card's top-right (visible on hover); connections have an X at the edge midpoint
(always ~60% opacity, so it is faint — zoom in to locate it). Both fire on `onPointerDown` with `stopPropagation`,
so a SINGLE click deletes; `Backspace` on a selected edge/node also works. Deletions are debounced-saved to Convex
and survive a hard reload.
The X buttons are small and faint, so screen coordinates matter. Reliable way to aim: read the button rects from the
page and convert to screen coordinates —
`[...document.querySelectorAll('button[aria-label="Remove connection"]')].map(b=>b.getBoundingClientRect())`,
then `screen = page * (1024 / window.innerWidth)` plus the browser chrome offset (calibrate with a known control,
e.g. the Run Agent button). Concretely, with innerWidth=1600 and a chrome offset of 87 css px:
`tool_x = css_x * 0.64`, `tool_y = (css_y + 87) * 0.64`.
The edge X sits at the edge midpoint, which often lands UNDER an overlapping node card (the card swallows the click).
If one click does nothing, drag one of the two cards away so the midpoint sits on open canvas, then click once.

## Known rough edges (verify whether still true before assuming)
- `Stop` should abort between tool calls (`isStopped()` polls `sandboxState.isRunning` in convex/agent.ts). Verify by
  counting trace entries at the click and ~10s later — expect at most +1 entry, not continued growth.
- `runAgent` returns a `status` (`answered` | `blocked` | `stopped` | `timeout` | `exhausted`) and the amber banner
  under the control bar renders for every status except `answered`. Expected strings:
  "Add an Agent Brain block first!" / "Connect at least one action block to the brain!" (blocked),
  "Okay, I stopped!" (Stop), "I ran out of steps for now!" (MAX_STEPS=8), "That took too long — let's try again!"
  (30s timeout). The default mission reliably burns all 8 steps, which is an easy way to trigger `exhausted`.
- The speech bubble flips below the sprite in rows 0-1 and aligns inward in the outer two columns; check (0,0) and
  (7,0) with a long message if you touch SpeechBubble/GameGrid.
- Tool gating: the agent's tool schema only includes nodes reachable from the goal node, so an unwired node is
  excluded and hallucinated calls return "That tool is not available."
- Backpack/home flow: `deposit_backpack` only empties the 🎒 while the sprite is standing on the 🏠 tile. The LLM may
  narrate "I went home" without calling `go_home`, so assert on the sprite's tile (`aria-label` of the tile containing
  the avatar) and the 🎒 pill, never on the spoken text. Mention the house coordinates explicitly in the mission to
  make `go_home` fire reliably.

## Restarting after `rm -rf .next`
A backgrounded `npm run dev` started with plain `nohup ... &` from a one-shot shell dies when that shell exits
(curl then gets connection-refused even though the log shows a successful compile). Start it detached instead:
`setsid nohup npm run dev > /tmp/next.log 2>&1 < /dev/null & disown`, then poll `curl -s -o /dev/null -w '%{http_code}'
http://localhost:3000` until it returns 200 (~15s for the first compile).

## Evidence tips
The active-node highlight is a CSS pulsing indigo ring (`.loopi-active`, defined in `src/app/globals.css`).
It only shows while a tool call is in flight, and runs finish in seconds — screenshot immediately (~1s) after
clicking Run and again a couple of seconds later to catch the ring on two different nodes.
