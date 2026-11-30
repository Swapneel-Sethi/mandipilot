$ErrorActionPreference = "Stop"

Set-Location "$PSScriptRoot/web"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw "Node.js is required. Install Node.js 20 or newer."
}

Write-Host "Installing web dependencies..."
npm install

Write-Host "Running production build check..."
npm run build

Write-Host "Starting MandiPilot at http://127.0.0.1:3000"
npm run dev -- --hostname 127.0.0.1 --port 3000
