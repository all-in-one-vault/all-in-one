--!strict
-- The ONLY place remotes are declared. Server and client both require this.
local Net = require(script.Parent.Net)
local Guard = require(script.Parent.Net.Guard)
local Types = require(script.Parent.Types)
local CoinConfig = require(script.Parent.Config.Coins)

return {
	-- client -> server: "collect this orb"
	CollectCoin = Net.defineEvent(
		"CollectCoin",
		Guard.shape({ nodeId = Guard.int(1, CoinConfig.NODE_COUNT) }) :: Net.Validator<Types.CollectRequest>,
		{ capacity = 6, perSecond = 3 }
	),

	-- server -> client: result for toasts
	CollectResult = Net.defineEvent("CollectResult", Guard.unchecked :: Net.Validator<Types.CollectResult>),

	-- client -> server request/response
	GetStats = Net.defineFunction(
		"GetStats",
		Guard.none,
		{ capacity = 3, perSecond = 0.5 },
		{ coins = 0, totalCollected = 0 } :: Types.Stats
	),
}
