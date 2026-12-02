--!strict
-- Shared type definitions. Requiring this module gives you the types; the value is empty.

export type PlayerData = {
	schemaVersion: number,
	coins: number,
	totalCollected: number,
	settings: {
		musicOn: boolean,
	},
}

export type CollectRequest = {
	nodeId: number,
}

export type CollectReason = "no_node" | "no_character" | "too_far" | "cooldown" | "not_loaded"

export type CollectResult = {
	ok: boolean,
	amount: number,
	reason: CollectReason?,
}

export type Stats = {
	coins: number,
	totalCollected: number,
}

-- Every service and controller follows this shape.
-- init: create instances and connect signals, never yield.
-- start: begin work, may yield.
export type Lifecycle = {
	init: (() -> ())?,
	start: (() -> ())?,
}

return {}
