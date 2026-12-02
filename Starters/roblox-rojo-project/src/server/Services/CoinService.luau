--!strict
-- Gold orbs around the spawn. Walk near one, press E, get coins. Server checks everything.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local CoinConfig = require(ReplicatedStorage.Shared.Config.Coins)
local Economy = require(ReplicatedStorage.Shared.Economy)
local Remotes = require(ReplicatedStorage.Shared.Remotes)
local Types = require(ReplicatedStorage.Shared.Types)
local DataService = require(script.Parent.DataService)

local nodes: { [number]: BasePart } = {}
local lastCollect: { [Player]: { [number]: number } } = {}

local function spawnNodes()
	local folder = Instance.new("Folder")
	folder.Name = "CoinNodes"
	for i = 1, CoinConfig.NODE_COUNT do
		local angle = (i / CoinConfig.NODE_COUNT) * math.pi * 2
		local part = Instance.new("Part")
		part.Name = `Node{i}`
		part.Shape = Enum.PartType.Ball
		part.Size = Vector3.new(3, 3, 3)
		part.Anchored = true
		part.CanCollide = false
		part.Material = Enum.Material.Neon
		part.Color = Color3.fromRGB(255, 200, 40)
		part.Position = Vector3.new(
			math.cos(angle) * CoinConfig.NODE_RING_RADIUS,
			4,
			math.sin(angle) * CoinConfig.NODE_RING_RADIUS
		)
		part:SetAttribute("NodeId", i)
		part.Parent = folder
		nodes[i] = part
	end
	folder.Parent = Workspace
end

local function reply(player: Player, result: Types.CollectResult)
	Remotes.CollectResult.fireClient(player, result)
end

local function handleCollect(player: Player, request: Types.CollectRequest)
	local node = nodes[request.nodeId]
	if node == nil then
		return reply(player, { ok = false, amount = 0, reason = "no_node" })
	end

	local character = player.Character
	local root = if character ~= nil then character:FindFirstChild("HumanoidRootPart") else nil
	if root == nil or not root:IsA("BasePart") then
		return reply(player, { ok = false, amount = 0, reason = "no_character" })
	end
	local distance = ((root :: BasePart).Position - node.Position).Magnitude
	if distance > CoinConfig.COLLECT_RANGE then
		return reply(player, { ok = false, amount = 0, reason = "too_far" })
	end

	local perNode = lastCollect[player]
	if perNode == nil then
		perNode = {}
		lastCollect[player] = perNode
	end
	local now = os.clock()
	if not Economy.isOffCooldown(perNode[request.nodeId], now, CoinConfig.NODE_COOLDOWN) then
		return reply(player, { ok = false, amount = 0, reason = "cooldown" })
	end

	local amount = 0
	local saved = DataService.update(player, function(data)
		amount = Economy.rewardFor(CoinConfig.NODE_BASE_REWARD, data.totalCollected)
		data.coins += amount
		data.totalCollected += amount
	end)
	if not saved then
		return reply(player, { ok = false, amount = 0, reason = "not_loaded" })
	end

	perNode[request.nodeId] = now
	reply(player, { ok = true, amount = amount })
end

local function addLeaderstats(player: Player, data: Types.PlayerData)
	local leaderstats = Instance.new("Folder")
	leaderstats.Name = "leaderstats"
	local coins = Instance.new("IntValue")
	coins.Name = "Coins"
	coins.Value = data.coins
	coins.Parent = leaderstats
	leaderstats.Parent = player
	player:GetAttributeChangedSignal("Coins"):Connect(function()
		local value = player:GetAttribute("Coins")
		if typeof(value) == "number" then
			coins.Value = value
		end
	end)
end

local CoinService = {}

function CoinService.init()
	spawnNodes()
	Remotes.CollectCoin.onServer(handleCollect)
	Remotes.GetStats.onInvoke(function(player: Player, _payload: nil): Types.Stats
		local data = DataService.get(player)
		if data == nil then
			return { coins = 0, totalCollected = 0 }
		end
		return { coins = data.coins, totalCollected = data.totalCollected }
	end)
	DataService.Loaded:Connect(addLeaderstats)
	Players.PlayerRemoving:Connect(function(player: Player)
		lastCollect[player] = nil
	end)
end

return CoinService
