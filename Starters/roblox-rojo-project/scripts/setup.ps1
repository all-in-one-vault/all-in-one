# One-time and after-pull setup on Windows. Run from the repo root: .\scripts\setup.ps1
$ErrorActionPreference = "Stop"

rokit install --no-trust-check
wally install

# Sourcemap first, then give Wally's thunk files real types for luau-lsp
rojo sourcemap default.project.json --output sourcemap.json
wally-package-types --sourcemap sourcemap.json Packages/

# Install / update the Rojo Studio plugin to match the CLI version
rojo plugin install

Write-Host "Setup done. Run 'rojo serve' and press Connect in the Rojo plugin in Studio."
