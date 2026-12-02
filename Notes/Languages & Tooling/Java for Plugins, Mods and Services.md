---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [languages, java, jvm, gradle, minecraft, fabric, paper, modding, backend]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "Modern Java (JDK 25 LTS, Java 26) for the jobs where it is the required or best language: Minecraft server plugins (Paper) and mods (Fabric, NeoForge), game-server and launcher tooling, Android interop and small JVM services; covers JDK and Gradle setup on Windows, a C#/TypeScript-to-Java syntax table, records, sealed types, pattern matching, virtual threads, null-safety with JSpecify, testing with JUnit 5, packaging with jlink/jpackage, and complete Paper plugin and Fabric mod examples."
use-when: ["writing a Minecraft server plugin or mod", "a game server, mod loader or tool only offers a Java API", "maintaining or extending an existing Java or Spring codebase", "translating C#, Kotlin or TypeScript habits into idiomatic modern Java", "setting up JDK, Gradle and IntelliJ for a Java project on Windows"]
stack: [java, jvm, gradle, junit, minecraft, paper, fabric, neoforge, spring-boot]
level: intermediate
---

# Java for Plugins, Mods and Services

> [!summary] TL;DR
> - **Reach for Java when the platform requires it** (Minecraft Java Edition plugins and mods, some game-server SDKs, legacy enterprise code) or when you join a JVM codebase. For new Android/JVM work you choose freely, prefer Kotlin ([[Kotlin and Swift for Companion Apps]]); for Windows desktop tools, C# ([[Language Picker for App Makers]]).
> - **Baseline (2026-12-01): JDK 25 LTS** (September 2025) via Eclipse Temurin or another OpenJDK build; Java 26 (March 2026) is the current non-LTS feature release. Minecraft 26.1+ requires **Java 25** (Fabric docs, 2026-03). Build with **Gradle 9.x** (wrapper committed) and **toolchains** so the JDK version is declared, not assumed.
> - **Write modern Java:** `record` for data, `sealed` interfaces + `switch` pattern matching for variants, `var` for locals, text blocks, `Optional` only as a return type, virtual threads for blocking I/O, `java.time` for dates. Add **JSpecify** `@Nullable`/`@NullMarked` annotations (+ NullAway in CI) to get Kotlin/C#-like null safety.
> - **Minecraft:** server plugins → **Paper** API (`paper-plugin.yml` or `plugin.yml`, Brigadier commands, Adventure text); client/server mods → **Fabric** (Loom, Mixins, Fabric API) or **NeoForge**. Never block the main server thread; schedule async work and hop back to the main thread to touch the world.
> - **Ship:** plugin/mod JARs via Modrinth/Hangar/CurseForge; services as a fat JAR in a container or a `jlink`ed runtime; desktop tools via `jpackage` (signing per OS still needed).

## Use this note when

- Building a Minecraft Paper plugin, a Fabric/NeoForge mod, or tooling around a Minecraft server (admin panel backend, Discord bridge).
- A game, mod loader or vendor SDK exposes only a Java API.
- Reading or contributing to an existing Java/Spring codebase.
- **Read instead:** [[Game Mods and Modding Tools Build Guide]] for modding rules, EULAs and loader choice across games, [[Game Server Admin Panels and Dedicated Server Tools Build Guide]] for server management products, [[Kotlin Multiplatform Shared Modules in Practice]] for Kotlin on the JVM and mobile, [[Package Managers and Build Tools]] for Gradle/Maven next to other ecosystems.

## Versions and distributions (checked 2026-12-01)

| Item | State | Notes |
|---|---|---|
| JDK 25 | **LTS**, GA 2025-09 | Default for new projects and Minecraft 26.x |
| JDK 26 | Feature release, GA 2026-03 | Six-month support; Gradle 9.4+ supports it |
| JDK 27 | Expected 2026-09 (non-LTS) | **Unverified**: not confirmed in this check |
| JDK 21 | Previous LTS | Minecraft 1.20.5–1.21.x needed Java 21 |
| Gradle | 9.x (9.1 added JDK 25 support; 9.4 Java 26; docs reference 9.9) | Gradle 10 will need Java 21 to run the daemon (per Gradle blog) |
| Maven | 3.9.x; Maven 4 in release-candidate/early GA stage (**check**) | Fine for services; Minecraft tooling is Gradle-first |
| Minecraft | Year-based versions since 2026 (26.1, 26.2…) | Mods for 1.21.11 and lower do not work on 26.1 (Fabric porting guide) |
| Fabric | Loom 1.15, Fabric Loader 0.18.x (at 2026-03-14) | Check fabricmc.net for current |
| Paper | API versions follow Minecraft (`26.x`), JDK 25 to build | Check docs.papermc.io |
| IntelliJ IDEA | 2025.3+ for full Java 25 support | Community edition is enough for mods |

**Distributions:** Eclipse Temurin (Adoptium), Microsoft Build of OpenJDK, Amazon Corretto, Azul Zulu, Oracle OpenJDK builds — all OpenJDK; pick one and pin it via toolchains. Oracle JDK (the commercial build) has its own licence terms; read them before shipping it. Install on Windows with `winget install EclipseAdoptium.Temurin.25.JDK` (package ID **check**) or let Gradle toolchains auto-provision.

## Setup on Windows

```powershell
# Not run — check before use.
winget install EclipseAdoptium.Temurin.25.JDK      # ID may differ; `winget search temurin`
java -version
# New project via Gradle init (or IntelliJ "New Project"):
gradle init --type java-application --dsl kotlin --test-framework junit-jupiter --java-version 25
.\gradlew.bat build
.\gradlew.bat run
```

Or with mise ([[Task Runners and Toolchain Pinning - mise, just, Task and Make]]):

```toml
# Not run — check before use. mise.toml
[tools]
java = "temurin-25"
gradle = "9"
```

Always commit the **Gradle wrapper** (`gradlew`, `gradlew.bat`, `gradle/wrapper/*`) and run builds through it. Verify the wrapper JAR checksum in CI (`gradle/actions/wrapper-validation`).

### build.gradle.kts for a plain Java app

```kotlin
// Not run — check before use. build.gradle.kts, Gradle 9.x.
plugins {
    application
    id("net.ltgt.errorprone") version "4.+"      // pin an exact version in real builds
}

java {
    toolchain { languageVersion = JavaLanguageVersion.of(25) }
}

repositories { mavenCentral() }

dependencies {
    implementation("org.jspecify:jspecify:1.0.0")
    errorprone("com.google.errorprone:error_prone_core:2.+")
    errorprone("com.uber.nullaway:nullaway:0.12.+")
    testImplementation(platform("org.junit:junit-bom:5.13.+"))   // JUnit 6 may be current: check
    testImplementation("org.junit.jupiter:junit-jupiter")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<JavaCompile>().configureEach {
    options.release = 25
    options.compilerArgs.addAll(listOf("-Xlint:all", "-Werror"))
    options.errorprone {
        // NullAway: treat @NullMarked packages as non-null by default.
        check("NullAway", net.ltgt.gradle.errorprone.CheckSeverity.ERROR)
        option("NullAway:OnlyNullMarked", "true")
    }
}

tasks.test { useJUnitPlatform() }

application { mainClass = "com.example.tool.Main" }
```

Use a **version catalog** (`gradle/libs.versions.toml`) once you have more than a handful of dependencies, as in [[Kotlin Multiplatform Shared Modules in Practice]].

## C# / TypeScript / Kotlin → Java translation

| Concept | C# | TypeScript | Kotlin | Java 25 |
|---|---|---|---|---|
| Immutable data | `record Point(int X, int Y)` | `type Point = { readonly x: number }` | `data class Point(val x: Int)` | `record Point(int x, int y) {}` |
| Closed variants | C# 15 `union` / closed hierarchy | Discriminated union | `sealed interface` | `sealed interface Shape permits Circle, Square` |
| Pattern match | `switch` expression | `switch (s.kind)` | `when (s) { is Circle -> }` | `switch (s) { case Circle c -> ...; }` |
| Null safety | NRT `string?` | `string \| null` + strict | `String?` | `@Nullable String` (JSpecify) + NullAway |
| Local inference | `var` | `const` | `val` | `var` (locals only) |
| Lambdas | `x => x * 2` | `x => x * 2` | `{ x -> x * 2 }` | `x -> x * 2` |
| LINQ / array methods | `items.Where(..).Select(..)` | `items.filter().map()` | `items.filter{}.map{}` | `items.stream().filter(..).map(..).toList()` |
| Async I/O | `async/await` | `async/await` | coroutines | **Virtual threads** (blocking style) or `CompletableFuture` |
| String interpolation | `$"Hi {name}"` | `` `Hi ${name}` `` | `"Hi $name"` | `"Hi %s".formatted(name)` (string templates were withdrawn) |
| Multiline string | `"""…"""` | template literal | `"""…"""` | Text block `"""\n…"""` |
| Extension methods | `static` extension | — | extension functions | None (use static helpers) |
| Properties | `{ get; set; }` | fields | `val`/`var` | Methods (`getX()`), or record accessors `x()` |
| Exceptions | Unchecked | Unchecked | Unchecked | **Checked** exceptions exist (`IOException`) |
| Package manager | NuGet | npm | Gradle/Maven | Gradle/Maven (Maven Central) |
| Entry point | top-level statements | module | `fun main()` | `void main() { }` compact source file (JEP 512, final in 25) |

## Modern Java in one file

Not run — check before use.

```java
// Not run — check before use. Java 25. Demonstrates records, sealed types, pattern matching, virtual threads, java.time.
package com.example.tool;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.Executors;
import org.jspecify.annotations.NullMarked;
import org.jspecify.annotations.Nullable;

@NullMarked
public final class ServerStatus {

    // Data: records are immutable, with equals/hashCode/toString generated.
    public record Server(String name, URI healthUrl) {
        public Server {                                   // compact constructor = validation
            if (name.isBlank()) throw new IllegalArgumentException("name is blank");
        }
    }

    // Variants: a closed set of outcomes the compiler checks exhaustively.
    public sealed interface Check permits Up, Down, Slow {}
    public record Up(Server server, Duration latency) implements Check {}
    public record Slow(Server server, Duration latency) implements Check {}
    public record Down(Server server, String reason) implements Check {}

    private static final HttpClient HTTP = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .build();

    static Check probe(Server s) {
        var start = Instant.now();
        try {
            var req = HttpRequest.newBuilder(s.healthUrl()).timeout(Duration.ofSeconds(5)).GET().build();
            var res = HTTP.send(req, HttpResponse.BodyHandlers.discarding()); // blocking is fine on a virtual thread
            var latency = Duration.between(start, Instant.now());
            if (res.statusCode() != 200) return new Down(s, "HTTP " + res.statusCode());
            return latency.compareTo(Duration.ofMillis(800)) > 0 ? new Slow(s, latency) : new Up(s, latency);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return new Down(s, "interrupted");
        } catch (Exception e) {
            return new Down(s, e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    static String describe(Check c) {
        return switch (c) {                               // exhaustive: no default needed for a sealed type
            case Up(var s, var l) -> "%s up (%d ms)".formatted(s.name(), l.toMillis());
            case Slow(var s, var l) when l.toSeconds() >= 2 -> "%s VERY slow (%d ms)".formatted(s.name(), l.toMillis());
            case Slow(var s, var l) -> "%s slow (%d ms)".formatted(s.name(), l.toMillis());
            case Down(var s, var reason) -> "%s DOWN: %s".formatted(s.name(), reason);
        };
    }

    static @Nullable Server find(List<Server> servers, String name) {
        for (var s : servers) if (s.name().equalsIgnoreCase(name)) return s;
        return null;                                      // NullAway forces callers to handle this
    }

    public static void main(String[] args) throws Exception {
        var servers = List.of(
                new Server("lobby", URI.create("http://127.0.0.1:8081/health")),
                new Server("survival", URI.create("http://127.0.0.1:8082/health")));

        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {   // one cheap thread per task
            var futures = servers.stream().map(s -> executor.submit(() -> probe(s))).toList();
            for (var f : futures) System.out.println(describe(f.get()));
        }
    }
}
```

## Idiomatic vs AI-typical Java

| AI-typical (old or wrong) | Idiomatic in 2026 |
|---|---|
| POJO with getters/setters/equals/hashCode for data | `record` |
| `instanceof` chains with casts | `switch` with type patterns over a sealed interface |
| `new Thread(...)` / fixed thread pools for I/O | Virtual threads (`Executors.newVirtualThreadPerTaskExecutor()`) |
| `Optional` fields and parameters | `Optional` as return type only; `@Nullable` elsewhere |
| `java.util.Date`, `SimpleDateFormat` | `java.time` (`Instant`, `ZonedDateTime`, `Duration`) |
| String concatenation in loops | `StringBuilder` or `String.join` / `Collectors.joining` |
| `catch (Exception e) { e.printStackTrace(); }` | Log with context, rethrow or return a typed result |
| Lombok for everything | Records first; Lombok only in codebases that already use it |
| Raw types (`List list`) | Generics (`List<Player>`) |
| `.collect(Collectors.toList())` | `.toList()` (unmodifiable) |
| Synchronised everything | Immutable data + `ConcurrentHashMap` + clear thread ownership |
| `System.out.println` in plugins | The platform logger (`getLogger()`, SLF4J) |

## Minecraft: Paper plugin

Paper is the dominant high-performance server (a Spigot fork). Plugins run **inside the server process on its main thread**. A slow plugin lags every player.

### Project layout

```text
my-plugin/
├─ build.gradle.kts
├─ settings.gradle.kts
└─ src/main/
   ├─ java/com/example/homes/HomesPlugin.java
   └─ resources/paper-plugin.yml
```

```kotlin
// Not run — check before use. build.gradle.kts for a Paper plugin. Versions: check docs.papermc.io.
plugins {
    java
    id("xyz.jpenilla.run-paper") version "2.+"    // `./gradlew runServer` starts a test server
}

repositories {
    mavenCentral()
    maven("https://repo.papermc.io/repository/maven-public/")
}

dependencies {
    compileOnly("io.papermc.paper:paper-api:26.1.2.build.+")   // version string format: check Paper docs
}

java { toolchain { languageVersion = JavaLanguageVersion.of(25) } }

tasks.processResources {
    filesMatching("paper-plugin.yml") { expand("version" to project.version) }
}
```

```yaml
# Not run — check before use. src/main/resources/paper-plugin.yml
name: Homes
version: '${version}'
main: com.example.homes.HomesPlugin
api-version: '26.1'          # check accepted format for year-based versions
description: Set and teleport to named homes.
```

```java
// Not run — check before use. Paper API (Brigadier commands via the lifecycle API, Adventure text).
package com.example.homes;

import com.mojang.brigadier.arguments.StringArgumentType;
import com.mojang.brigadier.tree.LiteralCommandNode;
import io.papermc.paper.command.brigadier.CommandSourceStack;
import io.papermc.paper.command.brigadier.Commands;
import io.papermc.paper.plugin.lifecycle.event.types.LifecycleEvents;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import org.bukkit.Location;
import org.bukkit.entity.Player;
import org.bukkit.plugin.java.JavaPlugin;

public final class HomesPlugin extends JavaPlugin {
    private static final int MAX_HOMES = 5;
    private final Map<UUID, Map<String, Location>> homes = new ConcurrentHashMap<>();
    private HomeStore store;

    @Override
    public void onEnable() {
        store = new HomeStore(getDataFolder().toPath().resolve("homes.json"));
        homes.putAll(store.loadAll(getServer()));                 // small file: OK at startup

        getLifecycleManager().registerEventHandler(LifecycleEvents.COMMANDS, event -> {
            event.registrar().register(buildCommand(), "Manage your homes");
        });
    }

    @Override
    public void onDisable() {
        store.saveAllBlocking(homes);                              // last chance; server is stopping
    }

    private LiteralCommandNode<CommandSourceStack> buildCommand() {
        return Commands.literal("home")
            .requires(src -> src.getSender().hasPermission("homes.use"))
            .then(Commands.literal("set")
                .then(Commands.argument("name", StringArgumentType.word())
                    .executes(ctx -> {
                        if (!(ctx.getSource().getExecutor() instanceof Player p)) return 0;
                        var name = StringArgumentType.getString(ctx, "name").toLowerCase();
                        if (!name.matches("[a-z0-9_]{1,16}")) {
                            p.sendMessage(Component.text("Names: 1-16 letters, digits or _.", NamedTextColor.RED));
                            return 0;
                        }
                        var mine = homes.computeIfAbsent(p.getUniqueId(), id -> new ConcurrentHashMap<>());
                        if (!mine.containsKey(name) && mine.size() >= MAX_HOMES) {
                            p.sendMessage(Component.text("You already have " + MAX_HOMES + " homes.", NamedTextColor.RED));
                            return 0;
                        }
                        mine.put(name, p.getLocation().clone());
                        saveAsync();
                        p.sendMessage(Component.text("Home '" + name + "' set.", NamedTextColor.GREEN));
                        return 1;
                    })))
            .then(Commands.argument("name", StringArgumentType.word())
                .executes(ctx -> {
                    if (!(ctx.getSource().getExecutor() instanceof Player p)) return 0;
                    var name = StringArgumentType.getString(ctx, "name").toLowerCase();
                    var loc = homes.getOrDefault(p.getUniqueId(), Map.of()).get(name);
                    if (loc == null) {
                        p.sendMessage(Component.text("No home called '" + name + "'.", NamedTextColor.RED));
                        return 0;
                    }
                    p.teleportAsync(loc);                          // async chunk loading; completes on main thread
                    return 1;
                }))
            .build();
    }

    private void saveAsync() {
        var snapshot = HomeStore.snapshot(homes);                  // copy on the main thread
        getServer().getScheduler().runTaskAsynchronously(this, () -> {
            try { store.write(snapshot); }
            catch (IOException e) { getSLF4JLogger().error("Saving homes failed", e); }
        });
    }
}
```

`HomeStore` (not shown) serialises `world name + x/y/z/yaw/pitch` per UUID to JSON with Gson (bundled with the server) and writes atomically (temp file + `Files.move(..., ATOMIC_MOVE)`).

**Threading rules for Bukkit/Paper:**

| Do on the main thread | Do async (`runTaskAsynchronously`, virtual threads) |
|---|---|
| Read/modify worlds, entities, inventories, blocks | File I/O, database queries, HTTP calls (Discord webhooks, web APIs) |
| Send most player-facing API calls | JSON serialisation of large data |
| Fire Bukkit events | Heavy computation (pathfinding precompute, stats) |

Hop back with `getServer().getScheduler().runTask(plugin, () -> ...)`. **Folia** (Paper's regionised multithreading fork) has different schedulers (region/entity/global); plugins must opt in with `folia-supported: true` and use those schedulers (**check** current API).

Persistence: for more than trivial data, use SQLite (bundled driver in Paper, **check**) or a connection pool (HikariCP) to MySQL/Postgres, always off the main thread. See [[Data Access Design - Persistence Ports, Transactions and Read Models]].

## Minecraft: Fabric mod (client + server)

Fabric mods use **Mixins** to inject code into Minecraft's classes, and **Fabric API** for common hooks (events, networking, registries).

```kotlin
// Not run — check before use. build.gradle.kts for a Fabric mod (Loom). Versions from fabricmc.net/develop.
plugins {
    id("fabric-loom") version "1.15-SNAPSHOT"     // check exact Loom version for your Minecraft version
}

dependencies {
    minecraft("com.mojang:minecraft:26.1.2")
    mappings(loom.officialMojangMappings())       // or Yarn; Fabric moved toward Mojang mappings: check porting guide
    modImplementation("net.fabricmc:fabric-loader:0.18.4")
    modImplementation("net.fabricmc.fabric-api:fabric-api:0.1xx.x+26.1.2")   // placeholder: copy from fabricmc.net
}

java { toolchain { languageVersion = JavaLanguageVersion.of(25) } }
```

```json
// Not run — check before use. src/main/resources/fabric.mod.json
{
  "schemaVersion": 1,
  "id": "sprintstats",
  "version": "${version}",
  "name": "Sprint Stats",
  "environment": "*",
  "entrypoints": {
    "main": ["com.example.sprintstats.SprintStats"],
    "client": ["com.example.sprintstats.SprintStatsClient"]
  },
  "mixins": ["sprintstats.mixins.json"],
  "depends": { "fabricloader": ">=0.18.0", "minecraft": "~26.1", "fabric-api": "*", "java": ">=25" }
}
```

```java
// Not run — check before use. Server-side: count blocks sprinted per player using Fabric API events.
package com.example.sprintstats;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class SprintStats implements ModInitializer {
    public static final String MOD_ID = "sprintstats";
    public static final Logger LOG = LoggerFactory.getLogger(MOD_ID);
    static final Map<UUID, Double> SPRINTED = new ConcurrentHashMap<>();

    @Override
    public void onInitialize() {
        ServerTickEvents.END_SERVER_TICK.register(server -> {
            if (server.getTickCount() % 20 != 0) return;           // once per second, not every tick
            for (var player : server.getPlayerList().getPlayers()) {
                if (player.isSprinting()) {
                    SPRINTED.merge(player.getUUID(), player.getDeltaMovement().horizontalDistance() * 20, Double::sum);
                }
            }
        });
        LOG.info("Sprint Stats loaded");
    }
}
```

Class and method names depend on the mappings (Mojang names shown, e.g. `getPlayerList()`, `getUUID()`); Yarn names differ (`getPlayerManager()`, `getUuid()`). Copy names from your mapped sources, not from older tutorials. Mixins are powerful and fragile: prefer Fabric API events, keep mixins tiny, target stable methods, and test on every Minecraft update. NeoForge has its own event bus and `@Mod` entry point; see [[Game Mods and Modding Tools Build Guide]] for choosing between loaders and for Minecraft's usage guidelines on charging for content.

## Small JVM services

| Need | Pick | Notes |
|---|---|---|
| Tiny HTTP API (webhook receiver, Discord bridge for a Minecraft server) | Javalin or the JDK's `HttpServer` + virtual threads | Minimal dependencies |
| Full-featured backend with DI, data, security | Spring Boot (4.x line, **check**) | Huge ecosystem; heavier startup |
| Fast startup / native images | Quarkus or Micronaut + GraalVM native image | Reflection config needed |
| Kotlin-first | Ktor | See [[Kotlin and Swift for Companion Apps]] |

For a solo developer, prefer the language you already ship elsewhere ([[Choosing a Backend as a Solo Dev]]); Java services make sense when they share code with a Java plugin (for example, a shared `protocol` module for a plugin and its web panel backend).

## Testing

```java
// Not run — check before use. JUnit 5 (Jupiter). JUnit 6 may be current: check the BOM version.
import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class HomeNameTest {
    @ParameterizedTest
    @CsvSource({ "base,true", "my_home2,true", "'',false", "way_too_long_home_name,false", "bad-name,false" })
    void validatesNames(String name, boolean valid) {
        assertEquals(valid, HomeName.isValid(name));
    }
}
```

- Keep plugin/mod **logic in plain classes** that do not touch the Bukkit/Minecraft API, and unit-test those.
- For Paper, **MockBukkit** provides a mock server for tests (check support for the current API version).
- For Fabric, **Fabric Game Tests** run inside a real server in CI (`./gradlew runGametest`, **check** task name).
- Run `./gradlew build` in CI with the same toolchain. See [[Test Runners per Language Compared]] and [[Testing in Game Engines]].

## Packaging and distribution

| Artifact | How | Where |
|---|---|---|
| Paper plugin JAR | `./gradlew build` (shade dependencies with the Shadow plugin and relocate them) | Hangar, Modrinth, SpigotMC |
| Fabric/NeoForge mod JAR | `./gradlew build` (remapped JAR in `build/libs`) | Modrinth, CurseForge |
| Service | Fat JAR in a container (`eclipse-temurin:25-jre` base, **check** tag) or `jlink` runtime | VPS / PaaS ([[Deploying Backends Docker PaaS and VPS]]) |
| Desktop tool | `jpackage` → MSI/EXE, DMG/PKG, DEB/RPM with a bundled runtime | Sign per OS ([[Code Signing and SmartScreen]]) |

**Shading:** relocate bundled libraries (`com.zaxxer.hikari` → `com.example.homes.libs.hikari`) so two plugins with different versions do not clash. Paper also supports declaring Maven libraries the server downloads (`libraries:` in `plugin.yml`, or a loader class for `paper-plugin.yml`, **check**).

## What great looks like

- [ ] JDK version declared with Gradle toolchains; wrapper committed and validated in CI.
- [ ] Data as records, variants as sealed interfaces with exhaustive `switch`.
- [ ] `@NullMarked` packages + NullAway (or Error Prone) fail the build on null mistakes.
- [ ] No blocking I/O on the Minecraft main thread; async work hops back to the main thread to touch the world.
- [ ] Plugin/mod logic separated from platform API for unit tests; MockBukkit or Fabric game tests for integration.
- [ ] Dependencies shaded and relocated in plugin JARs; no conflicting library versions.
- [ ] Commands validate inputs and check permissions; config files parsed defensively ([[Validation Architecture - Trust Boundaries and Parse, Don't Validate]]).
- [ ] `-Xlint:all -Werror` (or a curated list) in CI; formatter (Spotless + google-java-format or palantir) enforced ([[Linters and Formatters Across Languages]]).
- [ ] Version support matrix in the README (Minecraft versions, Java version, loader version).

## Worked example

### Minecraft community server: Discord bridge plugin

**Before.** A plugin forwarded chat to Discord by calling a webhook with `HttpURLConnection` inside `AsyncPlayerChatEvent`, and posted join messages synchronously in `PlayerJoinEvent`. During a Discord outage, every join froze the server for 10 seconds (timeouts on the main thread). Webhook URLs were stored in a world-readable config and printed in debug logs.

**After.**

- A `DiscordOutbox` class with a bounded `LinkedBlockingQueue<Message>` (capacity 500, drop-oldest when full) drained by one virtual thread using `java.net.http.HttpClient` with 5-second timeouts and retry with backoff on 429/5xx (honouring `Retry-After`).
- Event handlers only enqueue (microseconds). Join/leave/chat use Paper's `AsyncChatEvent` and Adventure components rendered to plain text with mentions escaped (`@everyone` neutralised).
- The webhook URL is read from an environment variable or a file with restricted permissions, never logged ([[Discord Bot Security, Permissions and Abuse Prevention]]).
- Unit tests for message formatting and mention escaping; MockBukkit test for event wiring.

**Result.** A Discord outage no longer affects tick rate; messages queue and drain when it recovers. See [[Game Server Admin Panels and Dedicated Server Tools Build Guide]].

### Desktop log analyser for game servers (jpackage)

**Before.** A Swing tool shipped as a JAR requiring users to install Java; half the bug reports were "wrong Java version".

**After.** Rebuilt on JDK 25 with JavaFX (OpenJFX) via Gradle, parsing logs with records and sealed `LogEvent` types and pattern-matching `switch` for aggregation; parsing runs on virtual threads per file. `jlink` trims the runtime and `jpackage` produces an MSI and a DMG; the Windows installer is signed. Startup dropped and "which Java?" support tickets disappeared. (If the team knew C# better, a .NET tool would have been the simpler choice; Java made sense here because the log-parsing library was shared with a Paper plugin.)

## Telling an AI agent

```markdown
## Java rules
- Target Java 25 via Gradle toolchains; use the committed Gradle wrapper (./gradlew).
- Records for data, sealed interfaces + switch patterns for variants, var for locals, java.time for dates.
- Packages are @NullMarked (JSpecify); mark nullable returns @Nullable; NullAway must pass.
- Optional only as a return type. No raw types. .toList() over Collectors.toList().
- Minecraft (Paper/Fabric): never do file/DB/HTTP I/O on the main server thread; schedule async, hop back to touch worlds/entities.
- Use the mappings and API names from this project's dependencies, not from old tutorials (Yarn vs Mojang names differ).
- Shade and relocate bundled libraries in plugin JARs.
- Log with the platform logger / SLF4J, never printStackTrace or System.out in plugins.
```

### Common AI mistakes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Spigot/Bukkit APIs from 2016 tutorials (`ChatColor`, `getServer().getPlayer(name)` for identity) | Deprecated; name-based identity breaks on renames | Adventure `Component`, UUIDs |
| Blocking HTTP/DB in event handlers | Server lag spikes | Async scheduler / virtual threads |
| Touching entities from async tasks | Random crashes, `IllegalStateException` | `runTask` back to main thread |
| Yarn method names in a Mojang-mapped project (or vice versa) | Does not compile | Use the project's mappings |
| Targeting Java 17/21 for Minecraft 26.x | Mod fails to load | Java 25 |
| POJOs with Lombok in new code | Extra dependency and IDE plugin | Records |
| Fat JAR without relocation | Library conflicts with other plugins | Shadow relocate |
| `Optional<Optional<T>>` / Optional parameters | Awkward, slow | `@Nullable` parameters, Optional returns |
| Thread pools sized for I/O work | Unnecessary in 2026 | Virtual threads |
| Catching `Exception` and ignoring | Silent failures | Log with context, surface to the player/admin |

## FAQ

**Java or Kotlin for a Minecraft mod?**
Both work; Fabric and Paper both support Kotlin (Fabric Language Kotlin adapter). Java has more examples and fewer moving parts; Kotlin is nicer if you already know it.

**Do I need to learn Gradle deeply?**
Enough to read `build.gradle.kts`, add dependencies, use toolchains and run tasks. Copy official templates (Fabric template mod, Paper plugin template) rather than starting from scratch.

**Can I sell Minecraft plugins or mods?**
Rules are set by Mojang's usage guidelines and the marketplace (Hangar, Modrinth, SpigotMC, BuiltByBit). Read the current guidelines first; see [[Game Mods and Modding Tools Build Guide]] and [[Platform Policies and Guidelines Directory]].

**Are virtual threads safe in plugins?**
For I/O off the main thread, yes. Do not touch Bukkit/Minecraft objects from them; hop back to the main thread. Avoid long `synchronized` blocks around blocking calls (pinning improved in JDK 24 for `synchronized`, **check** details).

**Which JDK distribution should users install?**
Any OpenJDK 25 build (Temurin is the common recommendation). Server hosts usually provide it. For desktop tools, bundle a runtime with `jpackage` so users install nothing.

## Pitfalls

- **Mixing Minecraft versions** across dependencies (API compiled for 26.1, server on 26.2). Pin and test per version; publish a support matrix.
- **Reloading plugins** with `/reload` leaks classloaders and state. Restart servers instead; design `onDisable` to release resources.
- **Static mutable state** in mods survives world reloads (single-player) and leaks between worlds. Scope state to the server/world instance.
- **Mixins targeting obfuscated or frequently changed methods** break every update. Prefer events; keep mixins minimal.
- **Gradle daemon memory** on small CI runners: set `org.gradle.jvmargs=-Xmx2g` in `gradle.properties`.
- **Windows path issues** in Gradle scripts: use `layout.projectDirectory.file(...)` instead of string paths.
- **Checked exceptions in lambdas**: wrap or use helper functional interfaces; do not swallow.

## Checklist

- [ ] Toolchain = 25; wrapper validated
- [ ] Records/sealed/switch patterns; JSpecify + NullAway
- [ ] Main-thread discipline for Minecraft code
- [ ] Tests for pure logic + platform integration test
- [ ] Shaded, relocated dependencies
- [ ] Formatter + lint in CI
- [ ] Support matrix and changelog

## Quick reference

| Task | Command |
|---|---|
| Build | `./gradlew build` |
| Run app | `./gradlew run` |
| Test | `./gradlew test` |
| Paper test server | `./gradlew runServer` (run-paper plugin) |
| Fabric dev client/server | `./gradlew runClient` / `runServer` |
| Dependency tree | `./gradlew dependencies --configuration runtimeClasspath` |
| Update wrapper | `./gradlew wrapper --gradle-version 9.x` |
| Run single-file program | `java Main.java` (source launcher; multi-file supported since 22) |
| Trim runtime | `jlink --add-modules java.base,java.net.http --output runtime` |
| Installer | `jpackage --input build/libs --main-jar app.jar --type msi` |

## Unverified / changes fast

- Exact current versions: Gradle 9.x latest, Paper API version string format for year-based Minecraft versions, Fabric Loader/Loom/Fabric API versions after 2026-03-14, JUnit 5 vs 6 BOM, Spring Boot 4.x line, Maven 4 status.
- JDK 27 release (expected 2026-09) not confirmed.
- Whether Fabric's default/recommended mappings moved fully to Mojang mappings for 26.x (porting guide suggests changes; **check**).
- `paper-plugin.yml` `api-version` format for 26.x; Paper's bundled SQLite driver; Folia scheduler API names.
- `winget` package ID for Temurin 25; `eclipse-temurin:25-jre` image tag.
- JEP numbers quoted from memory (JEP 512 compact source files and instance main methods final in JDK 25).

## Real-world references

- [[Game Mods and Modding Tools Build Guide]]: loader choice and Minecraft rules.
- [[Game Server Admin Panels and Dedicated Server Tools Build Guide]]: products around Minecraft servers.
- [[Reference Repos - Godot, Unity and Indie Games]] and [[Reference Repos - Developer Tools, Editors and AI Apps]]: codebases to study.
- Fabric developer docs: https://docs.fabricmc.net/develop/
- PaperMC docs: https://docs.papermc.io/
- JDK 25 release notes and JEPs: https://openjdk.org/projects/jdk/25/
- JSpecify: https://jspecify.dev/

## Sources

- https://fabricmc.net/2026/03/14/261.html: Minecraft 26.1 requires Java 25; Loom 1.15, Gradle 9.4.0, Fabric Loader 0.18.4 at the time, checked via search 2026-12-01.
- https://docs.fabricmc.net/develop/porting/: mods for 1.21.11 and lower do not work on 26.1; IntelliJ 2025.3+ for Java 25, checked via search 2026-12-01.
- https://blog.gradle.org/gradle-is-javamaxxing: Gradle 9.1 JDK 25 support, 9.4 Java 26, Gradle 10 daemon on Java 21, checked via search 2026-12-01.
- https://docs.papermc.io/java-install-update: JDK 25 for building Paper; paper-api 26.x examples, checked via search 2026-12-01.
- https://openjdk.org/projects/jdk/25/: JDK 25 GA (2025-09) and JEP list, from memory.

## Related

- [[Kotlin and Swift for Companion Apps]] · [[Kotlin Multiplatform Shared Modules in Practice]] · [[Language Picker for App Makers]]
- [[Package Managers and Build Tools]] · [[Test Runners per Language Compared]] · [[Linters and Formatters Across Languages]]
- [[Game Mods and Modding Tools Build Guide]] · [[Game Server Admin Panels and Dedicated Server Tools Build Guide]]
- [[Data Access Design - Persistence Ports, Transactions and Read Models]] · [[Concurrency Models - .NET, TypeScript, Python and Luau]]
- [[Languages & Tooling MOC]]
