--!strict
-- Pure maths. No Roblox globals, so Lune can test it outside Studio.
local Economy = {}

-- +1% reward per 100 coins ever collected, capped at +100%.
function Economy.rewardFor(base: number, totalCollected: number): number
	local bonus = math.min(1, math.floor(totalCollected / 100) / 100)
	return math.floor(base * (1 + bonus))
end

function Economy.isOffCooldown(lastAt: number?, now: number, cooldown: number): boolean
	if lastAt == nil then
		return true
	end
	return now - lastAt >= cooldown
end

return Economy
