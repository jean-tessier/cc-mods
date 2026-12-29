# usage-forecast

A line under the prompt showing how much of your Claude usage limits is used,
and when you will run out at your current pace:

```text
5h 75% · out in ~1h (resets in 2h) │ 7d 31% · lasts until reset
```

`5h` is the five-hour limit and `7d` the seven-day one. A limit you have used
up reads `5h out · back in 40m`.

```text
/plugin install usage-forecast --marketplace jean-tessier/cc-mods
```

## How it predicts

It takes your average pace since the window opened (its reset time less its
length) and assumes it holds: 75% used in 3 hours leaves 25%, or about 1 hour.
If the reset comes first, the limit lasts until reset. In the first 5% of a
window (15 minutes of 5 hours, about 8 hours of 7 days), or when no reset time
is reported, it shows the percentage alone.

## Limits

- It shows only the limits Claude Code reports, which on some accounts is the
  seven-day one alone.
- Terminal only. It sits under your own status line, if you have one, and is
  hidden when there is no row to spare for it.
- It can show before your first prompt, as soon as Claude Code has usage limits
  to report. Off a Claude subscription it reports none, so there is no line.
- It updates when Claude Code reports new usage, so its times go stale while
  the session is idle.
- An average pace is slow to notice a sudden burst or a long pause.
- Usage outside this session counts, but shows only after this session's next
  response.
