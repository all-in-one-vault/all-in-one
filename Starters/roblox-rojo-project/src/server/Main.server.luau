--!strict
-- Server bootstrap. Static requires keep luau-lsp types working.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Types = require(ReplicatedStorage.Shared.Types)

local Services = script.Parent.Services
local DataService = require(Services.DataService)
local CoinService = require(Services.CoinService)

-- Order matters: dependencies first.
local ordered: { Types.Lifecycle } = {
	DataService :: any,
	CoinService :: any,
}

for _, service in ordered do
	if service.init ~= nil then
		service.init()
	end
end

for _, service in ordered do
	if service.start ~= nil then
		task.spawn(service.start)
	end
end

print("[Server] started")
