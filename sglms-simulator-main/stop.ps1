$ErrorActionPreference = "SilentlyContinue"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$patterns = @(
  "*$root*.venv*uvicorn main:app*",
  "*$root*.venv*streamlit run app.py*",
  "*$root*uvicorn main:app*",
  "*$root*streamlit run app.py*"
)

Get-CimInstance Win32_Process |
  Where-Object {
    $commandLine = $_.CommandLine
    $patterns | Where-Object { $commandLine -like $_ }
  } |
  ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force
  }

Write-Host "Stopped simulator processes for $root"
