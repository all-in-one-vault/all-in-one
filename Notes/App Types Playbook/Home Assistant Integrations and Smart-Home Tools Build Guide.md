---
created: 2026-12-01
updated: 2026-12-01
tags: [software, app-types, home-assistant, smart-home, mqtt, iot]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Connect a product or tool to Home Assistant the right way: pick between a custom integration (Python, config flow, DataUpdateCoordinator, HACS), MQTT discovery from your own app, the REST/WebSocket API, or an add-on; with a complete custom integration for a cloud API, a C# PC-sensor publisher over MQTT, quality-scale rules, security and distribution."
use-when: ["making a device, SaaS or desktop tool show up in Home Assistant", "writing a Home Assistant custom integration with a config flow", "publishing PC or app sensors to Home Assistant over MQTT", "choosing between an integration, MQTT discovery, the REST API and an add-on", "shipping a custom integration through HACS"]
stack: [python, home-assistant, mqtt, csharp, dotnet, mqttnet]
level: intermediate
verified: 2026-12-01
---

# Home Assistant Integrations and Smart-Home Tools Build Guide

> [!summary] TL;DR
> - **Four ways in:** a **custom integration** (Python running inside Home Assistant), **MQTT discovery** (your app publishes JSON config + state to a broker; entities appear automatically), the **REST/WebSocket API** (your app pushes or reads with a long-lived token), or an **add-on** (a Docker container managed by Home Assistant OS). For a desktop app or firmware, **MQTT discovery** is usually the least work and the most robust.
> - Custom integrations follow the core rules even outside core: **config flow** (UI setup, no YAML), a **`DataUpdateCoordinator`** for polling, entities with a stable **`unique_id`**, `entry.runtime_data`, everything `async`, and **no blocking I/O in the event loop**.
> - Home Assistant core's minimum Python is **3.14** (core repo AGENTS.md and the 2026.3 changelog, checked 2026-12-01). Pin your dependencies loosely and test against the current release.
> - The **Integration Quality Scale** (Bronze → Silver → Gold → Platinum) is the checklist for good integrations; Bronze is required for new core integrations and a good bar for custom ones too.
> - Distribute custom integrations through **HACS** (a GitHub repo with `hacs.json` and tagged releases). Never ship a shared cloud API key in the integration; each user signs in or enters their own key.

## Use this note when
- You make a device, a web service, a game server, or a PC tool and users ask "does it work with Home Assistant?".
- You want your desktop tool's data (GPU temperature, current game, meeting status) on a home dashboard or in automations.
- Wrong note? Windows background agents are in [[Windows Services Build Guide]] and [[Tray Utilities and Background Helpers Build Guide]]. Hardware sensor reading is in [[System Monitors and Hardware Tools Build Guide]]. A phone remote for your own app is [[Mobile Companion Apps Build Guide]].

Part of [[App Types Playbook MOC]].

---

## Decision guide

| Your product | Best route | Why |
|---|---|---|
| Cloud/SaaS with an HTTP API (weather, game stats, EV charger cloud) | **Custom integration** (polling or push via webhook) | Users set it up in the UI; you control entities |
| Desktop app or Windows tool (PC sensors, game status, mic mute) | **MQTT discovery** from the app | No Python, works with any broker, survives HA restarts, users already run Mosquitto |
| Microcontroller firmware (ESP32) | **ESPHome** (if you can build on it) or MQTT discovery | Native API, OTA, huge community |
| A tool that only needs to **trigger** HA (call a script, read a state) | **REST or WebSocket API** with a long-lived access token | Simplest client; no install on the HA side |
| A server program to run next to HA (a bridge, a game-server monitor) | **Add-on** (Docker image + `config.yaml`) | One-click install on HA OS; but not available on Container/Core installs |
| A new open smart-home device | **Matter** certification or a Zigbee/Z-Wave device | Works with HA and other platforms without custom code |
| Contributing support for a popular device | A **core integration** PR | Ships to everyone; strictest review, quality scale required |

### Install types (who can use what)

| Install type | Custom integrations | MQTT | REST API | Add-ons |
|---|---|---|---|---|
| Home Assistant OS | Yes | Yes (Mosquitto add-on) | Yes | Yes |
| Supervised | Yes | Yes | Yes | Yes |
| Container (Docker) | Yes | Yes (external broker) | Yes | **No** (run the container yourself) |
| Core (Python venv) | Yes | Yes | Yes | **No** |

Design for the lowest common denominator: an integration or MQTT works everywhere.

---

## Route 1: custom integration (Python)

### Folder layout

```text
custom_components/
  gamestats/
    __init__.py          # setup/unload of a config entry
    manifest.json        # metadata, requirements, version
    config_flow.py       # UI setup (+ reauth, options)
    const.py
    coordinator.py       # DataUpdateCoordinator
    api.py               # thin async API client (or a PyPI library)
    sensor.py            # entities
    binary_sensor.py
    diagnostics.py       # redacted diagnostics download
    strings.json         # UI text (core); custom integrations use translations/en.json
    translations/en.json
    quality_scale.yaml   # optional for custom; required in core
hacs.json                # at the repo root, for HACS
```

### manifest.json

Not run — check before use.

```json
{
  "domain": "gamestats",
  "name": "GameStats",
  "codeowners": ["@your-github-handle"],
  "config_flow": true,
  "documentation": "https://github.com/example/ha-gamestats",
  "issue_tracker": "https://github.com/example/ha-gamestats/issues",
  "integration_type": "service",
  "iot_class": "cloud_polling",
  "requirements": [],
  "version": "1.0.0"
}
```

`version` is **required for custom integrations** (HA refuses to load one without it). `iot_class` tells users how it works: `cloud_polling`, `cloud_push`, `local_polling`, `local_push`, `calculated`. Put third-party Python packages in `requirements` (pinned `==` in core; custom integrations often use `>=`), and keep the API client in a **separate PyPI library** once it grows — core requires that.

### API client

Not run — check before use. Uses the aiohttp session HA already manages.

```python
# custom_components/gamestats/api.py
from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import aiohttp


class GameStatsAuthError(Exception):
    """Credentials rejected."""


class GameStatsConnectionError(Exception):
    """Service unreachable or returned garbage."""


@dataclass(slots=True)
class PlayerSummary:
    player_id: str
    display_name: str
    online: bool
    current_game: str | None
    hours_this_week: float
    level: int


class GameStatsClient:
    BASE = "https://api.gamestats.example/v1"

    def __init__(self, session: aiohttp.ClientSession, api_key: str) -> None:
        self._session = session
        self._api_key = api_key

    async def _get(self, path: str) -> dict[str, Any]:
        try:
            async with self._session.get(
                f"{self.BASE}{path}",
                headers={"Authorization": f"Bearer {self._api_key}"},
                timeout=aiohttp.ClientTimeout(total=15),
            ) as resp:
                if resp.status in (401, 403):
                    raise GameStatsAuthError
                resp.raise_for_status()
                return await resp.json()
        except (aiohttp.ClientError, TimeoutError) as err:
            raise GameStatsConnectionError(str(err)) from err

    async def get_me(self) -> PlayerSummary:
        data = await self._get("/me")
        return PlayerSummary(
            player_id=str(data["id"]),
            display_name=data["name"],
            online=bool(data["online"]),
            current_game=data.get("current_game"),
            hours_this_week=float(data.get("hours_week", 0)),
            level=int(data.get("level", 0)),
        )
```

### Config flow (UI setup + reauth)

Not run — check before use.

```python
# custom_components/gamestats/config_flow.py
from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigFlow, ConfigFlowResult
from homeassistant.const import CONF_API_KEY
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import GameStatsAuthError, GameStatsClient, GameStatsConnectionError
from .const import DOMAIN

SCHEMA = vol.Schema({vol.Required(CONF_API_KEY): str})


class GameStatsConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def _validate(self, api_key: str) -> tuple[str | None, dict[str, str]]:
        client = GameStatsClient(async_get_clientsession(self.hass), api_key)
        try:
            me = await client.get_me()
        except GameStatsAuthError:
            return None, {"base": "invalid_auth"}
        except GameStatsConnectionError:
            return None, {"base": "cannot_connect"}
        return me.player_id, {}

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            player_id, errors = await self._validate(user_input[CONF_API_KEY])
            if player_id:
                await self.async_set_unique_id(player_id)
                self._abort_if_unique_id_configured()  # same account twice = abort
                return self.async_create_entry(title=f"GameStats {player_id}", data=user_input)
        return self.async_show_form(step_id="user", data_schema=SCHEMA, errors=errors)

    async def async_step_reauth(self, entry_data: Mapping[str, Any]) -> ConfigFlowResult:
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            player_id, errors = await self._validate(user_input[CONF_API_KEY])
            if player_id:
                await self.async_set_unique_id(player_id)
                self._abort_if_unique_id_mismatch()
                return self.async_update_reload_and_abort(self._get_reauth_entry(), data_updates=user_input)
        return self.async_show_form(step_id="reauth_confirm", data_schema=SCHEMA, errors=errors)
```

### Coordinator, setup and entities

Not run — check before use.

```python
# custom_components/gamestats/coordinator.py
from __future__ import annotations

from datetime import timedelta
import logging

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import GameStatsAuthError, GameStatsClient, GameStatsConnectionError, PlayerSummary

_LOGGER = logging.getLogger(__name__)

type GameStatsConfigEntry = ConfigEntry[GameStatsCoordinator]


class GameStatsCoordinator(DataUpdateCoordinator[PlayerSummary]):
    def __init__(self, hass: HomeAssistant, entry: GameStatsConfigEntry, client: GameStatsClient) -> None:
        super().__init__(
            hass, _LOGGER, config_entry=entry, name="gamestats",
            update_interval=timedelta(minutes=2),  # respect the API's rate limit
        )
        self.client = client

    async def _async_update_data(self) -> PlayerSummary:
        try:
            return await self.client.get_me()
        except GameStatsAuthError as err:
            raise ConfigEntryAuthFailed from err   # starts the reauth flow
        except GameStatsConnectionError as err:
            raise UpdateFailed(f"GameStats unavailable: {err}") from err  # entities go unavailable
```

```python
# custom_components/gamestats/__init__.py
from __future__ import annotations

from homeassistant.const import CONF_API_KEY, Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import GameStatsClient
from .coordinator import GameStatsConfigEntry, GameStatsCoordinator

PLATFORMS = [Platform.SENSOR, Platform.BINARY_SENSOR]


async def async_setup_entry(hass: HomeAssistant, entry: GameStatsConfigEntry) -> bool:
    client = GameStatsClient(async_get_clientsession(hass), entry.data[CONF_API_KEY])
    coordinator = GameStatsCoordinator(hass, entry, client)
    await coordinator.async_config_entry_first_refresh()  # raises ConfigEntryNotReady on failure -> HA retries
    entry.runtime_data = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: GameStatsConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
```

```python
# custom_components/gamestats/sensor.py
from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

from homeassistant.components.sensor import (
    SensorEntity, SensorEntityDescription, SensorStateClass, SensorDeviceClass,
)
from homeassistant.const import UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .api import PlayerSummary
from .const import DOMAIN
from .coordinator import GameStatsConfigEntry, GameStatsCoordinator


@dataclass(frozen=True, kw_only=True)
class GameStatsSensorDescription(SensorEntityDescription):
    value_fn: Callable[[PlayerSummary], str | float | int | None]


SENSORS: tuple[GameStatsSensorDescription, ...] = (
    GameStatsSensorDescription(
        key="current_game", translation_key="current_game",
        value_fn=lambda d: d.current_game,
    ),
    GameStatsSensorDescription(
        key="hours_this_week", translation_key="hours_this_week",
        device_class=SensorDeviceClass.DURATION, native_unit_of_measurement=UnitOfTime.HOURS,
        state_class=SensorStateClass.MEASUREMENT, suggested_display_precision=1,
        value_fn=lambda d: d.hours_this_week,
    ),
    GameStatsSensorDescription(
        key="level", translation_key="level", state_class=SensorStateClass.MEASUREMENT,
        value_fn=lambda d: d.level,
    ),
)


async def async_setup_entry(
    hass: HomeAssistant, entry: GameStatsConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    coordinator = entry.runtime_data
    async_add_entities(GameStatsSensor(coordinator, d) for d in SENSORS)


class GameStatsSensor(CoordinatorEntity[GameStatsCoordinator], SensorEntity):
    _attr_has_entity_name = True
    entity_description: GameStatsSensorDescription

    def __init__(self, coordinator: GameStatsCoordinator, description: GameStatsSensorDescription) -> None:
        super().__init__(coordinator)
        self.entity_description = description
        player_id = coordinator.data.player_id
        self._attr_unique_id = f"{player_id}_{description.key}"   # stable forever: never use names
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, player_id)},
            name=coordinator.data.display_name,
            manufacturer="GameStats",
            entry_type=DeviceEntryType.SERVICE,
        )

    @property
    def native_value(self) -> str | float | int | None:
        return self.entity_description.value_fn(self.coordinator.data)
```

`translations/en.json` provides config-flow text, error strings (`invalid_auth`, `cannot_connect`) and entity names under `entity.sensor.current_game.name`. Names of type-hint aliases such as `AddConfigEntryEntitiesCallback` changed in 2025 releases; match the HA version you test against (**verify**).

### Rules that keep integrations healthy
- **Never block the event loop.** No `requests`, no `time.sleep`, no synchronous file I/O in async code. Use aiohttp, `asyncio.sleep`, or `await hass.async_add_executor_job(func)` for unavoidable blocking calls. HA logs "Detected blocking call" warnings.
- **Polling interval** fits the API's rate limit; for many users of one cloud, prefer push (webhooks or a WebSocket) to save your servers.
- **Unique IDs never change.** Users' automations and dashboards hang off entity IDs derived from them.
- **Diagnostics** download (`diagnostics.py` with `async_redact_data`) helps support without leaking keys.
- **Repairs and reauth** instead of log spam when credentials expire.

### Quality scale (what each tier asks, summarised)

| Tier | Key requirements (from the developer docs, summarised) |
|---|---|
| Bronze | Config flow, unique IDs, `has_entity_name`, tests for the config flow, docs (setup, removal), connection tested during setup, runtime_data, no polling interval in user options |
| Silver | Handles unavailable/reconnects, reauth flow, logs unavailability once, parallel-updates set, integration owner active, test coverage above 95 % (core) |
| Gold | Discovery where possible, diagnostics, reconfigure flow, translations for entities/exceptions, entity categories and device classes, repair issues, docs with examples and troubleshooting |
| Platinum | Fully async dependency, strict typing, websession injection (no own `ClientSession`) |

Read the live rule list before claiming a tier; rules are added over time.

### HACS distribution

```json
{
  "name": "GameStats",
  "homeassistant": "2026.6.0",
  "render_readme": true
}
```

That is `hacs.json` at the repo root (`homeassistant` = minimum HA version; **verify** key names against the HACS docs). Repo layout: `custom_components/gamestats/` at the root, GitHub **releases** with semantic version tags matching `manifest.json`'s `version`, a README with install steps and screenshots, a licence. To be listed in the default HACS store, submit a PR to the HACS default repository list; until then users add it as a **custom repository**. Brand icons: submit to the `home-assistant/brands` repo (or, in recent versions, ship them with the integration — **unverified**, check the brands README).

---

### Push instead of polling (cloud webhooks)

When many users share one cloud API, polling every 2 minutes per user adds up. If your service can call out, let it **push** to each user's Home Assistant through a webhook registered by the integration (`iot_class: cloud_push`). Not run — check before use.

```python
# in async_setup_entry, after the coordinator is created
from homeassistant.components import webhook
from homeassistant.helpers.network import get_url

webhook_id = entry.data.get("webhook_id") or webhook.async_generate_id()
if "webhook_id" not in entry.data:
    hass.config_entries.async_update_entry(entry, data={**entry.data, "webhook_id": webhook_id})

async def handle_webhook(hass, webhook_id, request):
    # Verify the sender: the service signs the body with a per-entry secret (HMAC-SHA256)
    body = await request.read()
    if not verify_signature(body, request.headers.get("X-GameStats-Signature"), entry.data["webhook_secret"]):
        return None  # silently ignore; never echo errors to unknown callers
    coordinator.async_set_updated_data(parse_summary(body))  # entities update immediately
    return None

webhook.async_register(hass, DOMAIN, "GameStats", webhook_id, handle_webhook)
entry.async_on_unload(lambda: webhook.async_unregister(hass, webhook_id))
# Tell the service where to send events (needs an externally reachable URL, e.g. Nabu Casa cloudhooks)
await client.register_webhook(webhook.async_generate_url(hass, webhook_id))
```

Keep a slow fallback poll (every 30–60 minutes) so a missed webhook does not leave stale data forever. Signature checking and retries on the sending side are covered in [[Webhooks Receiving and Sending Reliably]].

### Security and privacy for integrations
- **Least data:** only fetch what entities show. A game-stats integration does not need the user's email or friends list.
- **Secrets:** API keys live in the config entry (stored in `.storage/core.config_entries`, plain JSON on the HA host — tell users so; HA has no secret vault for integrations). Prefer revocable, scoped tokens.
- **Diagnostics redaction:** `async_redact_data(data, {CONF_API_KEY, "email", "webhook_secret"})` before anything is downloaded.
- **Logs:** never log tokens or full API responses at INFO; use DEBUG with redaction.
- **Commands from HA to devices** (switches, buttons) must be validated on the device/app side too; HA users can be many people in a household, and automations can be triggered by third-party integrations.
- **Data protection:** a SaaS that pushes personal data into users' homes is still processing it under UK GDPR/EU GDPR or US state privacy laws; your privacy policy should mention the integration ([[GDPR and Data Protection for Small Apps]]).

### Testing a config flow (pytest)

Not run — check before use.

```python
# tests/test_config_flow.py
from unittest.mock import patch

from homeassistant import config_entries
from homeassistant.const import CONF_API_KEY
from homeassistant.data_entry_flow import FlowResultType

from custom_components.gamestats.api import GameStatsAuthError, PlayerSummary
from custom_components.gamestats.const import DOMAIN

ME = PlayerSummary("p1", "Sam", True, "Puzzle Quest", 3.5, 12)


async def test_user_flow_success(hass):
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    assert result["type"] is FlowResultType.FORM
    with patch("custom_components.gamestats.config_flow.GameStatsClient.get_me", return_value=ME), \
         patch("custom_components.gamestats.async_setup_entry", return_value=True):
        result = await hass.config_entries.flow.async_configure(result["flow_id"], {CONF_API_KEY: "test-key"})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["result"].unique_id == "p1"


async def test_user_flow_invalid_auth(hass):
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    with patch("custom_components.gamestats.config_flow.GameStatsClient.get_me", side_effect=GameStatsAuthError):
        result = await hass.config_entries.flow.async_configure(result["flow_id"], {CONF_API_KEY: "bad"})
    assert result["type"] is FlowResultType.FORM
    assert result["errors"] == {"base": "invalid_auth"}
```

Add the `enable_custom_integrations` autouse fixture from `pytest-homeassistant-custom-component` in `conftest.py` so the test `hass` instance loads `custom_components`.

---

## Route 2: MQTT discovery from your own app

The app publishes a **retained** config message per entity to `homeassistant/<component>/<node_id>/<object_id>/config`, then publishes state to its own topics. HA creates entities automatically and they survive restarts because the config is retained. Since 2024.11, a single **device discovery** message (`homeassistant/device/<id>/config` with a `cmps` map of components) can declare many entities at once (from the 2024.11 release notes, from memory).

Key config fields: `name`, `unique_id`, `state_topic`, `device` (`identifiers`, `name`, `manufacturer`, `model`, `sw_version`), `availability_topic` + `payload_available`/`payload_not_available`, `device_class`, `state_class`, `unit_of_measurement`, `value_template` (when the state is JSON), `command_topic` (for switches/buttons), `entity_category` (`diagnostic`/`config`).

Availability: set an MQTT **last will** of `offline` on the availability topic, publish `online` after connecting, so entities go unavailable when the PC sleeps or the app crashes.

Security: use a broker user/password per device (or TLS client certs), never anonymous on a broker exposed beyond the LAN, and accept commands only on your own command topics with strict payload validation.

---

## Route 3: REST and WebSocket API (your app calls HA)

- Users create a **long-lived access token** in their HA profile and paste it into your app; store it with the OS secret store (DPAPI/Credential Manager on Windows, Keychain on macOS, Secret Service on Linux), never in a plain config file.
- REST: `GET /api/states/<entity_id>`, `POST /api/services/<domain>/<service>` with `Authorization: Bearer <token>`.
- WebSocket (`/api/websocket`): `auth` → `subscribe_events` / `subscribe_trigger` for live updates; better than polling REST.
- A remote URL (Nabu Casa or the user's reverse proxy) may be needed when the app is not on the LAN.

Not run — check before use. Minimal C# REST call:

```csharp
using System.Net.Http.Headers;
using System.Net.Http.Json;

var http = new HttpClient { BaseAddress = new Uri("http://homeassistant.local:8123/") };
http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", tokenFromSecretStore);
var resp = await http.PostAsJsonAsync("api/services/scene/turn_on", new { entity_id = "scene.gaming" });
resp.EnsureSuccessStatusCode();
```

## Route 4: add-ons
An add-on is a Docker image plus `config.yaml` (name, slug, version, arch list, options schema, ports, `ingress: true` for a web UI inside HA). Good for bridges and servers that must run next to HA on HA OS. Not available on Container/Core installs, so pair it with a plain Docker image for those users. Home Assistant has discussed renaming add-ons in 2025–2026 (**unverified**; check current terminology in the developer docs before writing user-facing text).

---

## Worked example: a custom integration for a web/SaaS game-stats service

The code above is the example. Remaining steps to ship:
1. **Tests** with `pytest-homeassistant-custom-component`: config flow success, invalid auth, cannot connect, duplicate abort, reauth; coordinator raising `ConfigEntryAuthFailed` on 401. Mock the API with `aioclient_mock` or patch the client.
2. **Binary sensor** `online` (`BinarySensorDeviceClass.CONNECTIVITY`) so users can automate "when I start playing, dim the lights".
3. **Rate limits:** the service allows 60 requests per hour per key, so `update_interval` is 2 minutes and the integration backs off on HTTP 429 (honour `Retry-After` by raising `UpdateFailed` with a longer interval).
4. **Docs:** what each entity means, how to get an API key, how to remove the integration, a troubleshooting section, and an example automation:

```yaml
automation:
  - alias: "Game started: gaming scene"
    triggers:
      - trigger: state
        entity_id: binary_sensor.gamestats_online
        to: "on"
    actions:
      - action: scene.turn_on
        target:
          entity_id: scene.gaming
```

5. **Release** v1.0.0 on GitHub; submit to HACS default once it has some users and passes HACS validation (the HACS GitHub Action and `hassfest` action run in CI).

## Second worked example: PC and game sensors from a Windows gaming tool over MQTT (C#)

Goal: a Windows tray utility ([[Project Walkthrough - Gaming Tray Utility]]) publishes `CPU load`, `GPU temperature`, `current game` and a `Do not disturb` switch to Home Assistant. Users automate "turn on the desk light strip when a game starts" and "mute the doorbell chime while I am in a match".

Not run — check before use. .NET 10, MQTTnet 5.x (API names per the v5 changes as remembered: `MqttClientFactory`; **verify** against the package README).

```csharp
// HaMqttPublisher.cs
using System.Text.Json;
using MQTTnet;

public sealed class HaMqttPublisher : IAsyncDisposable
{
    private readonly IMqttClient _client = new MqttClientFactory().CreateMqttClient();
    private readonly string _node;          // e.g. "gamingpc_3f9a" — stable per install
    private readonly string _base;          // state/command topic prefix
    private readonly string _availability;
    public event Func<bool, Task>? DoNotDisturbChanged;

    public HaMqttPublisher(string nodeId)
    {
        _node = nodeId;
        _base = $"gametray/{_node}";
        _availability = $"{_base}/status";
    }

    public async Task ConnectAsync(string host, int port, string user, string password, CancellationToken ct)
    {
        var options = new MqttClientOptionsBuilder()
            .WithTcpServer(host, port)
            .WithClientId($"gametray-{_node}")
            .WithCredentials(user, password)
            .WithWillTopic(_availability).WithWillPayload("offline").WithWillRetain()
            .WithCleanSession()
            .Build();

        _client.ApplicationMessageReceivedAsync += async e =>
        {
            if (e.ApplicationMessage.Topic != $"{_base}/dnd/set") return;
            string payload = e.ApplicationMessage.ConvertPayloadToString();
            if (payload is "ON" or "OFF" && DoNotDisturbChanged is { } handler)
                await handler(payload == "ON");
        };

        await _client.ConnectAsync(options, ct);
        await _client.SubscribeAsync($"{_base}/dnd/set", cancellationToken: ct);
        await PublishDiscoveryAsync(ct);
        await PublishAsync(_availability, "online", retain: true, ct);
    }

    private async Task PublishDiscoveryAsync(CancellationToken ct)
    {
        var device = new
        {
            identifiers = new[] { $"gametray_{_node}" },
            name = Environment.MachineName,
            manufacturer = "GameTray",
            model = "Windows gaming PC",
            sw_version = typeof(HaMqttPublisher).Assembly.GetName().Version?.ToString(),
        };

        async Task Entity(string component, string objectId, object config) =>
            await PublishAsync($"homeassistant/{component}/{_node}/{objectId}/config",
                JsonSerializer.Serialize(config), retain: true, ct);

        await Entity("sensor", "cpu_load", new
        {
            name = "CPU load", unique_id = $"{_node}_cpu_load", state_topic = $"{_base}/state",
            value_template = "{{ value_json.cpu }}", unit_of_measurement = "%", state_class = "measurement",
            availability_topic = _availability, device,
        });
        await Entity("sensor", "gpu_temp", new
        {
            name = "GPU temperature", unique_id = $"{_node}_gpu_temp", state_topic = $"{_base}/state",
            value_template = "{{ value_json.gpu_temp }}", unit_of_measurement = "°C",
            device_class = "temperature", state_class = "measurement",
            availability_topic = _availability, device,
        });
        await Entity("sensor", "current_game", new
        {
            name = "Current game", unique_id = $"{_node}_current_game", state_topic = $"{_base}/state",
            value_template = "{{ value_json.game or 'None' }}", icon = "mdi:gamepad-variant",
            availability_topic = _availability, device,
        });
        await Entity("switch", "dnd", new
        {
            name = "Do not disturb", unique_id = $"{_node}_dnd",
            state_topic = $"{_base}/dnd", command_topic = $"{_base}/dnd/set",
            availability_topic = _availability, device,
        });
    }

    public Task PublishStateAsync(double cpu, double? gpuTemp, string? game, CancellationToken ct) =>
        PublishAsync($"{_base}/state", JsonSerializer.Serialize(new { cpu = Math.Round(cpu, 1), gpu_temp = gpuTemp, game }),
            retain: false, ct);

    public Task PublishDndAsync(bool on, CancellationToken ct) =>
        PublishAsync($"{_base}/dnd", on ? "ON" : "OFF", retain: true, ct);

    private Task PublishAsync(string topic, string payload, bool retain, CancellationToken ct) =>
        _client.PublishAsync(new MqttApplicationMessageBuilder()
            .WithTopic(topic).WithPayload(payload).WithRetainFlag(retain).Build(), ct);

    public async ValueTask DisposeAsync()
    {
        if (_client.IsConnected)
        {
            await PublishAsync(_availability, "offline", retain: true, CancellationToken.None);
            await _client.DisconnectAsync();
        }
        _client.Dispose();
    }
}
```

Design notes:
- Publish state **on change or every 10–30 s**, not every second; HA's recorder writes every state change to its database.
- The "current game" comes from the tool's own game detection ([[Game Detection and Per-Game Profiles]]) — process name or window title only, never reading game memory ([[Anti-Cheat Compatibility Checklist]]).
- Offer an opt-in toggle and a "Remove from Home Assistant" button that publishes **empty retained payloads** to each config topic, which deletes the entities.
- Reconnect with backoff when the broker restarts; republish discovery when HA publishes `online` on `homeassistant/status` (HA's birth message).

---

## Feature ideas for this type
1. **PC presence:** active/idle/locked, current game, in a call (mic in use), for lighting and notification automations.
2. **Remote actions:** buttons for sleep, lock, launch a game profile, start OBS recording (with confirmation for destructive ones).
3. **Game server sensors:** players online, server up/down from A2S ([[Game Server Admin Panels and Dedicated Server Tools Build Guide]]).
4. **Energy:** GPU/CPU power draw for HA's energy dashboard (`device_class: power`, `state_class: measurement`).
5. **SaaS status:** build pipeline state, support queue length, sales today as sensors for a wall dashboard.
6. **Notifications to the app:** an HA `notify` target that shows a toast on the PC.
7. **Webhooks:** your cloud calls HA's webhook trigger when something happens (cloud push without polling).
8. **Calendar entity** for a service with schedules (tournaments, raids, maintenance windows).
9. **Update entity** so HA shows when your device firmware or app has a new version.
10. **Diagnostics download** that bundles logs with secrets redacted.

## What great looks like (acceptance bar)
- [ ] Set up entirely in the UI (or automatic via MQTT discovery) with no YAML editing.
- [ ] Entities have stable unique IDs, sensible names, device classes, units and state classes, grouped under one device.
- [ ] Credentials expire → a reauth prompt, not a broken integration and log spam.
- [ ] The service down → entities show "unavailable"; when it returns they recover without a restart.
- [ ] No blocking calls in the event loop; polling respects rate limits.
- [ ] Removal leaves nothing behind (config entry unload works; MQTT entities cleared on request).
- [ ] Docs include an example automation that shows the point of the integration.

## Common AI mistakes on Home Assistant work

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| `requests.get` inside `async_update` | Blocks HA's event loop; whole UI stutters | aiohttp via `async_get_clientsession`, or `async_add_executor_job` |
| YAML-only `platform:` setup for a new integration | Not allowed in core, unfriendly for users | Config flow |
| Entity `unique_id` built from the display name | Renames break automations | Account/device ID + key |
| Each entity polls the API itself | N× requests, rate limits | One `DataUpdateCoordinator`, `CoordinatorEntity` |
| Forgetting `version` in a custom integration's manifest | HA refuses to load it | Add `version` (semver) |
| Shipping a shared vendor API key in the repo | Public key, quota theft, ToS breach | Per-user keys or OAuth (application credentials) |
| MQTT config published without retain | Entities vanish after HA restarts | `retain: true` for config and availability |
| Publishing sensor state 10× a second | Bloats the recorder database | On change, rate-limited |
| Writing to `hass.data[DOMAIN]` dicts by hand for new code | Older pattern | `entry.runtime_data` with a typed `ConfigEntry` |

## Pitfalls
- **Breaking changes each month.** HA releases monthly (2026.1, 2026.2, …) and deprecates helpers with a grace period. Fix: CI against the latest beta; read the developer blog.
- **Dependency conflicts.** Your pinned library version clashes with core's. Fix: loose pins, minimal deps, use what HA already ships (aiohttp, voluptuous).
- **Time zones and units.** Return native units and let HA convert; never format strings like "3.4 h".
- **Recorder bloat from attributes.** Large, changing `extra_state_attributes` are recorded on every update. Fix: separate sensors or exclude attributes.
- **MQTT node IDs with spaces or capitals.** Fix: lowercase `[a-z0-9_]` only.
- **LAN-only assumptions.** Users on mobile data cannot reach `homeassistant.local`. Fix: let users set a URL; support HTTPS.

## Checklist
- [ ] Route chosen (integration / MQTT / API / add-on) with the install-type table in mind.
- [ ] Config flow with validation, duplicate abort, reauth.
- [ ] Coordinator with sensible interval, error mapping to `UpdateFailed`/`ConfigEntryAuthFailed`.
- [ ] Unique IDs, device info, device and state classes.
- [ ] Tests, `hassfest` and HACS validation actions in CI.
- [ ] README with install, removal, entities, example automation, troubleshooting.
- [ ] No secrets in the repo; diagnostics redact keys.

## Quick reference

| Item | Value |
|---|---|
| Custom integration path | `<config>/custom_components/<domain>/` |
| Required manifest keys (custom) | `domain`, `name`, `version`, `codeowners`, `documentation`, `iot_class`, `requirements` |
| MQTT discovery topic | `homeassistant/<component>/<node_id>/<object_id>/config` |
| HA birth topic | `homeassistant/status` (`online`/`offline`) |
| Delete an MQTT entity | Publish empty retained payload to its config topic |
| REST service call | `POST /api/services/<domain>/<service>` with Bearer token |
| WebSocket | `ws://host:8123/api/websocket` |
| Test package | `pytest-homeassistant-custom-component` |

## FAQ
**Integration or MQTT for my Windows app?** MQTT discovery. Users who run HA almost always run Mosquitto, and your app needs no Python.

**Can my integration be installed from HA's UI without HACS?** Only core integrations. Custom ones come from HACS or manual copying.

**How do I support OAuth (for example, a cloud account)?** Use HA's **application credentials** platform with `config_entry_oauth2_flow`; users (or you, for core) supply the client ID/secret; do not embed a secret in a custom integration.

**What about Google Home / Alexa / SmartThings?** Separate ecosystems with their own certification; Matter is the shared route.

**Do I need to support YAML configuration too?** No; new integrations should be UI-only.

**How do I test without a live HA?** `pytest-homeassistant-custom-component` gives a test `hass` fixture; for MQTT, run Mosquitto in Docker and a dev HA container.

## Unverified / changes fast
- Python 3.14 minimum (from the core repo's AGENTS.md and 2026.3 changelog via search summary) — check before release.
- Type alias names (`AddConfigEntryEntitiesCallback`), `_abort_if_unique_id_mismatch`, `async_update_reload_and_abort(data_updates=...)` signatures.
- Quality-scale rule details per tier (summarised; read the live checklist).
- `hacs.json` keys, HACS default-repo submission rules, brand-icon process.
- MQTT device-discovery (`cmps`) format and release; MQTTnet 5.x API names.
- Add-on naming changes.

## Real-world references
- Home Assistant developer docs (integration architecture, config flow, coordinator, quality scale) and the `home-assistant/example-custom-config` repo; `hacs/integration` repo; MQTTnet GitHub repo.
- Community projects to study: HASS.Agent (Windows → HA over MQTT, check licence), IOTLink, ESPHome.
- See [[Reference Repos - Developer Tools, Editors and AI Apps]] and [[Official Documentation Directory]].

## Sources
- Home Assistant developer docs, Integration Quality Scale (tiers Bronze–Platinum, Bronze baseline for new integrations, `quality_scale.yaml`) — https://developers.home-assistant.io/docs/core/integration-quality-scale/ (checked 2026-12-01 via search summary).
- home-assistant/core `AGENTS.md` (Python 3.14 minimum) — https://raw.githubusercontent.com/home-assistant/core/dev/AGENTS.md (2026-12, via search summary).
- Home Assistant 2026.3 changelog ("Use Python 3.14 as default") — https://www.home-assistant.io/changelogs/core-2026.3 (via search).
- MQTT discovery docs — https://www.home-assistant.io/integrations/mqtt/#mqtt-discovery (from memory; not re-fetched).

## Related
- [[App Types Playbook MOC]] · [[Mobile Companion Apps Build Guide]] · [[System Monitors and Hardware Tools Build Guide]]
- [[Windows Services Build Guide]] · [[Tray Utilities and Background Helpers Build Guide]] · [[Game Server Admin Panels and Dedicated Server Tools Build Guide]]
- [[Game Detection and Per-Game Profiles]] · [[Project Walkthrough - Gaming Tray Utility]] · [[Python for Tools and Automation]]
- [[Webhooks Receiving and Sending Reliably]] · [[Local Data Storage and Encryption]]
