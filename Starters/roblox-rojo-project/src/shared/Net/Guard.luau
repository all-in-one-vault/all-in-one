--!strict
-- Validators turn an untrusted `unknown` into a typed value, or reject it.
-- Every client-to-server payload passes through one of these on the server.
export type Validator<T> = (value: unknown) -> (boolean, T?)

local Guard = {}

function Guard.int(min: number, max: number): Validator<number>
	return function(v: unknown): (boolean, number?)
		if typeof(v) ~= "number" then
			return false, nil
		end
		local n = v :: number
		-- n ~= n catches NaN; range check catches inf
		if n ~= n or n % 1 ~= 0 or n < min or n > max then
			return false, nil
		end
		return true, n
	end
end

function Guard.number(min: number, max: number): Validator<number>
	return function(v: unknown): (boolean, number?)
		if typeof(v) ~= "number" then
			return false, nil
		end
		local n = v :: number
		if n ~= n or n < min or n > max then
			return false, nil
		end
		return true, n
	end
end

function Guard.string(maxLen: number, pattern: string?): Validator<string>
	return function(v: unknown): (boolean, string?)
		if typeof(v) ~= "string" then
			return false, nil
		end
		local s = v :: string
		if #s == 0 or #s > maxLen or utf8.len(s) == nil then
			return false, nil
		end
		if pattern ~= nil and string.match(s, pattern) == nil then
			return false, nil
		end
		return true, s
	end
end

Guard.boolean = function(v: unknown): (boolean, boolean?)
	if typeof(v) ~= "boolean" then
		return false, nil
	end
	return true, v :: boolean
end :: Validator<boolean>

function Guard.oneOf(options: { string }): Validator<string>
	local set: { [string]: true } = {}
	for _, option in options do
		set[option] = true
	end
	return function(v: unknown): (boolean, string?)
		if typeof(v) ~= "string" or set[v :: string] == nil then
			return false, nil
		end
		return true, v :: string
	end
end

function Guard.optional<T>(inner: Validator<T>): Validator<T?>
	return function(v: unknown): (boolean, T?)
		if v == nil then
			return true, nil
		end
		return inner(v)
	end
end

function Guard.array<T>(inner: Validator<T>, maxLen: number): Validator<{ T }>
	return function(v: unknown): (boolean, { T }?)
		if typeof(v) ~= "table" then
			return false, nil
		end
		local t = v :: { [unknown]: unknown }
		local count = 0
		for _ in t do
			count += 1
			if count > maxLen then
				return false, nil
			end
		end
		local out: { T } = {}
		for i = 1, count do
			local ok, item = inner(t[i])
			if not ok then
				return false, nil -- also fails on holes and non-integer keys
			end
			out[i] = item :: T
		end
		return true, out
	end
end

-- Exact-shape table: rejects unknown keys and rebuilds a clean table.
-- Cast the result to the payload type: Guard.shape({...}) :: Guard.Validator<MyType>
function Guard.shape(fields: { [string]: Validator<any> }): Validator<any>
	return function(v: unknown): (boolean, any)
		if typeof(v) ~= "table" then
			return false, nil
		end
		local t = v :: { [unknown]: unknown }
		for key in t do
			if typeof(key) ~= "string" or fields[key :: string] == nil then
				return false, nil
			end
		end
		local out: { [string]: any } = {}
		for key, validate in fields do
			local ok, value = validate(t[key])
			if not ok then
				return false, nil
			end
			out[key] = value
		end
		return true, out
	end
end

-- Accepts nil only. For remotes that carry no payload.
Guard.none = function(v: unknown): (boolean, nil)
	return v == nil, nil
end :: Validator<nil>

-- No checking. ONLY for server-to-client events (the client trusts the server).
Guard.unchecked = function(v: unknown): (boolean, any)
	return true, v
end :: Validator<any>

return Guard
