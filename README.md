# Harbor Cup Soccer

A five-a-side football game that runs as plain static files in a desktop browser. No build step, no dependencies and no network requests: open `game/index.html` through any static server.

## Play

- **WASD** or **arrow keys** — move the highlighted player
- **Mouse** — aim
- **Space** / left click — shoot
- **K** — pass
- **Shift** — sprint (uses stamina)
- **Q / E** — switch player
- **P / Escape** — pause

A match runs for three real minutes, shown as a ninety-minute clock, with half time and a full-time whistle. Outfield players pass, press and shoot; the keeper guards the mouth of the goal and the crowd reacts when the ball crosses the line.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — pitch, kits, physics and timing constants
- `game/src/random.js` — seeded random numbers
- `game/src/geometry.js` — vector and clock helpers
- `game/src/physics.js` — player steering and ball motion
- `game/src/ai.js` — team tactics for the non-human players
- `game/src/world.js` — match rules, scoring, clock and state
- `game/src/input.js` — keyboard and mouse mapping
- `game/src/render.js` — pitch, goals, players, ball and crowd drawing
- `game/src/ui.js` — scoreboard, clock and panels
- `game/src/audio.js` — synthesised kick, whistle and crowd sounds
- `game/src/shots.js` — repeatable screenshot scenes
- `game/src/main.js` — boot and the game loop
- `screenshots/` — three real browser renders
- `main.ts` — stages the game and writes the dossier with the kit's library
