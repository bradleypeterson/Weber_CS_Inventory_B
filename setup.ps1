$ErrorActionPreference = 'Stop'
Write-Host "Starting Weber CS Tech Inventory Tracker setup..."
$nodeVersion = node -v
if ($LASTEXITCODE -ne 0 -or $nodeVersion -notmatch '^v22\.') {
    throw "Setup requires Node.js 22.x. Detected: $nodeVersion"
}

# npm ci needs each package's lockfile. Stop at the first failed install.
foreach ($package in '@types', 'api', 'web') {
    Push-Location -LiteralPath (Join-Path $PSScriptRoot $package)
    try {
        npm.cmd ci
        if ($LASTEXITCODE -ne 0) { throw "npm ci failed in $package (exit $LASTEXITCODE)." }
    } finally {
        Pop-Location
    }
}

# Keep local overrides on repeat runs. API credentials are supplied by the operator.
$webEnv = Join-Path $PSScriptRoot 'web/.env'
if (-not (Test-Path -LiteralPath $webEnv)) {
    [IO.File]::WriteAllText($webEnv, "VITE_API_URL=http://localhost:8080", [Text.UTF8Encoding]::new($false))
}
if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'api/.env'))) {
    Write-Warning 'Create api/.env before initializing the database.'
}
Write-Host "Setup complete!"
