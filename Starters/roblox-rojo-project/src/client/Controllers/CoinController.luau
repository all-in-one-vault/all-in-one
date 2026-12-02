--!strict
-- HUD coin counter + "collect nearest orb" action (E key, gamepad X, auto touch button).
local ContextActionService = game:GetService("ContextActionService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local CoinConfig = require(ReplicatedStorage.Shared.Config.Coins)
local Remotes = require(ReplicatedStorage.Shared.Remotes)
local Types = require(ReplicatedStorage.Shared.Types)

local player = Players.LocalPlayer

local REASON_TEXT: { [Types.CollectReason]: string } = {
	no_node = "That orb is gone",
	no_character = "Respawning…",
	too_far = "Get closer to a gold orb",
	cooldown = "That orb is recharging",
	not_loaded = "Loading your data…",
}

local coinsLabel: TextLabel? = nil
local toastLabel: TextLabel? = nil
local toastToken = 0

local function buildGui()
	local gui = Instance.new("ScreenGui")
	gui.Name = "CoinHud"
	gui.ResetOnSpawn = false
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling

	local coins = Instance.new("TextLabel")
	coins.Name = "Coins"
	coins.AnchorPoint = Vector2.new(0.5, 0)
	coins.Position = UDim2.new(0.5, 0, 0, 12)
	coins.Size = UDim2.fromOffset(220, 44)
	coins.BackgroundColor3 = Color3.fromRGB(30, 30, 40)
	coins.BackgroundTransparency = 0.2
	coins.TextColor3 = Color3.fromRGB(255, 210, 60)
	coins.Font = Enum.Font.GothamBold
	coins.TextScaled = true
	coins.Text = "Coins: 0"
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 10)
	corner.Parent = coins
	coins.Parent = gui

	local toast = Instance.new("TextLabel")
	toast.Name = "Toast"
	toast.AnchorPoint = Vector2.new(0.5, 0)
	toast.Position = UDim2.new(0.5, 0, 0, 62)
	toast.Size = UDim2.fromOffset(320, 30)
	toast.BackgroundTransparency = 1
	toast.TextColor3 = Color3.new(1, 1, 1)
	toast.TextStrokeTransparency = 0.4
	toast.Font = Enum.Font.GothamMedium
	toast.TextScaled = true
	toast.Text = "Walk to a gold orb and press E"
	toast.Parent = gui

	gui.Parent = player:WaitForChild("PlayerGui")
	coinsLabel = coins
	toastLabel = toast
end

local function showToast(text: string)
	local label = toastLabel
	if label == nil then
		return
	end
	toastToken += 1
	local myToken = toastToken
	label.Text = text
	label.Visible = true
	task.delay(1.5, function()
		if toastToken == myToken then
			label.Visible = false
		end
	end)
end

local function renderCoins()
	local value = player:GetAttribute("Coins")
	if coinsLabel ~= nil and typeof(value) == "number" then
		coinsLabel.Text = `Coins: {value}`
	end
end

local function nearestNodeId(): number?
	local character = player.Character
	local root = if character ~= nil then character:FindFirstChild("HumanoidRootPart") else nil
	if root == nil or not root:IsA("BasePart") then
		return nil
	end
	local folder = Workspace:FindFirstChild("CoinNodes")
	if folder == nil then
		return nil
	end
	local origin = (root :: BasePart).Position
	local bestId: number? = nil
	local bestDistance = CoinConfig.COLLECT_RANGE
	for _, node in folder:GetChildren() do
		if node:IsA("BasePart") then
			local distance = ((node :: BasePart).Position - origin).Magnitude
			local id = node:GetAttribute("NodeId")
			if distance <= bestDistance and typeof(id) == "number" then
				bestId = id
				bestDistance = distance
			end
		end
	end
	return bestId
end

local function onCollectAction(_name: string, state: Enum.UserInputState, _input: InputObject): Enum.ContextActionResult
	if state == Enum.UserInputState.Begin then
		local id = nearestNodeId()
		if id == nil then
			showToast(REASON_TEXT.too_far)
		else
			Remotes.CollectCoin.fireServer({ nodeId = id })
		end
	end
	return Enum.ContextActionResult.Sink
end

local CoinController = {}

function CoinController.init()
	buildGui()
	player:GetAttributeChangedSignal("Coins"):Connect(renderCoins)
	Remotes.CollectResult.onClient(function(result: Types.CollectResult)
		if result.ok then
			showToast(`+{result.amount} coins`)
		elseif result.reason ~= nil then
			showToast(REASON_TEXT[result.reason])
		end
	end)
end

function CoinController.start()
	renderCoins()
	ContextActionService:BindAction("CollectCoin", onCollectAction, true, Enum.KeyCode.E, Enum.KeyCode.ButtonX)
	ContextActionService:SetTitle("CollectCoin", "Collect")
end

return CoinController
