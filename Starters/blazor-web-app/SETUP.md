# Setup: Blazor Web App

This starter holds only the files written out in [[Template - Blazor Web App]]. The rest of the project comes from the scaffold tool.

Run the scaffold commands below in a new folder. They create the solution, the Blazor project (with `App.razor`, `Routes.razor`, `_Imports.razor`, `Layout/`, `appsettings.json`, `launchSettings.json`, `wwwroot/app.css`) and the test project. Delete the generated `tests/IssueBoard.Tests/UnitTest1.cs`, then copy every file from this starter over the generated ones (keep the folder layout). The csproj files in this starter replace the generated ones, so the `dotnet add package` lines are already covered by them.

## Create, run, test, publish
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
