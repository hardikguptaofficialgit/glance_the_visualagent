#Requires -Version 7.0
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "==> Checking toolchain"
Get-Command node | Out-Null
Get-Command pnpm | Out-Null
Get-Command python | Out-Null

Write-Host "==> Installing JS dependencies"
pnpm install

Write-Host "==> Typecheck + lint"
pnpm typecheck
pnpm lint

Write-Host "==> Done. See docs/guides/developer-onboarding.md for next steps."
