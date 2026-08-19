$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$sim = Join-Path $root "simulation-service"

Write-Host "Starting Tiyende simulator on http://127.0.0.1:8000"
Start-Process -FilePath "powershell" -ArgumentList "-NoProfile -Command cd '$sim'; .\.venv\Scripts\uvicorn app.main:app --host 0.0.0.0 --port 8000" -WindowStyle Hidden

Write-Host "Starting Expo Metro on LAN at http://192.168.0.100:8081"
Start-Process -FilePath "powershell" -ArgumentList "-NoProfile -NoExit -Command cd '$root'; `$env:REACT_NATIVE_PACKAGER_HOSTNAME='192.168.0.100'; npx expo start --lan --clear --port 8081"

Write-Host "Tiyende dev stack is starting. Open Expo Go and connect to exp://192.168.0.100:8081."
