---
name: testing-loopi
description: How to run and end-to-end test the Loopi visual agentic AI studio (Next.js 15 + Convex + React Flow) locally in a browser.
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

## UI map (single page, no auth)
Top control bar: `+ Brain` / `+ Action` / `+ Web` (add nodes), `Run Agent`, `Stop`, `Reset`.
Left: React Flow canvas (amber Agent Brain with Agent Name/Personality/Mission; mint Board Action with a
Move / Inspect Area / Say Something select; sky Web Sense with Search Web / Read URL).
Right: 8x8 board (sprite at (0,0), key (6,1), door (7,7), gem (2,5), walls (3,3)(4,3)(5,3)(5,4)), Backpack line, and a
"What the agent did" trace panel that only renders when logs exist.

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
e.g. the Run Agent button).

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

## Restarting after `rm -rf .next`
A backgrounded `npm run dev` started with plain `nohup ... &` from a one-shot shell dies when that shell exits
(curl then gets connection-refused even though the log shows a successful compile). Start it detached instead:
`setsid nohup npm run dev > /tmp/next.log 2>&1 < /dev/null & disown`, then poll `curl -s -o /dev/null -w '%{http_code}'
http://localhost:3000` until it returns 200 (~15s for the first compile).

## Evidence tips
The active-node highlight is a CSS pulsing indigo ring (`.loopi-active`, defined in `src/app/globals.css`).
It only shows while a tool call is in flight, and runs finish in seconds — screenshot immediately (~1s) after
clicking Run and again a couple of seconds later to catch the ring on two different nodes.
