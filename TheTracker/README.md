# TheTracker

A desktop match tracker for Dota 2, Deadlock, Counter-Strike 2, Overwatch, PUBG, Call of Duty and Valorant. One Windows executable,
written in Go, with its interface drawn in the system's WebView2.

## What it does

Six games, each one switched on or off under Settings (a first-run screen
asks which ones you play). Your games are tabs across the top, with each
game's pages in a row under them and a running match shown at its end.

**Dota 2**

- **Overview with the live match** – follows your match as you play, from
  Valve's own Game State Integration feed: last hits at 5/10/15/20/25 minutes
  against your own averages, each death and the gold it cost, timings of key
  items, and progress against goals you set for your role and hero. Your role
  is worked out each match.
- **Overlay** – a small transparent window over the game that counts down to
  rune spawns, lotuses and the stack pull, follows your role, and shows only
  while Dota is in front. Each reminder flashes in its colour as it counts
  down, and the "next up" line lights up in its last 20 seconds (Settings,
  Dota 2, Look can switch the flashing off). When you play core on a hero that
  needs an item on time (Battle Fury, Aghanim's Scepter, Radiance, Blink,
  Manta) it shows the next one's picture with the time pros finish it, in red
  once that has passed, up to 25:00.
- **Match review** – each match read from OpenDota: laning against hero
  benchmarks, every death with the fight it was part of and where it happened,
  time dead, fight participation, vision and the farm race against your lane
  opponent, plus a **Work on** list tallied over your last matches.
- **Sessions** – every match recorded live, with comparisons against your
  other games of the same type, your own notes, and plain-language insights
  ("most of your deaths come between 10 and 20 minutes").
- **Matches, Heroes** – your match history, lifetime hero records, medal,
  and the people you play with most, from OpenDota. Recorded sessions
  OpenDota lacks are merged into the same list.
- **Meta** – which heroes are winning, rising and falling, by estimated role.
- **Builds** – your saved item plans, beside what players buy most.
- **Leaderboard** – your best recorded games, and (with an account) a shared
  board.

**Deadlock** – overview, matches with scoreboards, heroes, meta (heroes and
items), builds and a review of each match (lane last-hit efficiency, souls
lost to deaths, trades, who killed you and how fast), from the community
Deadlock API. Deadlock has no live feed, so there is no live page or overlay
for it.

**Deadlock Live** – the game's top live matches by hero, with the players
on each hero who are streaming it on Twitch first (viewers, title, a link to
the stream). Players come from the Deadlock API; streams from Twitch's
official API through `convex/twitch.ts`, which needs a Twitch app's client
ID and secret set once on the deployment (`npx convex env set
TWITCH_CLIENT_ID …` and `TWITCH_CLIENT_SECRET …`). Streams are matched to
players by name, as nothing links a Steam account to a Twitch channel.

**Counter-Strike 2** – live tracking of your own matches from Valve's Game
State Integration, round by round: kills, damage (ADR), headshots, the weapon
behind each kill, the side played, what you bought (pistol, eco, force or
full buy) and how the round ended (elimination, bomb, defuse, time), saved as
you play. The overview adds win rate, CT/T and first/second-half round win
rates, win rate by buy, multi-kill rounds and per-map records, and a test
match shows the live page without opening the game. Valve publishes no CS2
match history or leaderboard for apps, so only matches played while the app
runs are listed.

**Overwatch** – career stats by mode, role and hero from your public profile,
each hero's full record (bests, averages, ability stats), and the hero meta
(pick, win and ban rates by mode, region, rank and map) with your own win
rate beside it, via the community OverFast API. Blizzard publishes no match
list, only running totals, so TheTracker remembers the totals each time it
reads your profile and shows the difference as sessions: games, wins, time
and heroes played, plus a history of your ranks, from the day tracking began.

**PUBG** – from PUBG's official API, through `convex/pubg.ts` (PUBG requires
its key to stay on a server; set it once with `npx convex env set
PUBG_API_KEY …`): season stats by mode, ranked tier and points, the ranked
leaderboard per region, and your matches of the last 14 days with your squad.
Each match is reviewed from its telemetry: where you landed and who landed
near you, every knock and death (by whom, weapon, distance, in the blue zone
or not, in a vehicle, nearest teammate), knocks finished and blue zone
damage, with weapon and survival mastery, goals and a **Work on** list.

**Call of Duty** – Black Ops 7, Warzone and Modern Warfare 4. Activision
publishes no stats API, so you log each match in one line (game, mode,
result or place, kills, deaths and assists; Enter saves). Each stretch with
the game open becomes a session, with a reminder to log it when it ends;
overview stats, goals from your own percentiles and reviews of your log
(low K/D, losing streaks, late in a long session, weakest mode) work from it.

**Today** – one page across every game you have switched on: today's and
this week's record, streaks and the last match in each.

**Pro settings** – presets for Dota 2, Deadlock, CS2, PUBG and Call of Duty:
video (visibility first), audio, gameplay and hotkey layouts, built from
pros' published settings with a source on every line. The game's own
settings files are edited only while it's closed, every touched file is
backed up first, and Restore puts the backup back.

**Connection check and Game mode** – whenever the app runs (or only while a
game runs, if you switch "Always check my connection" off), pings the router
and the nearest Valve relay once a second and gives a plain verdict: fine,
home network, internet provider or line busy. It only reads. **Game mode**,
if you set it up (one Windows approval), registers scheduled tasks that cap
background uploads (cloud sync, launchers, browsers) and prioritise your
games, either all the time the app runs or only during games ("Keep it on
all the time"), and removes every rule it added when the app quits.

**Compare** – a friend's public numbers next to yours for Dota 2, Deadlock
and Overwatch: win rate, KDA, farm or damage, and the heroes you both play.
Search by name, or paste a Steam profile link or account id.

**Share cards** – save your form, a CS2 match, a comparison or your week as
a PNG in Documents\TheTracker.

**Quick search** – Ctrl+K jumps to any page or hero. Ctrl+1–7 switch games,
Ctrl+T opens Today.

**Notifications** – optionally, a Windows notification when a Dota 2 or CS2
match has been saved. Off by default; Settings, General.

**Valorant** – your rank, RR, peak and acts with an RR history, and every
match with both scoreboards (ACS, ADR, headshots, KAST, first bloods and
deaths, clutches, multi-kills, plants and defuses, utility) and a death log
with the callout, whether you were traded and your nearest teammate. Each
match gets a review against your own matches (impact, openings, first
deaths, utility, untraded deaths, low KAST). Riot's own match API is open
only to approved production apps, so matches and rank come from HenrikDev's
community API through `convex/valorant.ts` (which holds its key, caches and
keeps a stale copy when rate-limited), and names, pictures and map callouts
from valorant-api.com. Every match read is kept, so history grows past the
API's last ten.

## Signing in

One method: **Sign in with Steam**. Steam's own login page opens in the
browser (OpenID); the app receives a signed statement of which account
logged in, and the cloud function in `convex/auth.ts` verifies it with Steam
before opening a session. That one sign-in links Dota 2 and Deadlock, names
the leaderboard profile, and never involves a password or API key. If the
cloud service is unreachable the app verifies the statement itself and
everything except the shared leaderboard works. Overwatch is connected
separately by BattleTag, PUBG by your in-game name and Valorant by your Riot
ID, since none of them is a Steam account.

After changing anything in `convex/`, deploy it with `npx convex deploy`.

## Where the data comes from

| Source | Used for | Notes |
| --- | --- | --- |
| Valve Game State Integration | Live Dota tracking | Dota posts your own state to `127.0.0.1` on this PC. Nothing reads game memory. |
| [OpenDota](https://www.opendota.com) API | Dota history, heroes, meta, matchups | Public, no key. Keyed on your Steam account id. |
| [Deadlock API](https://deadlock-api.com) | Everything Deadlock | Community-run, rate-limited by Valve; can be late or incomplete. |
| Valve Game State Integration (CS2) | Live CS2 tracking | Same local feed as Dota; needs no launch option. |
| Valve's Dota leaderboard web API | Dota top players by region | Names and ranks only. |
| [OverFast API](https://overfast-api.tekrop.fr) | Overwatch career stats and hero meta | Community-run; reads Blizzard's public career pages. Profile must be public. |
| [PUBG API](https://developer.pubg.com) | PUBG stats, matches, ranked leaderboard | Official. Through `convex/pubg.ts`, which holds the key and caches the rate-limited calls. Match telemetry comes from PUBG's CDN with no key. |
| Twitch API | Deadlock Live streams | Official, through `convex/twitch.ts`. Nothing about you is sent. |
| Your own log | Call of Duty | Activision publishes no stats API; matches are the ones you log. |
| [HenrikDev API](https://docs.henrikdev.xyz) | Valorant matches, rank and RR | Community-run. Through `convex/valorant.ts`, which holds the key, caches and keeps a stale copy when rate-limited. Riot's own match API is only for approved production apps. |
| [valorant-api.com](https://valorant-api.com) | Valorant names, pictures and map callouts | Public, no key. |
| Convex (optional account) | Sync and the shared leaderboard | Only if you sign in. `convex/` holds the server functions. |

Nothing is scraped from any other tracker's site, and nothing is shown about
another player that the game does not already show you.

## Layout

```
main.go              desktop shell: windows, overlay, tray, start-with-Windows
internal/core/       everything the app does: tracker, storage, API clients,
                     sync, updater, insights. No window code; fully testable.
internal/api/        one HTTP handler; every UI action is POST /api/<command>
frontend/            the interface: plain HTML, CSS and JS, embedded in the exe
build/windows/       installer script and Windows resources
convex/              cloud functions (TypeScript, run on Convex's servers)
```

The UI talks to the backend only through `/api/*`, served inside the app's
own window (never on a network port). That is what lets every function be
tested without opening a window.

## Building

Needs Go 1.24+, [NSIS](https://nsis.sourceforge.io) and
[go-winres](https://github.com/tc-hib/go-winres). No C compiler.

```bash
./build.sh 1.0.0            # tests, then build/bin/thetracker.exe and the installer
./build.sh 1.0.0 --sign     # also signs the installer and writes latest.json
```

Signing uses the release key at `~/.tauri/thetracker.key` through the Tauri
CLI's signer (`npm install` provides it). The key and signature format are
the ones every release has used, so any installed version accepts the update.

To release: create a GitHub release tagged `v<version>` with the installer,
its `.sig`, and `latest.json` from `build/bin`. Installed copies check
`releases/latest/download/latest.json`.

## Testing

```bash
go test ./...
```

covers the tracker, the Dota config setup, every API client (against local
fake servers), sync, the updater's signature check, backup and restore, and
every `/api` command.

Two ways to run the app without touching real data or showing a window:

```bash
# The UI and API in a browser, backed by a throwaway data folder:
THETRACKER_LOG_DIR=/tmp/tt ./build/bin/thetracker.exe --serve 127.0.0.1:8765

# The real app checking itself (every page, the overlay, the tray), then quitting:
THETRACKER_LOG_DIR=/tmp/tt THETRACKER_NO_DOTA_SETUP=1 \
THETRACKER_SELFTEST=/tmp/selftest.txt ./build/bin/thetracker.exe --minimized
```

`THETRACKER_LOG_DIR` moves all app data; `THETRACKER_NO_DOTA_SETUP` stops the
app writing its config into Dota's folder.

## Data on disk

`%APPDATA%\TheTracker\logs` holds `history.json` (sessions), `prefs.json`,
`profile.json`, the linked accounts, and a `cache` folder. Uninstalling
leaves it in place. Settings → General can back it up to
`Documents\TheTracker` and restore it.
