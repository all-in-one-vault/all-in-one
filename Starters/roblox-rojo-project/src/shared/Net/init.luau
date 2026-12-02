--!strict
--[[
	Net: typed remotes with validation and rate limits.

	Rules:
	- Each remote carries ONE payload value (a table for several fields).
	- Client -> server: validator + rate limit run before your handler; handler errors are caught.
	- Server -> client: use Guard.unchecked; the type still flows to the client handler.
	- Functions are client -> server only. The server never calls InvokeClient.
]]
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Players = game:GetService("Players")

local Guard = require(script.Guard)
local RateLimiter = require(script.RateLimiter)

export type Validator<T> = Guard.Validator<T>
export type RateConfig = RateLimiter.Config

export type Event<T> = {
	name: string,
	-- server side
	onServer: (handler: (player: Player, payload: T) -> ()) -> RBXScriptConnection,
	fireClient: (player: Player, payload: T) -> (),
	fireAllClients: (payload: T) -> (),
	-- client side
	fireServer: (payload: T) -> (),
	onClient: (handler: (payload: T) -> ()) -> RBXScriptConnection,
}

export type Func<T, R> = {
	name: string,
	onInvoke: (handler: (player: Player, payload: T) -> R) -> (), -- server side
	invoke: (payload: T) -> R, -- client side, yields
}

local IS_SERVER = RunService:IsServer()
local FOLDER_NAME = "Remotes"
local DEFAULT_RATE: RateConfig = { capacity = 10, perSecond = 5 }
local MAX_STRIKES = 25 -- invalid payloads before kick; a normal client never sends one

local strikes: { [Player]: number } = {}
if IS_SERVER then
	Players.PlayerRemoving:Connect(function(player: Player)
		strikes[player] = nil
	end)
end

local function strike(player: Player, name: string, reason: string)
	local count = (strikes[player] or 0) + 1
	strikes[player] = count
	if count == 1 or count % 10 == 0 then
		warn(`[Net] {name} rejected from {player.UserId}: {reason} (strike {count})`)
	end
	if count >= MAX_STRIKES then
		player:Kick("Unexpected network traffic.")
	end
end

local function getFolder(): Folder
	if IS_SERVER then
		local existing = ReplicatedStorage:FindFirstChild(FOLDER_NAME)
		if existing ~= nil then
			return existing :: Folder
		end
		local folder = Instance.new("Folder")
		folder.Name = FOLDER_NAME
		folder.Parent = ReplicatedStorage
		return folder
	end
	return ReplicatedStorage:WaitForChild(FOLDER_NAME) :: Folder
end

local function getInstance(name: string, className: string): Instance
	local folder = getFolder()
	if IS_SERVER then
		local existing = folder:FindFirstChild(name)
		if existing ~= nil then
			assert(existing.ClassName == className, `[Net] {name} already exists as {existing.ClassName}`)
			return existing
		end
		local inst = Instance.new(className :: any)
		inst.Name = name
		inst.Parent = folder
		return inst
	end
	return folder:WaitForChild(name)
end

local Net = {}

function Net.defineEvent<T>(name: string, validator: Validator<T>, rate: RateConfig?): Event<T>
	local cached: RemoteEvent? = nil
	local function remote(): RemoteEvent
		if cached == nil then
			cached = getInstance(name, "RemoteEvent") :: RemoteEvent
		end
		return cached :: RemoteEvent
	end
	if IS_SERVER then
		remote() -- create now so clients can WaitForChild it
	end

	local event = {}
	event.name = name

	function event.onServer(handler: (player: Player, payload: T) -> ()): RBXScriptConnection
		assert(IS_SERVER, `[Net] {name}.onServer is server-only`)
		local allow = RateLimiter.new(rate or DEFAULT_RATE)
		return remote().OnServerEvent:Connect(function(player: Player, payload: unknown, ...: unknown)
			if select("#", ...) > 0 then
				strike(player, name, "extra arguments")
				return
			end
			if not allow(player) then
				return -- silently drop; spam is not worth a log line each time
			end
			local ok, value = validator(payload)
			if not ok then
				strike(player, name, "invalid payload")
				return
			end
			local success, err = pcall(handler, player, value :: T)
			if not success then
				warn(`[Net] {name} handler error: {err}`)
			end
		end)
	end

	function event.fireClient(player: Player, payload: T)
		assert(IS_SERVER, `[Net] {name}.fireClient is server-only`)
		remote():FireClient(player, payload)
	end

	function event.fireAllClients(payload: T)
		assert(IS_SERVER, `[Net] {name}.fireAllClients is server-only`)
		remote():FireAllClients(payload)
	end

	function event.fireServer(payload: T)
		assert(not IS_SERVER, `[Net] {name}.fireServer is client-only`)
		remote():FireServer(payload)
	end

	function event.onClient(handler: (payload: T) -> ()): RBXScriptConnection
		assert(not IS_SERVER, `[Net] {name}.onClient is client-only`)
		return remote().OnClientEvent:Connect(handler)
	end

	return (event :: any) :: Event<T>
end

-- fallback is returned to the client when the call is rate-limited, invalid or errors.
function Net.defineFunction<T, R>(name: string, validator: Validator<T>, rate: RateConfig?, fallback: R): Func<T, R>
	local cached: RemoteFunction? = nil
	local function remote(): RemoteFunction
		if cached == nil then
			cached = getInstance(name, "RemoteFunction") :: RemoteFunction
		end
		return cached :: RemoteFunction
	end
	if IS_SERVER then
		remote()
	end

	local func = {}
	func.name = name

	function func.onInvoke(handler: (player: Player, payload: T) -> R)
		assert(IS_SERVER, `[Net] {name}.onInvoke is server-only`)
		local allow = RateLimiter.new(rate or DEFAULT_RATE)
		remote().OnServerInvoke = function(player: Player, payload: unknown): R
			if not allow(player) then
				return fallback
			end
			local ok, value = validator(payload)
			if not ok then
				strike(player, name, "invalid payload")
				return fallback
			end
			local success, result = pcall(handler, player, value :: T)
			if not success then
				warn(`[Net] {name} handler error: {result}`)
				return fallback
			end
			return result :: R
		end
	end

	function func.invoke(payload: T): R
		assert(not IS_SERVER, `[Net] {name}.invoke is client-only`)
		return remote():InvokeServer(payload)
	end

	return (func :: any) :: Func<T, R>
end

return Net
