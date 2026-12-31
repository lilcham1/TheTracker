// Settings: how the app runs, the overlay, the account, and about/updates.

const SET = {
  monitors: null,
  diag: null, diagRunning: false, backups: null, backupPath: null, restoreArmed: null,
};

// One settings page for the whole app: what applies everywhere, then a
// section for each game that is switched on.
const SETTINGS_TABS = [["general", "General"], ["network", "Connection"], ["account", "Account"], ["about", "About and updates"]];
const SETTINGS_GAME_TABS = [["dota", "Dota 2"], ["deadlock", "Deadlock"], ["cs2", "Counter-Strike 2"], ["overwatch", "Overwatch"], ["pubg", "PUBG"], ["cod", "Call of Duty"], ["valorant", "Valorant"]];
// Older links name the tab that used to hold the overlay.
const SETTINGS_ALIASES = { overlay: "dota" };

act("settings-tab", (el) => go("settings", { tab: el.dataset.tab }));

// ---------- General ----------

onChange("bg-start", async (el) => {
  const bg = await attempt(() => invoke("set_start_with_windows", { enabled: el.checked }));
  if (bg) S.boot.background = bg;
  renderBanners();
  lastHtml = null;
  rerender();
});
onChange("bg-tray", async (el) => {
  const bg = await attempt(() => invoke("set_close_to_tray", { enabled: el.checked }));
  if (bg) S.boot.background = bg;
  lastHtml = null;
  rerender();
});
onChange("bg-notify", async (el) => {
  const bg = await attempt(() => invoke("set_notify", { enabled: el.checked }));
  if (bg) S.boot.background = bg;
  lastHtml = null;
  rerender();
});
act("notify-test", () => attempt(() => invoke("test_notify"), "Sent. If nothing appeared, Windows notifications or Do not disturb may be blocking it."));
onChange("game-toggle", async (el) => {
  const next = { ...S.boot.prefs.games, [el.dataset.game]: el.checked };
  try {
    S.boot.prefs = await invoke("save_games", next);
    S.boot.gsi = await invoke("gsi_status");
  } catch (e) {
    toast(e.message, "err");
  }
  renderNav();
  renderBanners();
  lastHtml = null;
  rerender();
});
act("backup", async () => {
  const out = await attempt(() => invoke("backup"), "Backup saved.");
  if (out) {
    SET.backupPath = out.path;
    SET.backups = await invoke("list_backups").catch(() => SET.backups);
    rerender();
  }
});
act("restore", async (el) => {
  const path = el.dataset.path;
  if (SET.restoreArmed !== path) {
    SET.restoreArmed = path;
    return rerender();
  }
  const out = await attempt(() => invoke("restore", { path }));
  SET.restoreArmed = null;
  if (out) {
    toast("Restored. Your current data was backed up first, in the data folder.");
    S.boot = await invoke("boot");
    for (const r of Object.values(RES)) r.clear();
    await loadHistory();
  }
  rerender();
});
act("quit", () => invoke("quit"));

function generalHtml() {
  const bg = S.boot.background;
  const backups = SET.backups || [];
  const name = (p) => p.split(/[\\/]/).pop().replace("TheTracker-backup_", "").replace(".zip", "").replace("_", " at ").replace(/(\d{2})(\d{2})(\d{2})$/, "$1:$2");
  const g = S.boot.prefs.games;
  const gameRow = (key, label, note) => `<label class="switch"><input type="checkbox" data-change="game-toggle" data-game="${key}" ${g[key] ? "checked" : ""} /><span>${label} <span class="muted">${note}</span></span></label>`;
  return `<section class="set">
      <h3>Games</h3>
      <p class="muted">Switch off a game you don't play and its pages disappear. With Dota 2 or CS2 off, TheTracker also stops listening for that game and takes its small config file back out of the game's folder.</p>
      ${gameRow("dota", "Dota 2", "live tracking, overlay, match history")}
      ${gameRow("deadlock", "Deadlock", "match history and meta")}
      ${gameRow("cs2", "Counter-Strike 2", "live tracking of your own matches")}
      ${gameRow("overwatch", "Overwatch", "career stats and progress from your public profile")}
      ${gameRow("pubg", "PUBG", "matches, placements and season stats from PUBG's official API")}
      ${gameRow("valorant", "Valorant", "matches with full scoreboards, rank and reviews through HenrikDev's API")}
      ${gameRow("cod", "Call of Duty", "Black Ops 7, Warzone and MW4: your logged matches, play time and pro settings")}
    </section>
    <section class="set">
      <h3>Running in the background</h3>
      <p class="muted">TheTracker records a match only while it's running. If it's closed when you play, that game never reaches your Sessions.</p>
      <label class="switch"><input type="checkbox" data-change="track-toggle" ${!S.live || S.live.trackingEnabled !== false ? "checked" : ""} /><span>Record my matches <span class="muted">(switch off to play without saving anything)</span></span></label>
      <label class="switch"><input type="checkbox" data-change="bg-start" ${bg.startWithWindows ? "checked" : ""} /><span>Start with Windows <span class="muted">(opens in the tray, not on screen)</span></span></label>
      <label class="switch"><input type="checkbox" data-change="bg-tray" ${bg.closeToTray ? "checked" : ""} ${bg.trayAvailable ? "" : "disabled"} /><span>Keep running in the tray when I close the window</span></label>
      <label class="switch"><input type="checkbox" data-change="bg-notify" ${bg.notify ? "checked" : ""} /><span>Tell me when a match has been saved <span class="muted">(a Windows notification, for Dota 2 and CS2; for Call of Duty, a reminder to log your matches)</span></span></label>
      <p class="hint"><button class="link" data-act="notify-test" type="button">Show a test notification</button></p>
      ${bg.trayAvailable
        ? `<p class="hint">To quit completely, right-click the TheTracker icon in the tray and choose Quit, or <button class="link" data-act="quit" type="button">quit now</button>.</p>`
        : `<div class="note warn">The tray icon couldn't be created on this PC, so closing the window quits the app.</div>`}
    </section>
    <section class="set">
      <h3>Your data</h3>
      <p class="muted">Everything is stored on this PC, in <code>${esc(S.boot.dataDir)}</code>. <button class="link" data-act="reveal" data-path="${esc(S.boot.dataDir + "\\history.json")}" type="button">Show the folder</button></p>
      <div class="row wrap"><button class="btn" data-act="backup" type="button">Back up now</button>
        <span class="muted">Saves your sessions, settings, builds and linked accounts as one file in ${esc(S.boot.exportDir)}.</span></div>
      ${SET.backupPath ? `<div class="note">Saved to ${esc(SET.backupPath)} <button class="link" data-act="reveal" data-path="${esc(SET.backupPath)}" type="button">Show in folder</button></div>` : ""}
      ${backups.length ? `<h4>Restore a backup</h4><div class="lines">${backups.map((p) => `<div class="line static"><span class="grow">Backup from ${esc(name(p))}</span>
          <button class="link ${SET.restoreArmed === p ? "danger" : ""}" data-act="restore" data-path="${esc(p)}" type="button">${SET.restoreArmed === p ? "Press again to replace your current data" : "Restore"}</button></div>`).join("")}</div>
          <p class="hint">Restoring replaces your current sessions and settings with the backup's. What you have now is saved first, so it can be undone.</p>` : ""}
    </section>`;
}

// ---------- Overlay ----------

async function saveOverlay(patch) {
  const next = { ...S.boot.prefs.overlay, ...patch, dota: { ...S.boot.prefs.overlay.dota, ...(patch.dota || {}) } };
  const prefs = await attempt(() => invoke("save_overlay_settings", next));
  if (prefs) S.boot.prefs = prefs;
  rerender();
  // The preview reads the saved settings itself; ask it to look again now.
  const preview = document.getElementById("ovPreview");
  try {
    if (preview && preview.contentWindow && preview.contentWindow.loadSettings) preview.contentWindow.loadSettings();
  } catch (_) {
    /* the preview catches up on its own */
  }
}

onChange("ov-range", (el) => {
  // The label follows the slider as it moves; the save happens on release.
  const out = document.getElementById(el.id + "Val");
  if (out) out.textContent = el.dataset.unit === "%" ? `${Math.round(el.value * 100)}%` : el.dataset.unit === "px" ? `${el.value} px` : `${el.value} s`;
});
onChange("ov-save", (el) => saveOverlay({ [el.dataset.key]: el.type === "checkbox" ? el.checked : el.type === "range" ? Number(el.value) : el.value }));
// Turning on any rune also turns on the old all-runes switch, which older
// settings files may have off.
onChange("ov-panel", (el) => saveOverlay({ dota: { [el.dataset.key]: el.checked, ...(el.checked && ["bounty", "water", "power", "wisdom"].includes(el.dataset.key) ? { runes: true } : {}) } }));
onChange("ov-until", (el) => saveOverlay({ dota: { roleMode: "fixed", until: { ...(S.boot.prefs.overlay.dota.until || {}), [el.dataset.key]: Number(el.value) } } }));
// The same presets are in prefs.go and overlay.js.
const OV_PRESETS = {
  core: { stack: 10, bounty: 12, lotus: 15, power: 0, wisdom: 0 },
  support: { stack: 20, bounty: 20, lotus: 20, power: 0, wisdom: 0 },
  all: { stack: 0, bounty: 0, lotus: 0, power: 0, wisdom: 0 },
};
act("ov-role-auto", () => saveOverlay({ dota: { roleMode: "auto" } }));
act("ov-preset", (el) => saveOverlay({ dota: { roleMode: "fixed", until: { ...OV_PRESETS[el.dataset.preset] }, runes: true, bounty: true, water: true, power: true, wisdom: true, lotus: true, stacks: true, lotusLate: true } }));
act("ov-corner", (el) => saveOverlay({ corner: el.dataset.corner }));
onChange("track-toggle", async (el) => {
  const live = await attempt(() => invoke("set_tracking", { enabled: el.checked }));
  if (live) applyLive(live);
});
act("ov-test", async () => {
  if (await attempt(() => invoke("sim_start", { seconds: 90 }))) {
    await attempt(() => invoke("overlay_show"));
    S.overlayVisible = true;
    paintTop();
    toast("Test match running for 90 seconds: camp pull at 3:45, runes at 3:55. If Dota is open, the overlay shows once you switch to it.");
    pollLive();
  }
});

const OV_UNTIL = [[10, "until 10:00"], [12, "until 12:00"], [15, "until 15:00"], [20, "until 20:00"], [30, "until 30:00"], [0, "whole game"]];

/// One reminder: its switch, and how long into the game it runs.
function ovRow(o, key, untilKey, label, note) {
  const d = o.dota, rune = ["bounty", "water", "power", "wisdom"].includes(key);
  const on = rune ? d.runes !== false && d[key] !== false : !!d[key];
  const until = untilKey ? ((d.until || {})[untilKey] ?? 0) : null;
  // Following the role, the windows come from the role's preset each match.
  if (d.roleMode === "auto") untilKey = null;
  return `<div class="ov-row"><label class="switch"><input type="checkbox" data-change="ov-panel" data-key="${key}" ${on ? "checked" : ""} /><span>${label} <span class="muted">(${note})</span></span></label>
    ${untilKey ? `<select class="input" id="ovUntil_${untilKey}" data-change="ov-until" data-key="${untilKey}" ${on ? "" : "disabled"}>${OV_UNTIL.map(([v, l]) => `<option value="${v}" ${v === until ? "selected" : ""}>${l}</option>`).join("")}</select>` : ""}</div>`;
}

/// Which preset the windows match, if any.
function ovPresetOf(d) {
  const u = d.until || {};
  return Object.keys(OV_PRESETS).find((k) => Object.entries(OV_PRESETS[k]).every(([kind, v]) => (u[kind] ?? 0) === v)) || null;
}

function monitorLabel(m, i) {
  return `Display ${i + 1} (${m.width} × ${m.height})${m.primary ? ", main" : ""}`;
}

function overlayHtml() {
  const o = S.boot.prefs.overlay;
  const monitors = SET.monitors || [];
  const corners = [["top-left", "Top left"], ["top-right", "Top right"], ["bottom-left", "Bottom left"], ["bottom-right", "Bottom right"]];
  const sim = S.live && S.live.simulating;
  return `<section class="set">
      <h3>In-game overlay</h3>
      <p class="muted">Counts down to runes, lotuses and the camp pull from the game clock, and shows nothing the rest of the time. Dota must run in borderless or windowed mode for it to show on top.</p>
      <label class="switch"><input type="checkbox" data-change="ov-save" data-key="auto" ${o.auto ? "checked" : ""} /><span>Show it when a match starts and hide it when the match ends</span></label>
      <label class="switch"><input type="checkbox" data-change="ov-save" data-key="clickThrough" ${o.clickThrough ? "checked" : ""} /><span>Let clicks pass through it to the game <span class="muted">(recommended)</span></span></label>
      <div class="row wrap"><button class="btn" data-act="${sim ? "sim-stop" : "ov-test"}" type="button">${sim ? "Stop the test match" : "Test it now"}</button>
        <span class="muted">Runs a short fake match so you can see the reminders and check the position. Nothing is saved.</span></div>
    </section>
    <section class="set">
      <h3>Reminders</h3>
      <p class="muted">Each reminder stops when it stops mattering, and that depends on your role.</p>
      <div class="chips"><button class="chip ${o.dota.roleMode === "auto" ? "on" : ""}" data-act="ov-role-auto" type="button">My role, each match</button>
        ${[["core", "Always core"], ["support", "Always support"], ["all", "Everything, whole game"]].map(([k, l]) => `<button class="chip ${o.dota.roleMode !== "auto" && ovPresetOf(o.dota) === k ? "on" : ""}" data-act="ov-preset" data-preset="${k}" type="button">${l}</button>`).join("")}</div>
      ${o.dota.roleMode === "auto"
        ? `<p class="hint">Dota doesn't tell apps your role, so TheTracker works it out: from your last hits at 5:00 and 10:00, wards bought in the first minutes, your past games on the hero, and the hero's usual position. As a core the pull stops at 10:00, bounties at 12:00 and the lotus at 15:00; as a support all three run to 20:00. You can change it during a match on Overview.</p>`
        : `<p class="hint">Pick a preset, then change any row.</p>`}
      <div class="ov-rows">
        ${ovRow(o, "stacks", "stack", "Camp pull", "counts down from :45 to the :52 pull")}
        ${ovRow(o, "bounty", "bounty", "Bounty runes", "every 4 min")}
        ${ovRow(o, "lotus", "lotus", "Healing lotus", "every 3 min from 3:00")}
        <label class="switch ov-sub"><input type="checkbox" data-change="ov-panel" data-key="lotusLate" ${o.dota.lotusLate !== false ? "checked" : ""} /><span>Lotus again from 35:00 <span class="muted">(Great and Greater Lotus)</span></span></label>
        ${ovRow(o, "power", "power", "Power rune", "every 2 min from 6:00")}
        ${ovRow(o, "wisdom", "wisdom", "Wisdom shrines", "every 7 min")}
        ${ovRow(o, "water", null, "Water runes", "at 2:00 and 4:00 only")}
        ${ovRow(o, "keyItem", null, "Next key item", "Battle Fury, Aghanim's Scepter and the like, on heroes that need them on time, when you play core")}
      </div>
      <label class="field"><span>Warn me <b id="ovLeadVal">${o.leadSeconds} s</b> before runes and lotuses</span>
        <input type="range" id="ovLead" min="3" max="30" step="1" value="${o.leadSeconds}" data-input="ov-range" data-unit="s" data-change="ov-save" data-key="leadSeconds" /></label>
      <p class="hint">Since patch 7.41 a shrine or lotus pool fills more slowly while an enemy stands in it, so those can come a little later than shown. In Turbo the lotus is taken as twice as fast.</p>
      <p class="hint">Key item times are the usual ones in professional matches, from OpenDota. The item's picture shows with its time inside, turns red once the time has passed and goes when you own the item, or at 25:00. It's hidden when TheTracker reads your role as support or can't tell yet. With "My role, each match" on, you can correct the role on Overview. Dota doesn't say when a match is Turbo: pick the match type on Overview and the item is hidden there.</p>
    </section>
    <section class="set">
      <h3>Look</h3>
      <div class="ov-look">
        <div class="ov-look-opts">
          <label class="switch"><input type="checkbox" data-change="ov-save" data-key="compact" ${o.compact ? "checked" : ""} /><span>Compact <span class="muted">(icon and seconds only)</span></span></label>
          <label class="switch"><input type="checkbox" data-change="ov-save" data-key="nextUp" ${o.nextUp ? "checked" : ""} /><span>Show what's next <span class="muted">(one quiet line with the next two events)</span></span></label>
          <label class="switch"><input type="checkbox" data-change="ov-save" data-key="flash" ${o.flash !== false ? "checked" : ""} /><span>Flash reminders as their time comes <span class="muted">(on the "next up" line from 20 seconds out, then the countdown ring)</span></span></label>
        </div>
        <div class="ov-preview"><span class="muted">Preview</span><iframe id="ovPreview" src="overlay.html?preview" title="Overlay preview" tabindex="-1"></iframe></div>
      </div>
    </section>
    <section class="set">
      <h3>Position and size</h3>
      <div class="field"><span>Corner</span><div class="corner-grid">${corners.map(([k, l]) => `<button class="chip ${o.corner === k ? "on" : ""}" data-act="ov-corner" data-corner="${k}" type="button">${l}</button>`).join("")}</div></div>
      <label class="field"><span>When Dota isn't open, show it on <span class="muted">(with Dota open it sits on the game's window, and only while the game is in front)</span></span><select class="input" data-change="ov-save" data-key="monitor">
        <option value="" ${o.monitor ? "" : "selected"}>The one TheTracker's window is on</option>
        ${monitors.map((m, i) => `<option value="${esc(m.name)}" ${o.monitor === m.name ? "selected" : ""}>${esc(monitorLabel(m, i))}</option>`).join("")}</select></label>
      <label class="field"><span>${/^bottom/.test(o.corner) ? "Raise it by" : "Lower it by"} <b id="ovOffsetVal">${o.offsetY || 0} px</b> <span class="muted">to clear the game's own buttons in that corner</span></span>
        <input type="range" id="ovOffset" min="0" max="600" step="10" value="${o.offsetY || 0}" data-input="ov-range" data-unit="px" data-change="ov-save" data-key="offsetY" /></label>
      <label class="field"><span>Size <b id="ovScaleVal">${Math.round(o.scale * 100)}%</b></span>
        <input type="range" id="ovScale" min="0.75" max="1.5" step="0.05" value="${o.scale}" data-input="ov-range" data-unit="%" data-change="ov-save" data-key="scale" /></label>
      <label class="field"><span>Opacity <b id="ovOpacityVal">${Math.round(o.opacity * 100)}%</b></span>
        <input type="range" id="ovOpacity" min="0.25" max="1" step="0.05" value="${o.opacity}" data-input="ov-range" data-unit="%" data-change="ov-save" data-key="opacity" /></label>
    </section>`;
}

// ---------- Account ----------

act("sign-out", async () => {
  const auth = await attempt(() => invoke("sign_out"), "Signed out. Your recorded sessions and settings stay on this PC.");
  if (!auth) return;
  S.boot = await invoke("boot");
  for (const r of Object.values(RES)) r.clear();
  pollSlow();
  rerender();
});
act("sync-all", async () => {
  const out = await attempt(() => invoke("sync_all"));
  if (out) toast(out.queued ? `Syncing ${out.queued} sessions…` : "Nothing to sync yet.");
  pollSlow();
});
act("cloud-delete", async (el) => {
  if (el.dataset.confirm !== "yes") {
    el.dataset.confirm = "yes";
    el.textContent = "Press again to delete everything you've published";
    return;
  }
  const out = await attempt(() => invoke("delete_cloud_data"));
  if (out) toast(`Deleted ${out.deleted} published sessions. Your local copies are untouched.`);
  rerender();
});
act("ow-unlink", async () => {
  const link = await attempt(() => invoke("ow_unlink"), "Overwatch profile disconnected.");
  if (link) {
    S.boot.overwatchLink = link;
    owOverview.clear();
  }
  rerender();
});

function accountHtml() {
  const auth = S.boot.auth, sync = S.sync || {}, id = auth.steam;
  const legacy = S.boot.dotaLink.accountId || S.boot.deadlockLink.accountId;
  const ow = S.boot.overwatchLink;
  const games = S.boot.prefs.games;

  let main;
  if (id) {
    const board = auth.signedIn
      ? `<p class="muted">${sync.pending ? `Publishing ${sync.pending} sessions…` : sync.lastError ? `<span class="loss">The last sync failed: ${esc(sync.lastError)}</span>` : sync.lastSync ? `Your recorded sessions are published to the shared leaderboard. Last synced at ${esc(sync.lastSync)}.` : "Your recorded sessions are published to the shared leaderboard as they finish."}</p>`
      : `<div class="note warn">${esc(auth.lastError || "The shared leaderboard isn't connected.")} <button class="link" data-act="steam-login" type="button">Try signing in again</button></div>`;
    main = `<div class="account-card">${imgHtml(id.avatar, "avatar large")}
        <div class="grow"><h2 class="display">${esc(id.name)}</h2>
          <p class="muted">Signed in with Steam${S.boot.profile.rank ? `, ${esc(S.boot.profile.rank)}` : ""}. Steam account ${id.accountId}.</p></div>
        <button class="btn ghost" data-act="sign-out" type="button">Sign out</button></div>
      ${board}
      ${auth.signedIn ? `<div class="row wrap"><button class="btn ghost" data-act="sync-all" type="button">Sync everything now</button><span class="grow"></span>
        <button class="link danger" data-act="cloud-delete" type="button">Delete what I've published</button></div>` : ""}`;
  } else {
    main = `<p class="muted">${legacy
        ? `This PC is still using the Steam account that was connected before sign-in existed (${esc(S.boot.dotaLink.personaname || S.boot.deadlockLink.personaname || "account")}). Your pages keep working. Sign in to confirm it's yours and to put your games on the shared leaderboard.`
        : "Sign in once and everything is set up: Dota 2 and Deadlock read your matches, and your name goes on the leaderboard. Steam's own login page opens in your browser, so TheTracker never sees your password."}</p>
      ${LOGIN.pending
        ? `<div class="row"><div class="spinner" aria-hidden="true"></div><span>Waiting for you to finish signing in on Steam's page in your browser…</span></div>
           <div class="row"><button class="btn ghost" data-act="steam-login-cancel" type="button">Cancel</button><button class="link" data-act="steam-login" type="button">Open the page again</button></div>`
        : `<button class="btn steam" data-act="steam-login" type="button">Sign in with Steam</button>`}
      ${LOGIN.error ? `<div class="note err">${esc(LOGIN.error)}</div>` : ""}
      ${auth.email ? `<p class="hint">An older email account (${esc(auth.email)}) is still connected for the leaderboard. Signing in with Steam replaces it.</p>` : ""}
      ${legacy ? `<button class="link danger" data-act="sign-out" type="button">Disconnect this account</button>` : ""}`;
  }

  return `<section class="set"><h3>Your account</h3>${main}</section>
    <section class="set"><h3>What signing in does</h3>
      <p class="muted">It proves which Steam account is yours, nothing more. TheTracker gets your public Steam ID from Steam and reads your public match data with it. It cannot post, trade, or see anything private, and it stores no Steam password or key.</p></section>`;
}

// ---------- Each game ----------

async function saveCoach(patch) {
  const next = { ...(S.boot.prefs.coach || {}), ...patch };
  const prefs = await attempt(() => invoke("save_coach", next));
  if (prefs) S.boot.prefs = prefs;
  rerender();
}
act("coach-set", (el) => saveCoach({ [el.dataset.key]: el.dataset.value }));
onChange("coach-check", (el) => saveCoach({ goalCheck: el.checked }));
onChange("coach-ai", (el) => saveCoach({ aiOff: !el.checked }));

/// The analyzer's goals for a game: where they come from and how high.
function coachHtml(game) {
  const c = S.boot.prefs.coach || {};
  const levelKey = game === "dota" ? "dotaLevel" : "deadlockLevel";
  const level = c[levelKey] || "push";
  const chip = (key, value, label, on) => `<button class="chip ${on ? "on" : ""}" data-act="coach-set" data-key="${key}" data-value="${value}" type="button">${label}</button>`;
  const levels = [["steady", "Steady", "top 50%"], ["push", "Push", "top 30%"], ["pro", "Pro", "top 20%"]]
    .map(([v, l, d]) => chip(levelKey, v, `${l} <span class="muted">${d}</span>`, level === v)).join("");
  if (game === "dota") {
    const own = c.dotaMode === "own";
    return `<section class="set"><h3>Goals</h3>
      <p class="muted">Each match gets goals for your role and hero: last hits and net worth at 10 and 20 minutes, when your key items should be done, assists for supports, and how few deaths. They come from how the better players on that hero do (OpenDota's public hero benchmarks), and are checked live on Overview, on the overlay at 10:00 and 20:00, and in Review.</p>
      <div class="chips">${chip("dotaMode", "role", "For my role and hero", !own)}${chip("dotaMode", "own", "My own goals", own)}</div>
      ${own ? `<p class="hint">Your own goals (last hits at 10:00, deaths, GPM) are set on the Sessions page.</p>` : `<div class="field"><span>How high</span><div class="chips">${levels}</div></div>
      <label class="switch"><input type="checkbox" data-change="coach-check" ${c.goalCheck !== false ? "checked" : ""} /><span>Goal check on the overlay at 10:00 and 20:00 <span class="muted">(a few seconds: your last hits and net worth against the goal)</span></span></label>`}
      ${S.boot.coach ? `<label class="switch"><input type="checkbox" data-change="coach-ai" ${c.aiOff ? "" : "checked"} /><span>AI coach on Review <span class="muted">(Claude Sonnet 5.5 writes up each reviewed match from the facts above, through your Claude Code and Claude plan)</span></span></label>` : ""}
    </section>`;
  }
  return `<section class="set"><h3>Goals</h3>
      <p class="muted">Each reviewed match is checked against goals from your own best recent games: souls a minute, deaths, last hits in lane by 10:00, and when you first afford a 3,200- and a 6,400-soul item.</p>
      <div class="field"><span>How high</span><div class="chips">${levels.replaceAll("of players", "")}</div></div>
    </section>`;
}

function dotaSettingsHtml() {
  return `<section class="set"><h3>Live tracking</h3>
      <p class="muted">Dota sends your own match state to TheTracker while you play: that's what records your sessions, drives the overlay and explains your deaths.</p>
      ${typeof liveSetupHtml === "function" ? liveSetupHtml() : ""}
    </section>
    ${coachHtml("dota")}
    ${overlayHtml()}
    ${presetsHtml("dota")}`;
}

function deadlockSettingsHtml() {
  const link = S.boot.deadlockLink || {};
  return `<section class="set"><h3>Your Deadlock account</h3>
      <div class="lines"><div class="line static"><span class="grow"><b>${link.accountId ? esc(link.personaname || "Steam account " + link.accountId) : "Not connected"}</b>
        <span class="muted"> ${link.accountId ? "matches read from the public Deadlock API" : "sign in with Steam under Account"}</span></span>
        ${link.accountId ? "" : `<button class="link" data-act="settings-tab" data-tab="account" type="button">Account</button>`}</div></div>
    </section>
    ${coachHtml("deadlock")}
    ${presetsHtml("deadlock")}
    <section class="set"><h3>What works for Deadlock</h3>
      <p class="muted">Deadlock has no live feed apps can read, so there's no in-game overlay or live tracking for it. Match history, the Review tab, hero stats and the live streamers page all come from the public Deadlock API after or outside your games. The connection check and Game mode work while Deadlock is open (Connection tab).</p>
      <div class="row wrap"><button class="btn ghost" data-act="go" data-view="dl-review" type="button">Open Review</button>
        <button class="btn ghost" data-act="go" data-view="dl-live" type="button">Streamers you linked</button></div>
    </section>`;
}

function cs2SettingsHtml() {
  return `<section class="set"><h3>Live tracking</h3>
      ${typeof csSetupHtml === "function" && typeof CS !== "undefined" && CS.status ? csSetupHtml() : `<p class="muted">Checking CS2…</p>`}
    </section>
    ${presetsHtml("cs2")}`;
}

function overwatchSettingsHtml() {
  const ow = S.boot.overwatchLink || {};
  return `<section class="set"><h3>Overwatch profile</h3>
      <p class="muted">Overwatch runs on Battle.net, not Steam, so its profile is connected separately. Your profile must be public for career stats.</p>
      <div class="lines"><div class="line static">${imgHtml(ow.avatar, "avatar small")}<span class="grow"><b>${ow.playerId ? esc(ow.name) : "Not connected"}</b></span>
        ${ow.playerId ? `<button class="link" data-act="ow-unlink" type="button">Disconnect</button>` : `<button class="link" data-act="go" data-view="ow-overview" type="button">Connect</button>`}</div></div>
    </section>`;
}

// ---------- About ----------

act("update-check", () => checkForUpdate(false));
act("diag-run", async () => {
  SET.diagRunning = true;
  rerender();
  try {
    SET.diag = await invoke("run_diagnostics");
  } catch (e) {
    toast(e.message, "err");
  }
  SET.diagRunning = false;
  rerender();
});

function aboutHtml() {
  const u = S.update;
  let status = `<p class="muted">Checking for updates…</p>`;
  if (S.updateError) status = `<div class="note warn">${esc(S.updateError)}</div>`;
  else if (u && u.available) {
    status = `<div class="note"><b>Version ${esc(u.version)} is available.</b>${u.notes ? `<p class="pre">${esc(u.notes)}</p>` : ""}
      <button class="btn" data-act="install-update" type="button" ${S.updating ? "disabled" : ""}>${S.updating ? "Downloading…" : "Update and restart"}</button>
      <p class="hint">The app closes, updates and reopens. Don't do it mid-match: the game in progress wouldn't be recorded.</p></div>`;
  } else if (u) status = `<p class="muted">You're on the latest version.</p>`;

  return `<section class="set">
      <h3>TheTracker ${esc(S.boot.version)}</h3>
      ${status}
      <div class="row"><button class="btn ghost" data-act="update-check" type="button">Check for updates</button>
        <button class="link" data-act="open-url" data-url="https://github.com/lilcham1/TheTracker/releases" type="button">Release notes</button></div>
    </section>
    <section class="set">
      <h3>Is everything working?</h3>
      <p class="muted">Checks each thing the app depends on and says which are fine.</p>
      <button class="btn ghost" data-act="diag-run" type="button" ${SET.diagRunning ? "disabled" : ""}>${SET.diagRunning ? "Checking…" : "Run the check"}</button>
      ${SET.diag ? `<div class="checks">${SET.diag.map((c) => setupRow(c.ok, esc(c.name), esc(c.detail) + (known(c.latencyMs) && c.ok ? ` <span class="muted">(${c.latencyMs} ms)</span>` : ""))).join("")}</div>` : ""}
    </section>
    <section class="set">
      <h3>Where the data comes from</h3>
      <p class="muted">Live Dota tracking uses Valve's own Game State Integration, which Dota sends to this PC only. Dota match history comes from the public OpenDota API. Deadlock comes from the community-run Deadlock API. TheTracker never reads either game's memory, and never shows anything about another player that the game doesn't already show you.</p>
    </section>`;
}

/// The settings tab to show: older names mapped, a switched-off game's
/// section falling back to General.
function settingsTab() {
  let tab = S.params.tab || "general";
  tab = SETTINGS_ALIASES[tab] || tab;
  if (SETTINGS_GAME_TABS.some(([k]) => k === tab) && !S.boot.prefs.games[tab]) tab = "general";
  return tab;
}

view("settings", {
  game: null, title: "Settings", live: true,
  // Only the test-match button follows the live data.
  liveKey: (live) => !!live.simulating,
  sub: () => "",
  load() {
    const tab = settingsTab();
    if (tab === "dota" && typeof refreshGsi === "function") refreshGsi();
    if (tab === "dota" && !SET.monitors) invoke("list_monitors").then((m) => { SET.monitors = m; rerender(); }).catch(() => {});
    if (tab === "general") invoke("list_backups").then((b) => { SET.backups = b; rerender(); }).catch(() => {});
    if (tab === "about" && (!S.updateChecked || Date.now() - S.updateChecked > 60000)) checkForUpdate(true);
    if (tab === "account") pollSlow();
    if (tab === "network") {
      pollNet();
      loadGameMode();
    }
    return invoke("background_settings").then((bg) => { S.boot.background = bg; rerender(); }).catch(() => {});
  },
  render() {
    const tab = settingsTab();
    const body = {
      general: generalHtml, network: networkHtml, account: accountHtml, about: aboutHtml,
      dota: dotaSettingsHtml, deadlock: deadlockSettingsHtml, cs2: cs2SettingsHtml, overwatch: overwatchSettingsHtml, pubg: pgSettingsHtml, cod: codSettingsHtml, valorant: valSettingsHtml,
    }[tab] || generalHtml;
    const tabBtn = ([k, l]) => `<button class="tab ${tab === k ? "on" : ""}" data-act="settings-tab" data-tab="${k}" role="tab" aria-selected="${tab === k}" type="button">${l}</button>`;
    const games = SETTINGS_GAME_TABS.filter(([k]) => S.boot.prefs.games[k]);
    return `<div class="set-nav">
        <div class="tabs set-group" role="tablist"><span class="set-label">App</span>${SETTINGS_TABS.map(tabBtn).join("")}</div>
        ${games.length ? `<div class="tabs set-group" role="tablist"><span class="set-label">Games</span>${games.map(tabBtn).join("")}</div>` : ""}
      </div>
      <div class="settings">${body()}</div>`;
  },
});
