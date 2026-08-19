$ErrorActionPreference = "Continue"

Write-Host "Checking simulator..."
try {
  Invoke-RestMethod -Uri "http://127.0.0.1:8000/health"
} catch {
  Write-Host "Simulator is not responding on http://127.0.0.1:8000"
}

Write-Host "Checking Expo Metro..."
try {
  $response = Invoke-WebRequest -Uri "http://127.0.0.1:8081" -UseBasicParsing
  Write-Host "Expo Metro HTTP status:" $response.StatusCode
} catch {
  Write-Host "Expo Metro is not responding on http://127.0.0.1:8081"
}
