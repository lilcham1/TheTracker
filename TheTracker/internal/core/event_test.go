package core

import (
	"testing"
	"time"
)

// Valve's event modes (game mode 19, like Dark Carnival's Midway of Madness
// co-op) are their own type: never mixed into normal matches.
func TestEventMatches(t *testing.T) {
	if Classify(19, 12) != "event" || !IsGameType("event") || GameTypeLabel("event") != "Event" || GameModeKey(19) != "event" {
		t.Fatal("game mode 19 is an event")
	}
	for _, c := range []struct {
		m    jsonMap
		want bool
	}{
		{jsonMap{"name": "start", "customgamename": ""}, false},
		{jsonMap{"name": "hero_demo_main"}, false},
		{jsonMap{}, false},
		{jsonMap{"name": "start", "customgamename": "dark_carnival"}, true},
		{jsonMap{"name": "midway_of_madness"}, true},
	} {
		if got, _ := eventMap(c.m); got != c.want {
			t.Errorf("%v: event %v", c.m, got)
		}
	}

	// Matches filed as "other" before Event existed are relabelled once;
	// a real "other" match and anything else stay as they are.
	d, f, store := newTestDota(t, map[string]any{
		"/players/42/matches": []any{
			map[string]any{"match_id": 701, "game_mode": 19, "lobby_type": 12},
			map[string]any{"match_id": 702, "game_mode": 18, "lobby_type": 0},
			map[string]any{"match_id": 703, "game_mode": 19, "lobby_type": 12},
		},
	})
	linked(store, "dota", 42)
	weekAgo := time.Now().Add(-7 * 24 * time.Hour).UTC().Format(time.RFC3339)
	store.SaveHistory([]MatchSummary{
		{MatchID: "701", Date: weekAgo, GameType: "other"},
		{MatchID: "702", Date: weekAgo, GameType: "other"},
		{MatchID: "703", Date: weekAgo, GameType: "ranked"},
	})
	resolved, err := d.BackfillGameTypes()
	if err != nil || len(resolved) != 1 || resolved[0].MatchID != "701" {
		t.Fatalf("relabelled: %v %+v", err, resolved)
	}
	h := store.History()
	if h[0].GameType != "event" || h[1].GameType != "other" || h[2].GameType != "ranked" {
		t.Fatalf("history: %s %s %s", h[0].GameType, h[1].GameType, h[2].GameType)
	}
	// Once only: the old "other" matches aren't asked about again.
	asked := len(f.queries)
	if _, err := d.BackfillGameTypes(); err != nil || len(f.queries) != asked {
		t.Fatal("the recheck ran twice")
	}
}

// Live, an event match is known from its map, so the overlay stays shut.
func TestEventMatchLive(t *testing.T) {
	a := newTestApp(t)
	a.Tracker.HandleUpdate(jsonMap{
		"map":    jsonMap{"matchid": "9", "clock_time": 60.0, "game_state": stateInProgress, "name": "start", "customgamename": "dark_carnival"},
		"player": jsonMap{"activity": "playing"},
		"hero":   jsonMap{"name": "npc_dota_hero_kez", "alive": true},
	})
	if !a.Tracker.IsLive() || a.Tracker.LiveGameType() != "event" {
		t.Fatalf("live %v type %q", a.Tracker.IsLive(), a.Tracker.LiveGameType())
	}
	a.Tracker.HandleUpdate(jsonMap{
		"map":    jsonMap{"matchid": "10", "clock_time": 60.0, "game_state": stateInProgress, "name": "start"},
		"player": jsonMap{"activity": "playing"},
		"hero":   jsonMap{"name": "npc_dota_hero_kez", "alive": true},
	})
	if a.Tracker.LiveGameType() == "event" {
		t.Fatal("a normal match isn't an event")
	}
}
