# agent-office

Watch the agents of a Claude Code session at work. Each active subagent or
teammate gets a cubicle in a small pixel-art office: typing when it runs, a
red `!` by its head when it needs your permission, a calm `…` when it waits on other work, leaning back when idle. It leaves when it
finishes. A window above the cubicles shows a day or night sky by your local time, behind a city skyline whose windows light up at night;
the sun crosses it from 06:00 to 18:00 (or by your latitude's season, below) and the moon by night, with a warm dawn and dusk. An office cat strolls along the windowsill while anyone works, stopping
to wonder at each end, and naps on the sill, snoring "zzZ", when no one does. Each cubicle earns decor as agents
work there, and keeps it, per project, across restarts. A legend under the
picture names each desk's agent, whether it is working, waiting or idle, and
its task. An agent waiting for your permission gets the red `!` and says so,
and for which tool: `2 ! Bob · needs you: Write · review`. When two agents ask
at once, the one you answer first can keep its mark until you answer the other
or its tool finishes. An agent waiting for you to approve its plan gets the calm
`…`, not the `!`: Claude Code reports it like any other wait. In a terminal that is not in fullscreen mode, Claude Code
hides the pane while a prompt is open, so there you see the mark only briefly.

Open the pane with `/office`; it also opens by itself when an agent starts.
Close it yourself and it stays closed for the rest of the session, until `/office`.
To stop it opening by itself at all, see [Opening automatically](#opening-automatically).
The picture needs a terminal that draws inline images; VS Code and the
mobile apps get it as an SVG. Elsewhere, and for an office too big for an
SVG, its alt text (`Office: 3 agents, 2 working, 1 idle`) and the legend still show.
In a terminal, a pane above the prompt puts the legend first and drops the picture when there is no room for it, as in a small window or with many agents.

## Setting your latitude

By default the sun rises at 06:00 and sets at 18:00 all year. Set your
latitude and the window follows your seasons instead: long summer days, short
winter ones, reversed south of the equator. Set `latitude` in `/config` (the
agent-office row), or on the setup screen when you install the mod. It takes
degrees from −90 to 90, north positive (London is 51.5, Sydney −33.9); beyond
±65° it counts as ±65°, so there is never a polar day or night. Leave it empty
to keep the fixed 06:00–18:00 sun.

The latitude is never detected: no IP or HTTP geolocation, no guess from your
timezone. Only the value you set is used.

Limits: solar noon is taken as 12:00 clock time, so under daylight saving time,
or far from your timezone's meridian, the sun can be up to about an hour off.
No refraction correction is applied, so days run short: about 7–15 minutes at most latitudes, up to about an hour near ±65°.

## Redecorating

Now and then a cubicle swaps, adds or removes an item of decor. Set
`redecorateEvery` in `/config` (the agent-office row): the average number of
frames (½ s each) between changes in one cubicle. The default, 1200, is about
every 10 minutes; 0 never redecorates. Changes last for the session only; a
restart brings back each cubicle's usual decor.

## Opening automatically

The pane opens by itself when an agent starts. Turn `autoOpen` off in
`/config` (the agent-office row) and only `/office` opens it; once open, it
stays open and keeps updating until you close it. `/office` does not turn
automatic opening back on.

## Per-project settings

A project can set its own `redecorateEvery` in `.claude/agent-office.json` at
its root, which wins over your `/config` value (even a locked one) for that
project:

```json
{ "redecorateEvery": 0 }
```

The file is read once, when the session starts. A missing or malformed file is
ignored, as is a value that is not 0 or a number ≥ 1; other keys are ignored.
