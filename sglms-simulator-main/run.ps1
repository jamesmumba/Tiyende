$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$python = Join-Path $root ".venv\Scripts\python.exe"
if (-not (Test-Path $python)) {
  $python = "python"
}

& (Join-Path $root "stop.ps1")

Start-Process `
  -FilePath $python `
  -ArgumentList @("-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000") `
  -WorkingDirectory $root `
  -RedirectStandardOutput (Join-Path $root "api.log") `
  -RedirectStandardError (Join-Path $root "api.err.log") `
  -WindowStyle Hidden

Start-Sleep -Seconds 3

Start-Process `
  -FilePath $python `
  -ArgumentList @("-m", "streamlit", "run", "app.py", "--server.port", "8501", "--server.address", "127.0.0.1", "--server.headless", "true") `
  -WorkingDirectory $root `
  -RedirectStandardOutput (Join-Path $root "streamlit.log") `
  -RedirectStandardError (Join-Path $root "streamlit.err.log") `
  -WindowStyle Hidden

Start-Sleep -Seconds 3
Start-Process "http://127.0.0.1:8501"

Write-Host "API:       http://127.0.0.1:8000"
Write-Host "Dashboard: http://127.0.0.1:8501"
