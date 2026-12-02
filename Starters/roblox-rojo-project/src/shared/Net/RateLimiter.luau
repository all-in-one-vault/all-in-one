--!strict
-- Token bucket per player. capacity = burst size, perSecond = refill rate.
local Players = game:GetService("Players")

export type Config = {
	capacity: number,
	perSecond: number,
}

type Bucket = {
	tokens: number,
	last: number,
}

local RateLimiter = {}

-- Returns allow(player) -> boolean. Buckets are dropped when the player leaves.
function RateLimiter.new(config: Config): (player: Player) -> boolean
	local buckets: { [Player]: Bucket } = {}

	Players.PlayerRemoving:Connect(function(player: Player)
		buckets[player] = nil
	end)

	return function(player: Player): boolean
		local now = os.clock()
		local bucket = buckets[player]
		if bucket == nil then
			bucket = { tokens = config.capacity, last = now }
			buckets[player] = bucket
		end
		local b = bucket :: Bucket
		b.tokens = math.min(config.capacity, b.tokens + (now - b.last) * config.perSecond)
		b.last = now
		if b.tokens < 1 then
			return false
		end
		b.tokens -= 1
		return true
	end
end

return RateLimiter
