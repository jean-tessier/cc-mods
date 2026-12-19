# agent-office

Watch the agents of a Claude Code session at work. Each active subagent or
teammate gets a cubicle in a small pixel-art office: typing when it runs, a
`!` over its head when it waits, leaning back when idle. It leaves when it
finishes. A window above the cubicles shows a day or night sky by your local time, behind a city skyline whose windows light up at night;
the sun crosses it from 06:00 to 18:00 and the moon by night, with a warm dawn and dusk. An office cat strolls along the aisle below the cubicles while anyone works, stopping
to wonder at each wall, and naps in the aisle when no one does. Each cubicle earns decor as agents
work there, and keeps it, per project, across restarts. A legend under the
picture names each desk's agent and its task; `!` marks one waiting on you.

Open the pane with `/office`; it also opens by itself when an agent starts.
The picture needs a terminal that draws inline images; elsewhere its alt
text and the legend still show.
