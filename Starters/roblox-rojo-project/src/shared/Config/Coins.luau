--!strict
-- Public tuning values. Safe for the client to read; the server is still the authority.
return table.freeze({
	NODE_COUNT = 8,
	NODE_RING_RADIUS = 40, -- studs from the world origin
	NODE_BASE_REWARD = 5,
	COLLECT_RANGE = 12, -- studs; server checks this, client only uses it for hints
	NODE_COOLDOWN = 3, -- seconds, per player per node
})
