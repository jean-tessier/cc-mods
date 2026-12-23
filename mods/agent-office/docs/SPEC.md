# agent-office: spec (normative)

The session's active agents drawn as workers in a pixel-art 2D office of
cubicles, in a pane beside the chat. Deviations go to `docs/DECISIONS.md`
(Dn, why, impact) before coding.

## Ubiquitous language

| Term | Meaning |
|---|---|
| Agent snapshot | One row of `$.agent.list()` reduced to plain data: `id`, `type`, `description`, `status`, `name?`. |
| Worker | An agent that is still active, shown at a desk. |
| Activity | What a worker is doing: `working`, `waiting`, `idle`, or `blocked`: waiting for the person's permission to use a tool (R33). |
| Ask | An agent's request for permission to use a tool, open until it is answered. |
| Desk | One cubicle. The office is an ordered list of desks, each empty (`null`) or holding a worker. |
| Office | The desks plus the animation `frame`. |
| Badge | The desk's number and shirt colour, joining a worker in the picture to its legend line. |
| Window | The office window: a band of sky above the top row, day or night by local time. |
| Cat | The office cat: walks the windowsill while anyone is `working`, wondering at each end; naps on the sill otherwise, snoring. |

## Rules

- **R1 Activity.** Status `running` → `working`; `waiting` → `waiting`;
  `idle` and `pending` → `idle`; `completed`, `failed`, `killed` (and any
  unknown status) → not a worker: they leave the office. A worker with an open
  ask is `blocked` instead, whatever its status (R33).
- **R2 Name.** A worker's label is `name` if given, else `type`; its task is
  `description`.
- **R3 Stable desks.** A worker that stays keeps its desk index.
- **R4 Leaving.** A worker that leaves frees its desk (`null`); other desks
  do not move.
- **R5 Arriving.** New workers, in snapshot order, take the lowest free desk;
  when none is free a desk is appended.
- **R6 Minimum office.** The office always has at least `MIN_DESKS = 12`
  desks, three rows of cubicles; trailing empty desks beyond that are removed.
- **R7 Layout.** Cubicles are `CUBICLE = 32` px square, `DESKS_PER_ROW = 4`
  per row. Picture width = `DESKS_PER_ROW * CUBICLE`; height =
  `officeHeight(desks) = ceil(desks / DESKS_PER_ROW) * CUBICLE`: the office
  ends at the last row of cubicles. Every pixel is opaque.
  The pane's picture is the scene: the window band (R20) stacked above the
  office, `WINDOW_H + officeHeight(desks)` tall (128x120 for the minimum office).
- **R8 Look.** Each cubicle: carpet floor, grey partition walls on top and
  left, a wooden desk, a silver monitor with a keyboard and mouse, a chair. An occupied desk has a worker
  whose shirt is `SHIRTS[index % SHIRTS.length]`.
- **R9 Animation.** `working`: monitor lit, arms alternate between frames
  (frame parity) — consecutive frames differ; their coffee steams, swaying
  with frame parity. `blocked`: a red `!` bubble
  beside the head. `waiting`: a smaller, neutral `…` bubble there instead, since
  it is usually on the agent's own background work. The engine does not tell a
  plan approval from other waits, so that gets the `…` too. Both bubbles show on
  every frame, so the four activities always look different. `idle`: worker leaning back, monitor
  dim. Empty desk: no worker, monitor off. While no worker is `working`, the
  picture is identical across frames except for the cat's snore (R26).
- **R10 Legend.** One line per occupied desk, in desk order:
  `{ color: SHIRTS[i % n], text: "<i+1> <mark><label> · <activity> · <description>" }`,
  where `<mark>` is `! ` for a `blocked` worker only (it matches the
  bubble) and empty otherwise, and `<activity>` is `working`, `waiting` or
  `idle` (R1), or `needs you: <tool>` for `blocked` (R33).
  Colour does not depend on activity.
- **R11 Pane.** Pane id `agent-office`, title `Agent office`. `/office`
  opens it. It also opens when an agent spawns, unless R34 turns that off or it is held: once the person
  closes it (`ui.close`, origin `person`, not refused by another mod), spawns
  leave it closed for the rest of that session, while the office runs on (R12).
  `/office` lifts the hold; a new session, `/clear` included, starts without one.
  The hold does not survive restarting Claude Code, even with `--resume`.
- **R34 Automatic opening.** The plugin's `userConfig` boolean `autoOpen`
  (default true) says whether a spawn opens the pane (R11). When false only
  `/office` opens it, and doing so does not turn automatic opening back on.
  An open pane stays open, and the office runs on either way (R12). It is the
  person's setting only: the R29 file cannot set it.
- **R12 Refresh.** While the session runs, every `TICK_MS = 500` ms the
  adapter reads `$.agent.list()`, arranges the office, advances the frame,
  accrues tenure and redecorates (R27, R28). Every tick writes, so the pane redraws each tick and
  reads the clock for its sky (R20): working workers animate
  (R9), and with no one `working` the cat naps and snores (R26). Ticks with
  no `working` desk earn no tenure (R15).
- **R13 Drawing.** The pane draws the scene (R7, R20) as one `Image` sized to the
  pane's `bodyColumns`, rows = `round(columns * height / width / 2)`
  (cells are ~1:2), then the legend; with no workers, a dim
  `Agents appear here when they start.` line under the empty office.
  In a terminal, a pane seated above the prompt (`placement` `inline`) is short
  of rows. There the text comes first, one row a line, and the picture under it,
  sized by `fitAbovePrompt` to the width and to the rows left of
  `scroll.bodyRows` (the most the body may take, not the rows showing). Under
  `MIN_COLUMNS = 34` columns (16 rows for the minimum office) it is not drawn,
  and `summary(desks)` (R32) stands as text above the legend instead. Other
  surfaces draw it as when docked, in every seat.
- **R30 Picture source.** The `Image` is handed `pictureSource(canvas)`: an
  8-bit indexed PNG holding exactly the canvas's pixels. The minimum office fits
  the terminal protocol's 4096-character chunk, so each tick sends one short
  command. The raw pixels took 20 chunks, the likely (inferred, not
  established) cause of the picture flashing in Ghostty. Its deflate looks for
  repeats only where the art has them (pixel rows; cubicles beside, above and
  diagonal), so a tick stays cheap; more than 12 desks can take more than one
  chunk. A canvas of more than 256 colours, which no scene reaches, is handed
  over as raw `rgba` instead.
- **R31 SVG fallback.** VS Code and the mobile apps always draw an `Image`'s
  alt, so there the pane draws `Svg` with `svgSource(canvas, 4)`: one `<path>`
  per colour, a `M x y h n v1 h-n z` subpath per row run, `crispEdges`, viewBox
  the canvas, 4 CSS px a pixel (the slot clamps the width). Over the engine's
  131072-character cap (the 12-desk busy office is ~65k; 32 desks pass it) it
  gives `undefined` and the pane draws the `Image`, i.e. its alt.
- **R32 Alt text.** The `Image` and the `Svg` both carry `summary(desks)` as
  alt: `Office: <n> agents` (`1 agent` for one), then `, <count> <activity>`
  for each activity (R1) someone is in, in `ACTIVITIES` order, `blocked`
  reading `needs you` (`need you` for several), e.g.
  `Office: 3 agents, 1 needs you, 2 working`; with no workers,
  `Office: no agents at work`. Where the alt shows as text it sits next to
  R13's empty-office line, so that line says something else.
- **R33 Needs you.** `Asks` keeps every open ask of each agent, from its
  `classic.PermissionRequest`; the main thread's are ignored. A worker is
  `blocked` while it has an ask and the session waits on a `permission prompt`.
  With several asks it names the tool of the first its hooks let through, the
  order prompts queue in. The session does not say whose prompt that is: an ask
  that hooks are still deciding counts only when no settled ask is open, since a
  prompt usually waits for the hooks. An ask is forgotten when a hook answers it;
  when that same call (tool and input) finishes or fails, the oldest of
  identical ones; when the agent's turn
  ends; or when the session stops waiting on a permission prompt, except one
  still being decided behind a settled one. Nothing else says an ask was
  allowed, so there is an accepted limit: with two asks open, the one allowed
  first keeps its agent marked, or its tool named, until the other is answered
  or its own call ends.
  Seated above the prompt (the terminal out of fullscreen), the pane is hidden
  by the engine while a prompt is up; docked, it shows the mark throughout.
- **R14 Decor.** A cubicle is adorned from its desk index: `decorate("desk-<i>")`
  picks one desk item (`DESK_DECOR`), one wall item and one floor item
  (`WALL_DECOR`, `FLOOR_DECOR`, each may be `none`). The pick hashes the key,
  so it looks random, varies across cubicles, and changes between frames only
  by redecorating (R27). It shows only the items the cubicle has earned (R16). The coffee mug
  belongs to the worker: an empty desk has none.
- **R15 Tenure.** Each desk index has a tenure: the working time earned
  there. Each tick, a desk whose worker is `working` gains the tick's ms;
  idle, waiting, blocked and empty desks gain nothing. Tenure only grows; a tick
  with no working desk leaves it as it was.
- **R16 Accumulation.** A cubicle with tenure ≥ `EARN_MS[k]`
  (`[2 min, 10 min, 30 min]`) shows its first k+1 items, in the order desk,
  wall, floor, whether or not a worker sits there. A desk under `EARN_MS[0]`
  is bare.
- **R17 Persistence.** Tenure is kept in `$.store` under
  `tenure-1:<project root>`, an array of ms by desk index. At `session.start`
  it is loaded and merged with the in-session tenure by per-desk maximum.
  While the session runs it is flushed every `FLUSH_MS` (60 s), only when
  changed, using `ifVersion` and the same merge, so concurrent sessions never
  clobber each other; overlapping work counts once. A missing or corrupt value
  reads as no tenure and a bad entry as 0; a failed read or write leaves the
  office running. At most `FLUSH_MS` of tenure is lost if a session ends
  abruptly.
- **R18 Cat.** While at least one worker is `working`, a ginger cat
  (`CAT_W` x `CAT_H` = 10 x 6 px) walks back and forth on the windowsill (R20),
  feet on the sill row: top edge at `SILL - CAT_H` in window coordinates, x from 4 to `width - CAT_W - 2`
  and back, `CAT_STEP = 2` px per frame, pausing at each end (R19; period 120
  frames). It faces the way it walks and its legs alternate with frame parity; its position is a pure
  function of the frame. Otherwise (idle, waiting, blocked, empty) it naps curled at a
  fixed spot on the sill, (4, `SILL - 4`). `drawScene` draws it last, in front
  of the sky, sun, moon and skyline; the office (`drawOffice`) shows no cat. Its
  colours (`COLOURS.cat`, `catStripe`) are neither shirts nor steam.
- **R19 Wondering.** At each end of its walk the cat stops for `WONDER_FRAMES = 4` frames, sitting and facing the wall it reached, with a small `?` bubble beside it, on the room side, 1 px away, its bottom on the row above the sill, inside the window (x 2..125, y 2..20) and drawn unlike the `!` bubble. A napping cat never wonders.
- **R26 Snoring.** While the cat naps (R18), `zzzAt(frame, desks)` gives
  its snore: z's (`ZZZ`: small, medium, big, in `COLOURS.snore`) rising
  above and to the right of it, bottom-left to top-right, growing. They cycle
  with the frame in 3 steps: at `frame % 3` 0 the small z, 1 adds the medium,
  2 adds the big Z. They stay inside the sky (x 2..125, y 2..20), never over
  the frame, the sill or the cat. A walking or wondering cat shows none.
  `COLOURS.snore` is distinct from the sky tints, sun and moon, wall greys,
  skyline colours, `cat`/`catStripe`, the `?` and `!` colours, shirts and steam.
- **R27 Redecorating.** `redecorate(decor, random)` makes exactly one change,
  its kind picked uniformly among those allowed: **replace** a filled slot's
  item with a different one from the same catalogue (always allowed: the desk
  is never empty); **add** a non-`none` item to an empty wall or floor slot
  (only if one is empty); **remove** a wall or floor item, making it `none`
  (only if one is filled; never the desk). `tickDecor(decor, desks, chance,
  random)` is one frame: it returns `max(decor.length, desks)` cubicles, entry i
  being `decor[i]`, else `decorate("desk-<i>")` (R14), and each independently
  redecorates when `random() < chance`. It never mutates its input; with chance
  0 nothing changes. Each tick (R12) applies `tickDecor` to the session's decor
  with R28's chance; `drawOffice` draws entry i, else the hashed decor. Decor
  lives for the session only, never in `$.store`; R16 still gates what shows.
- **R28 Redecorating rate.** `changeChance(meanFrames)` is the per-frame chance
  of R27: `1 / meanFrames` for a finite number ≥ 1, so a cubicle changes on
  average once every `meanFrames` frames; `0` for 0 (never); otherwise (unset,
  non-numeric, non-finite, negative, below 1) `1 / DEFAULT_MEAN_FRAMES`, 1200
  frames (10 min at 500 ms a frame). The plugin's `userConfig` number
  `redecorateEvery` (default 1200) is the `meanFrames` the adapter passes, unless R29 overrides it.
- **R29 Per-project settings.** `repoSettings(raw)` keeps `redecorateEvery`
  from a parsed `<project root>/.claude/agent-office.json` when it is 0 or a
  finite number ≥ 1 (`isMeanFrames`), and drops it otherwise; other keys and
  non-object input give `{}`. Precedence, lowest first: the manifest default,
  the user's options, the repo file, which wins even over a locked setting. The
  adapter reads the file once at `session.start`; a missing or unreadable file
  or bad JSON is ignored. Nothing is logged and nothing throws.
- **R20 Window.** A `WINDOW_H = 24` px band, the picture's width, above the
  top row of cubicles: sky in a partition-grey frame with a sill (row `SILL`), which carries the cat (R18). Day sky
  (`COLOURS.daySky`) from 06:00 up to 18:00 local time, night sky
  (`COLOURS.nightSky`) otherwise; both distinct from the wall greys. The
  adapter reads `$.clock.now()` and the host's UTC offset each time it draws,
  so a DST change is picked up; the domain takes only the minute of the day.
- **R21 Sun and moon.** `skyAt(minuteOfDay)` gives the sky's tint and the sun's
  and moon's places on their arcs, `{ x, alt }` from 0 (left, horizon) to 1
  (right, top), or none below the horizon. The sun rises at 06:00 at the left,
  is highest at noon and sets at 18:00 at the right; the moon follows the same
  arc 12 hours later (rises 18:00, highest at midnight, sets 06:00; no
  phases). Dawn (05:30 up to 06:30) tints the sky `COLOURS.dawnSky`, dusk
  (17:30 up to 18:30) `COLOURS.duskSky`; day and night sky as R20 outside them.
  Each body is a 5x5 square (`COLOURS.sun`, `COLOURS.moon`) kept inside the
  sky, so the frame is never covered; the skyline (R22) stands in front of a
  low sun or moon. Sky, tint and body colours are distinct from each other and
  the wall greys.
- **R22 Skyline.** A fixed city skyline (`SKYLINE`, buildings `[x, width,
  height]`) stands on the sill inside the window: in front of the sky, behind
  the frame. Building tops stay in the lower part of the band, so at least
  `WINDOW_H / 3` rows of sky show above the tallest. The horizon is clear at
  both ends (x 2..6 and 121..125), so the sun and moon are seen whole as they
  rise and set (R21). Silhouettes are
  `COLOURS.daySkyline` under the day sky and the darker `nightSkyline` whenever
  the sky is tinted (R21 dawn or dusk) or night; their
  facades show a grid of unlit windows (`COLOURS.unlitWindow`), every other
  pixel, one pixel in from the walls and roof, listed by `windowCells`.
- **R23 Lit windows.** Whenever the sky's tint (R21) is not the day sky, that
  is at dawn, dusk or night, about 40% of the window
  cells glow `COLOURS.litWindow`, a warm colour distinct from the sky, skyline
  and wall colours. `isLit(building, cell, minuteOfDay)` hashes the building
  index, cell index and local hour, so the pattern holds for the whole hour and
  changes with the next. Under the day sky no window is lit.
- **R24 Seasonal sun.** `sunTimes(latitudeDeg, dayOfYear)` gives the day's
  sunrise and sunset (R21's `SunTimes`) from the sunrise equation: solar
  declination δ = −23.44° · cos(2π/365 · (d + 10)), hour angle cos H =
  −tan φ · tan δ, sunrise 720 − 4H and sunset 720 + 4H minutes (H in degrees),
  rounded. Solar noon is taken as 12:00 clock time, with no longitude,
  equation-of-time, DST or refraction correction, so the clock can be about an
  hour off the real sun, and real days run about 7–15 minutes longer at most
  latitudes, up to about an hour near ±65°. The southern hemisphere's seasons are reversed by the latitude's sign.
  Latitude is clamped to ±65°, so there is no polar day or night: rise and set
  stay strictly inside (30, 1410) and dawn and dusk (R21) never wrap midnight.
  A non-finite latitude counts as none, the equator: 06:00 to 18:00 all year.
  `dayOfYear(ms, minutesWest)` is the local day of the year, 1..366, leap
  years included, turning over at local midnight (offset as R20).
- **R25 Latitude setting.** The plugin's optional `userConfig` field
  `latitude` (a number, degrees, north positive) sets the window's sun. Set, each
  draw takes `sunTimes(latitude, dayOfYear(now, offset))` (R24) and passes it to
  `drawScene` and `drawWindow`, so the sun, moon, tints (R21) and lit windows
  (R23) follow that latitude's season. Unset, no sun is passed and the window is
  pixel for pixel the 06:00 to 18:00 one. The latitude is never looked up
  (no geolocation, no guess from the timezone): only the person sets it.

## Contract (domain, pure TypeScript, no `$`)

```ts
// hooks/domain/worker.ts
export const ACTIVITIES = ['blocked', 'working', 'waiting', 'idle'] as const        // R32: the summary's order
export type Activity = (typeof ACTIVITIES)[number]
export type AgentSnapshot = { id: string; type: string; description: string; status: string; name?: string }
export type Worker = { id: string; label: string; task: string; activity: Activity; tool?: string }
export function toWorker(s: AgentSnapshot, tool?: string): Worker | undefined // R1, R2, R33

// hooks/domain/asks.ts                                                   R33
export class Asks {
  open(agent: string, tool: string, input?: unknown): (isAnswered: boolean) => void // call the result once the hooks have settled
  finish(agent: string, tool: string, input: unknown): void
  leave(agent: string): void
  prompting(isPrompting: boolean): void
  toolOf(agent: string): string | undefined }                             // the tool a blocked agent asks for

// hooks/domain/seating.ts
export type Desks = readonly (Worker | null)[]
export const MIN_DESKS = 12
export const CUBICLE = 32, DESKS_PER_ROW = 4                            // R7
export function officeHeight(desks: number): number                     // R7
export function arrange(prev: Desks, workers: readonly Worker[]): Desks  // R3-R6

// hooks/domain/canvas.ts
export class Canvas { constructor(width: number, height: number)
  readonly width: number; readonly height: number; readonly rgba: Uint8Array
  fill(x: number, y: number, w: number, h: number, rgb: number): void       // clipped
  pixel(x: number, y: number): number }                                   // 0xRRGGBB

// hooks/domain/decor.ts
export const DESK_DECOR, WALL_DECOR, FLOOR_DECOR                          // item-name catalogs
export type DeskItem = (typeof DESK_DECOR)[number]                       // likewise WallItem, FloorItem
export type Decor = { desk: DeskItem; wall: WallItem; floor: FloorItem }
export function decorate(id: string): Decor                              // R14

// hooks/domain/redecor.ts
export const DEFAULT_MEAN_FRAMES = 1200                                  // R28
export function changeChance(meanFrames: unknown): number                // R28: 1/N, 0 for 0, else 1/1200
export const isMeanFrames: (n: unknown) => n is number                   // R28, R29: 0 or finite ≥ 1
export function redecorate(d: Decor, random: () => number): Decor        // R27: exactly one change
export function tickDecor(decor: readonly Decor[], desks: number, chance: number, random: () => number): Decor[] // R27

// hooks/domain/settings.ts
export function repoSettings(raw: unknown): { redecorateEvery?: number } // R29

// hooks/domain/tenure.ts
export type Tenure = readonly number[]                                   // working ms per desk index
export const EARN_MS = [120_000, 600_000, 1_800_000] as const            // 2, 10, 30 min
export function accrue(t: Tenure, desks: Desks, ms: number): Tenure      // R15
export function itemsEarned(ms: number): 0 | 1 | 2 | 3                   // R16
export function parseTenure(v: unknown): Tenure                          // R17
export function mergeTenure(a: Tenure, b: Tenure): Tenure                // R17

// hooks/domain/sprites.ts  — palette + sprite grids as strings, SHIRTS: readonly number[]; R26: ZZZ, COLOURS.snore
// hooks/domain/office.ts
export { CUBICLE, DESKS_PER_ROW }                                       // re-exported from seating.ts
export function drawOffice(desks: Desks, frame: number, tenure?: Tenure, decor?: readonly Decor[]): Canvas // R7-R9, R14, R16, R27: no cat

// hooks/domain/cat.ts
export const CAT_W = 10, CAT_H = 6, CAT_STEP = 2, WONDER_FRAMES = 4
export type Cat = { x: number; y: number; pose: 'walk-0' | 'walk-1' | 'nap' | 'wonder'; facing: 'left' | 'right' }
export function catAt(frame: number, desks: Desks): Cat                 // R18, R19: window coordinates
export function zzzAt(frame: number, desks: Desks): { sprite: readonly string[]; x: number; y: number }[] // R26: none unless napping

// hooks/domain/legend.ts
export type LegendLine = { color: number; text: string }
export function legend(desks: Desks): LegendLine[]                       // R10
export function summary(desks: Desks): string                            // R32

// hooks/domain/clock.ts
export function minuteOfDay(ms: number, minutesWest: number): number    // R20: 0..1439, offset as getTimezoneOffset() gives it
export function dayOfYear(ms: number, minutesWest: number): number      // R24: 1..366, local

// hooks/domain/sky.ts
export type Arc = { x: number; alt: number }
export type Sky = { tint: number; sun?: Arc; moon?: Arc }
export type SunTimes = { rise: number; set: number }                    // minutes of day; default 06:00 and 18:00
export function isDay(minuteOfDay: number, sun?: SunTimes): boolean      // R20: rise up to set
export function skyAt(minuteOfDay: number, sun?: SunTimes): Sky          // R20, R21

// hooks/domain/season.ts
export function sunTimes(latitudeDeg: number, dayOfYear: number): SunTimes // R24: latitude clamped to ±65°

// hooks/domain/window.ts
export const WINDOW_H = 24, SILL = WINDOW_H - 3                          // R20: the sill row, R18: the cat's floor
export function bodyAt(arc: Arc): [number, number]                     // R21: top-left of the 5x5 body, inside the sky
export function drawWindow(minuteOfDay: number, sun?: SunTimes): Canvas  // R20-R23, R25: sun passed to skyAt

// hooks/domain/skyline.ts
export type Building = readonly [x: number, width: number, height: number]
export const SKYLINE: readonly Building[]                                // R22
export function windowCells(b: Building): [number, number][]             // R22: facade window pixels
export function isLit(building: number, cell: number, minuteOfDay: number): boolean // R23: same all hour
export function drawSkyline(c: Canvas, day: boolean, minuteOfDay: number): void // R22, R23

// hooks/domain/scene.ts
export const sceneSize: (desks: number) => { width: number; height: number } // R7
export function drawScene(desks: Desks, frame: number, tenure: Tenure, minuteOfDay: number, sun?: SunTimes, decor?: readonly Decor[]): Canvas // R7, R20, R25, R27; R18, R19: the cat and its ? on the sill; R26: its snore

// hooks/domain/picture.ts
export function fitPicture(bodyColumns: number, width: number, height: number): { columns: number; rows: number } // R13
export function fitAbovePrompt(bodyColumns: number, freeRows: number, width: number, height: number): { columns: number; rows: number } | undefined // R13
export function pictureSource(canvas: Canvas): { png: string } | { rgba: string; width: number; height: number } // R30, base64

// hooks/domain/svg.ts
export function svgSource(canvas: Canvas, scale: number): string | undefined // R31: undefined over SVG_MAX = 131072

// hooks/domain/png.ts
export function encodePng(canvas: Canvas): Uint8Array | undefined          // R30: undefined over 256 colours
```

## Adapter (`hooks/register.tsx`)

Subscribes `session.start` (register `/office`, load tenure (R17), read the repo file (R29), start the
R12 timer and the R17 flush),
`command.run` `/office`, `agent.spawn` (after `next`, open the pane unless held, R11, or `autoOpen` is false, R34),
`ui.close` of the pane (after `next`, record the hold, R11),
`classic.PermissionRequest`, `classic.PostToolUse`, `classic.PostToolUseFailure`,
`session.state` and `turn.complete` (all passed on untouched, R33), and
`ui.render` `Pane` `agent-office` (R13; it reads `$.clock.now()` and the
local offset for R20; with `options.latitude`
set it passes R24's sun for the local day, R25; the tick passes
`changeChance` of the R29 `redecorateEvery`, R28). Two atoms: `office: { desks, frame, tenure, decor }` (shape `office-6`)
and `closedIn`, the id of the session in which the person closed the pane (R11),
declared in `types/index.d.ts`. No rules in the adapter.

## Slices (one commit each, test first)

1. worker (R1, R2) · 2. seating (R3-R6) · 3. canvas + sprites + office
(R7-R9) · 4. legend (R10) · 5. adapter: pane, command, timer (R11-R13).
