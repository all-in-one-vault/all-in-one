--!strict
-- Client bootstrap.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Types = require(ReplicatedStorage.Shared.Types)

local Controllers = script.Parent.Controllers
local CoinController = require(Controllers.CoinController)

local ordered: { Types.Lifecycle } = {
	CoinController :: any,
}

for _, controller in ordered do
	if controller.init ~= nil then
		controller.init()
	end
end

for _, controller in ordered do
	if controller.start ~= nil then
		task.spawn(controller.start)
	end
end
