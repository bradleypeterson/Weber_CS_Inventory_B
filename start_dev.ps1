Write-Host "Launching API and Web servers..."
# Give each server its own console and package directory, even when invoked elsewhere.
foreach ($package in 'api', 'web') {
    Start-Process powershell -WorkingDirectory (Join-Path $PSScriptRoot $package) `
        -ArgumentList '-NoProfile', '-NoExit', '-Command', 'npm.cmd run dev'
}
