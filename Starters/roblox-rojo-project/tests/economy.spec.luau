--!strict
local process = require("@lune/process")
local Economy = require("../src/shared/Economy")

local passed, failed = 0, 0

local function test(name: string, fn: () -> ())
	local ok, err = pcall(fn)
	if ok then
		passed += 1
		print(`PASS  {name}`)
	else
		failed += 1
		print(`FAIL  {name}: {err}`)
	end
end

local function eq(actual: any, expected: any)
	if actual ~= expected then
		error(`expected {expected}, got {actual}`, 2)
	end
end

test("base reward with no history", function()
	eq(Economy.rewardFor(5, 0), 5)
end)

test("bonus grows 1% per 100 collected", function()
	eq(Economy.rewardFor(100, 1000), 110)
end)

test("bonus caps at +100%", function()
	eq(Economy.rewardFor(5, 1e12), 10)
end)

test("first collect is always allowed", function()
	eq(Economy.isOffCooldown(nil, 10, 3), true)
end)

test("cooldown blocks early collect", function()
	eq(Economy.isOffCooldown(9, 10, 3), false)
	eq(Economy.isOffCooldown(7, 10, 3), true)
end)

print(`{passed} passed, {failed} failed`)
if failed > 0 then
	process.exit(1)
end
