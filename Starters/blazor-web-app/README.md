# Blazor Web App starter

Blazor Web App (static SSR + Interactive Server) with EF Core SQLite, QuickGrid, a reusable form component and bUnit tests.

- **Template note:** [[Template - Blazor Web App]] (source of truth; the files here are its code blocks extracted as-is)
- **Stack:** csharp, dotnet, blazor, aspnetcore, efcore, sqlite, quickgrid, xunit, bunit, docker, github-actions
- **Check status:** Build-checked (2026-12-02)
- **Index:** [[Starters Index]]

## Prerequisites

- .NET SDK 10.0.1xx

## Start here

This folder is not a complete project on its own. Follow **SETUP.md** first: it runs the scaffold command and then copies these files over the generated project.

## Setup, run and test (from the note)

Copied from the template note. Where the note says to scaffold a project and paste files, this folder already holds those files.

### Create, run, test, publish
```bash
dotnet new sln -n IssueBoard
dotnet new blazor -n IssueBoard -o src/IssueBoard -int Server -e      # -e = empty (no sample pages)
dotnet new xunit -n IssueBoard.Tests -o tests/IssueBoard.Tests
dotnet sln add src/IssueBoard tests/IssueBoard.Tests

cd src/IssueBoard
dotnet add package Microsoft.EntityFrameworkCore.Sqlite --version 10.0.15
dotnet add package Microsoft.AspNetCore.Components.QuickGrid --version 10.0.15
dotnet add package Microsoft.AspNetCore.Components.QuickGrid.EntityFrameworkAdapter --version 10.0.15
cd ../../tests/IssueBoard.Tests
dotnet add reference ../../src/IssueBoard
dotnet add package bunit
dotnet add package Microsoft.EntityFrameworkCore.Sqlite --version 10.0.15
dotnet add package Microsoft.Extensions.TimeProvider.Testing --version 10.0.0
cd ../..

dotnet build -warnaserror
dotnet test
dotnet run --project src/IssueBoard          # https://localhost:<port> from launchSettings.json
dotnet publish src/IssueBoard -c Release -o out
```

Template options worth knowing (`dotnet new blazor --help`, SDK 10.0.404): `-int None|Server|WebAssembly|Auto`, `-e` empty, `-au Individual` (ASP.NET Core Identity with SQLite), `-ai` all-interactive (makes every page interactive — avoid for most apps), `--localhost-tld` (`https://app.dev.localhost:port`).

## Build status

**This folder:** Build-checked 2026-12-02: scaffolded with the note's `dotnet new blazor -int Server -e` / `dotnet new xunit` commands in a scratch folder, these files copied over, then `dotnet build -warnaserror` 0 errors and `dotnet test` 6/6 passed. Not run in a browser; Dockerfile and CI not run.

**The note's own check:** Build check 2026-12-01: `dotnet build -warnaserror` 0 warnings, 6 tests passed, `dotnet run` served `/health` and the pages, publish OK; Dockerfile and CI not run.

Details of the note's build check (dates, versions, what changed) are in [[Template - Blazor Web App]]; read its "Unverified / changes fast" section before relying on versions.

## Added or changed when making this folder

- `SETUP.md`: the scaffold commands from the note and how to copy these files over the generated project.
- `.gitignore` (the note does not give one).

## Not included

- Template-generated files (`App.razor`, `Routes.razor`, `_Imports.razor`, `Layout/`, `appsettings.json`, `launchSettings.json`, `wwwroot/app.css`): created by `dotnet new blazor`, see SETUP.md

## Files

```text
.github/workflows/ci.yml
.gitignore
CLAUDE.md
Dockerfile
README.md
SETUP.md
src/IssueBoard/Components/Issues/IssueEditor.razor
src/IssueBoard/Components/Pages/Home.razor
src/IssueBoard/Components/Pages/IssuesPage.razor
src/IssueBoard/Data/AppDbContext.cs
src/IssueBoard/Data/Issue.cs
src/IssueBoard/Data/IssueService.cs
src/IssueBoard/IssueBoard.csproj
src/IssueBoard/Program.cs
tests/IssueBoard.Tests/IssueBoard.Tests.csproj
tests/IssueBoard.Tests/IssueEditorTests.cs
tests/IssueBoard.Tests/IssueServiceTests.cs
tests/IssueBoard.Tests/TestDb.cs
```
