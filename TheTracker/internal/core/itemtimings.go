package core

import "strings"

// The next key item: for heroes whose game hangs on one or two items, which
// one comes next and when it is normally finished.

// ItemTiming is an item and the game clock it is expected by.
type ItemTiming struct {
	Item string  `json:"item"`
	At   float64 `json:"at"` // seconds
}

// keyItemTimings holds only heroes who finish the item in most games and win
// less when it is late, each hero's items in the order they are bought.
//
// The times are the median first purchase in professional matches from
// 2 October to 31 December 2026 (patches 7.41 and 7.42), rounded to half a
// minute, from the purchase logs in OpenDota's explorer
// (api.opendota.com/api/explorer, player_matches.purchase_log). That late
// purchases win less was checked against public matches in OpenDota's
// /scenarios/itemTimings.
var keyItemTimings = map[string][]ItemTiming{
	"antimage":         {timing("bfury", 13.5), timing("manta", 20)},
	"faceless_void":    {timing("bfury", 15.5), timing("manta", 22.5)},
	"juggernaut":       {timing("bfury", 14), timing("manta", 21.5)},
	"phantom_assassin": {timing("bfury", 15.5)},
	"ursa":             {timing("bfury", 14), timing("blink", 17)},

	"abaddon":        {timing("ultimate_scepter", 18)},
	"brewmaster":     {timing("ultimate_scepter", 21)},
	"kunkka":         {timing("ultimate_scepter", 16)},
	"lone_druid":     {timing("ultimate_scepter", 21.5)},
	"phantom_lancer": {timing("manta", 16), timing("ultimate_scepter", 22)},
	"sand_king":      {timing("ultimate_scepter", 16.5)},

	"alchemist":    {timing("radiance", 14.5)},
	"life_stealer": {timing("radiance", 16)},
	"necrolyte":    {timing("radiance", 14)},

	"axe":         {timing("blink", 15.5)},
	"earthshaker": {timing("blink", 11.5)},
	"enigma":      {timing("blink", 13.5)},
	"magnataur":   {timing("blink", 13.5)},
	"mars":        {timing("blink", 14.5)},
	"slardar":     {timing("blink", 13)},

	"luna":        {timing("manta", 17.5)},
	"terrorblade": {timing("manta", 16)},
}

func timing(item string, minutes float64) ItemTiming {
	return ItemTiming{Item: item, At: minutes * 60}
}

// keyItemsUntil is the game clock, in seconds, after which key items are no
// longer shown, late or not.
const keyItemsUntil = 25 * 60.0

// normalTimings says whether items come at their usual times in a type of
// match. Dota doesn't report the type, so one not picked counts as normal.
func normalTimings(gameType string) bool {
	return gameType == "unspecified" || gameType == "ranked" || gameType == "all_pick"
}

// nextKeyItem is the hero's first key item after the last one owned, or nil:
// also for a support, and once keyItemsUntil has passed.
func nextKeyItem(m *MatchState, role *LiveRole) *ItemTiming {
	if m.HeroName == nil || !role.knownCore() || !normalTimings(m.GameType) || m.LastClockTime > keyItemsUntil {
		return nil
	}
	var next *ItemTiming
	for _, k := range keyItemTimings[heroSlug(*m.HeroName)] {
		if m.hasOwned(k.Item) {
			next = nil
		} else if next == nil {
			next = &k
		}
	}
	return next
}

// hasOwned reports whether the player has the item or had it earlier in the
// match: carried, in the stash, built into something else, or consumed.
func (m *MatchState) hasOwned(item string) bool {
	if _, carried := m.ItemTimes[item]; carried || m.stash[item] {
		return true
	}
	switch item {
	case "ultimate_scepter":
		return m.scepterUpgrade
	case "blink":
		for owned := range m.ItemTimes {
			if strings.HasSuffix(owned, "_blink") {
				return true
			}
		}
	}
	return false
}

// stashItems is what lies in the player's stash.
func stashItems(items jsonMap) map[string]bool {
	stash := map[string]bool{}
	for slot := range items {
		if name, ok := getStr(sub(items, slot), "name"); ok && strings.HasPrefix(slot, "stash") {
			stash[strings.TrimPrefix(name, "item_")] = true
		}
	}
	return stash
}
