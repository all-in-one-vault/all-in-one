--!strict
-- Session-locked player data via ProfileStore. The ONLY module that touches player saves.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local ProfileStore = require(script.Parent.Parent.Vendor.ProfileStore) :: any -- untyped boundary
local Signal = require(ReplicatedStorage.Packages.Signal)
local Types = require(ReplicatedStorage.Shared.Types)

type PlayerData = Types.PlayerData

-- Only the parts of ProfileStore's Profile we use. Keeps the untyped boundary here.
type Profile = {
	Data: PlayerData,
	AddUserId: (self: Profile, userId: number) -> (),
	Reconcile: (self: Profile) -> (),
	EndSession: (self: Profile) -> (),
	OnSessionEnd: any,
}

local STORE_NAME = "PlayerData_v1"
local USE_MOCK_IN_STUDIO = true -- flip to false (and enable Studio API access) to test real saves
local SCHEMA_VERSION = 1

local TEMPLATE: PlayerData = {
	schemaVersion = SCHEMA_VERSION,
	coins = 0,
	totalCollected = 0,
	settings = {
		musicOn = true,
	},
}

-- Step N upgrades data from version N-1 to N. Never edit a step after it has shipped.
local MIGRATIONS: { [number]: (data: any) -> () } = {
	-- [2] = function(data) data.gems = 0 end,
}

local function migrate(data: any)
	local version = if typeof(data.schemaVersion) == "number" then data.schemaVersion else 1
	while version < SCHEMA_VERSION do
		version += 1
		local step = MIGRATIONS[version]
		if step ~= nil then
			step(data)
		end
		data.schemaVersion = version
	end
end

local store = ProfileStore.New(STORE_NAME, TEMPLATE)
if RunService:IsStudio() and USE_MOCK_IN_STUDIO then
	store = store.Mock -- in-memory, thrown away when the session ends
end

local profiles: { [Player]: Profile } = {}

local DataService = {}

-- Fires (player, data) once the profile is loaded and locked.
DataService.Loaded = Signal.new()

local function publishAttributes(player: Player, data: PlayerData)
	-- Attributes replicate to every client; only put public values here.
	player:SetAttribute("Coins", data.coins)
end

local function onPlayerAdded(player: Player)
	local result = store:StartSessionAsync(`Player_{player.UserId}`, {
		Cancel = function(): boolean
			return player.Parent ~= Players -- stop waiting if they left
		end,
	})
	if result == nil then
		player:Kick("Your data could not be loaded. Please rejoin.")
		return
	end
	local profile = result :: Profile

	profile:AddUserId(player.UserId) -- right-to-be-forgotten support
	profile:Reconcile() -- fill keys added to TEMPLATE since the last save
	migrate(profile.Data)

	profile.OnSessionEnd:Connect(function()
		profiles[player] = nil
		player:Kick("Your data was opened on another server. Please rejoin.")
	end)

	if player.Parent ~= Players then
		profile:EndSession() -- left while loading
		return
	end

	profiles[player] = profile
	publishAttributes(player, profile.Data)
	DataService.Loaded:Fire(player, profile.Data)
end

function DataService.isLoaded(player: Player): boolean
	return profiles[player] ~= nil
end

-- Read-only use. Do not keep the table; it is replaced on rejoin.
function DataService.get(player: Player): PlayerData?
	local profile = profiles[player]
	return if profile ~= nil then profile.Data else nil
end

-- All writes go through here so attributes stay in sync. Returns false if not loaded.
function DataService.update(player: Player, mutate: (data: PlayerData) -> ()): boolean
	local profile = profiles[player]
	if profile == nil then
		return false
	end
	mutate(profile.Data)
	publishAttributes(player, profile.Data)
	return true
end

function DataService.start()
	Players.PlayerAdded:Connect(onPlayerAdded)
	for _, player in Players:GetPlayers() do
		task.spawn(onPlayerAdded, player)
	end
	Players.PlayerRemoving:Connect(function(player: Player)
		local profile = profiles[player]
		if profile ~= nil then
			profile:EndSession() -- final save + release lock
		end
	end)
	-- ProfileStore handles BindToClose itself (it saves and releases sessions on shutdown).
end

return DataService
