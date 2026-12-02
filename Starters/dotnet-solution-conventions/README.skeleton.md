# MySolution

One sentence: what it does and who it is for.

## Install
- Windows: `winget install YourCompany.MySolution` or download the latest Setup.exe from Releases.

## Build from source
Requires the .NET 10 SDK (pinned in `global.json`).

    dotnet restore
    dotnet build -c Release
    dotnet test

## Project layout
| Folder | What lives there |
|---|---|
| `src/MySolution.Core` | Pure logic, no UI or OS calls |
| `tests/` | One test project per shipped project |

## Releasing
Push a tag `vX.Y.Z`. The release workflow builds, signs and publishes. See `docs/CHANGELOG.md`.

## Privacy
What the app stores locally and what (if anything) it sends. Link PRIVACY.md.

## Licence
Proprietary / MIT — pick one and add LICENSE.
