# Measures test coverage for the API and the storefront, and fails under 95%.
#
#   .\scripts\coverage.ps1
#
# Backend: line coverage of the Storefront.Api assembly, EF migrations excluded
# (generated code; see tests/coverage.runsettings). Needs Docker for the
# integration tests - without it they skip and the number drops honestly.
#
# Frontend: every file under src/ is counted, including ones no test imports;
# vitest.config.ts enforces the same floor on lines and statements.
#
# Pure ASCII on purpose, like the other scripts here.

[CmdletBinding()]
param(
    [ValidateRange(0, 100)][double]$Minimum = 95
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$failed = $false

# --- Backend --------------------------------------------------------------------
$results = Join-Path $repoRoot 'tests\Storefront.Api.Tests\TestResults'
if (Test-Path $results) { Remove-Item $results -Recurse -Force }

Write-Host 'Backend: running the tests with coverage...'
& dotnet test (Join-Path $repoRoot 'tests\Storefront.Api.Tests\Storefront.Api.Tests.csproj') `
    --settings (Join-Path $repoRoot 'tests\coverage.runsettings') `
    --collect 'XPlat Code Coverage' | Out-Host

if ($LASTEXITCODE -ne 0) {
    Write-Host 'Backend tests failed.' -ForegroundColor Red
    $failed = $true
}

$report = Get-ChildItem $results -Recurse -Filter 'coverage.cobertura.xml' -ErrorAction SilentlyContinue |
    Select-Object -First 1

if ($report) {
    [xml]$cobertura = Get-Content $report.FullName
    $lines = 100 * [double]$cobertura.coverage.'line-rate'
    $branches = 100 * [double]$cobertura.coverage.'branch-rate'

    $color = if ($lines -ge $Minimum) { 'Green' } else { 'Red' }
    Write-Host ('Backend:  lines {0:N1}%  branches {1:N1}%' -f $lines, $branches) -ForegroundColor $color

    if ($lines -lt $Minimum) { $failed = $true }
}
else {
    Write-Host 'Backend: no coverage report was produced.' -ForegroundColor Red
    $failed = $true
}

# --- Frontend -------------------------------------------------------------------
Write-Host 'Frontend: running the tests with coverage...'
Push-Location (Join-Path $repoRoot 'frontend')
try {
    & npm run test:coverage | Out-Host
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Frontend tests failed, or coverage is under the floor in vitest.config.ts." -ForegroundColor Red
        $failed = $true
    }
}
finally {
    Pop-Location
}

if ($failed) { exit 1 }

Write-Host "Coverage is at or above $Minimum% on both sides." -ForegroundColor Green
