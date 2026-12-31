package core

import "testing"

// itemsPayload is a running match on the given hero, carrying the items.
func itemsPayload(hero string, items jsonMap) jsonMap {
	p := payload("1", stateInProgress, 900, "radiant", "none")
	p["hero"].(jsonMap)["name"] = "npc_dota_hero_" + hero
	p["items"] = items
	return p
}

// nextItem is the item the live view names after the given payloads for a
// player on core, or "".
func nextItem(t *testing.T, gameType string, payloads ...jsonMap) string {
	t.Helper()
	a := newTestApp(t)
	for _, p := range payloads {
		a.Tracker.HandleUpdate(p)
	}
	a.Tracker.SetRole("core")
	if gameType != "" {
		a.Tracker.SetGameType(gameType)
	}
	if k := a.Live(false).NextItem; k != nil {
		return k.Item
	}
	return ""
}

func TestTheNextKeyItemCarriesItsTime(t *testing.T) {
	a := newTestApp(t)
	a.Tracker.HandleUpdate(itemsPayload("juggernaut", jsonMap{}))
	a.Tracker.SetRole("core")
	k := a.Live(false).NextItem
	if k == nil || k.Item != "bfury" || k.At != 14*60 {
		t.Fatalf("next item for Juggernaut: %+v", k)
	}
}

func TestAnOwnedItemGivesWayToTheNextOne(t *testing.T) {
	slot := func(slot, item string) jsonMap { return jsonMap{slot: jsonMap{"name": "item_" + item}} }
	none := jsonMap{"slot0": jsonMap{"name": "empty"}}
	scepter := itemsPayload("kunkka", none)
	scepter["hero"].(jsonMap)["aghanims_scepter"] = true

	for _, c := range []struct {
		name     string
		want     string
		payloads []jsonMap
	}{
		{"carried", "manta", []jsonMap{itemsPayload("antimage", slot("slot0", "bfury"))}},
		{"in the backpack", "manta", []jsonMap{itemsPayload("antimage", slot("slot7", "bfury"))}},
		{"in the stash", "manta", []jsonMap{itemsPayload("antimage", slot("stash2", "bfury"))}},
		{"skipped for a later one", "", []jsonMap{itemsPayload("antimage", slot("slot0", "manta"))}},
		{"sold again", "manta", []jsonMap{itemsPayload("antimage", slot("slot0", "bfury")), itemsPayload("antimage", none)}},
		{"upgraded before the app started", "", []jsonMap{itemsPayload("axe", slot("slot0", "overwhelming_blink"))}},
		{"scepter not owned", "ultimate_scepter", []jsonMap{itemsPayload("kunkka", none)}},
		{"scepter carried", "", []jsonMap{itemsPayload("kunkka", slot("slot0", "ultimate_scepter"))}},
		{"scepter consumed", "", []jsonMap{scepter}},
	} {
		if got := nextItem(t, "", c.payloads...); got != c.want {
			t.Errorf("%s: next item %q, want %q", c.name, got, c.want)
		}
	}
}

func TestAHeroWithoutAKeyItemShowsNothing(t *testing.T) {
	if got := nextItem(t, "", itemsPayload("crystal_maiden", jsonMap{})); got != "" {
		t.Fatalf("Crystal Maiden has no key item, got %q", got)
	}
}

func TestKeyItemsAreOnlyForNormalTimings(t *testing.T) {
	for gameType, want := range map[string]string{
		"": "bfury", "ranked": "bfury", "all_pick": "bfury", "turbo": "", "event": "", "other": "",
	} {
		if got := nextItem(t, gameType, itemsPayload("juggernaut", jsonMap{})); got != want {
			t.Errorf("game type %q: next item %q, want %q", gameType, got, want)
		}
	}
}

func TestTheKeyItemSwitchIsOnForOlderSettings(t *testing.T) {
	p, err := parsePrefs([]byte(`{"overlay":{"dota":{"runes":false}}}`))
	if err != nil || !p.Overlay.Dota.KeyItem {
		t.Fatalf("the key item should default on: %+v (%v)", p.Overlay.Dota, err)
	}
	p, _ = parsePrefs([]byte(`{"overlay":{"dota":{"keyItem":false}}}`))
	if p.Overlay.Dota.KeyItem {
		t.Fatal("switched off should stay off")
	}
}

func TestKeyItemsStopAfter25Minutes(t *testing.T) {
	at := func(clock float64) jsonMap {
		p := itemsPayload("antimage", jsonMap{})
		p["map"].(jsonMap)["clock_time"] = clock
		return p
	}
	if got := nextItem(t, "", at(24*60+59)); got != "bfury" {
		t.Errorf("at 24:59: next item %q, want the late Battle Fury", got)
	}
	if got := nextItem(t, "", at(25*60+1)); got != "" {
		t.Errorf("at 25:01: next item %q, want none", got)
	}
}

func TestKeyItemsAreOnlyForCores(t *testing.T) {
	for _, c := range []struct {
		name, position string
		lastHits       float64
		want           bool
	}{
		{"usually a core", "offlane", 12, true},
		{"usually a support", "support", 12, false},
		{"usually a support, farming as a core", "support", 30, true},
		{"usually a core, farming as a support", "offlane", 4, false},
		{"nothing says yet", "", 12, false},
	} {
		a := newTestApp(t)
		a.Store.WriteCache("od_meta", DotaMeta{Heroes: []MetaHero{{Slug: "earthshaker", Position: c.position}}})
		p := itemsPayload("earthshaker", jsonMap{})
		p["map"].(jsonMap)["clock_time"] = 301.0
		p["player"].(jsonMap)["last_hits"] = c.lastHits
		a.Tracker.HandleUpdate(p)
		if v := a.Live(false); (v.NextItem != nil) != c.want {
			t.Errorf("%s (role %+v): shown %v, want %v", c.name, *v.Role, v.NextItem != nil, c.want)
		}
	}
}
