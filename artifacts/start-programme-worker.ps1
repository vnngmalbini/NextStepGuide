$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$backendPath = Join-Path $projectRoot 'Backend'
$pythonPath = Join-Path $backendPath 'venv\Scripts\python.exe'
$runningWorker = Get-CimInstance Win32_Process -Filter "name='python.exe'" | Where-Object {
    $_.CommandLine -like '*programme_import_worker*--loop*' -and $_.ExecutablePath -eq $pythonPath
}
if ($runningWorker) {
    Write-Output 'A programme import worker is already running for this environment.'
    exit 0
}
$workerProcess = Start-Process -FilePath $pythonPath -ArgumentList @('-u', 'manage.py', 'programme_import_worker', '--loop', '--workers', '4', '--batch-size', '4') -WorkingDirectory $backendPath -WindowStyle Hidden -RedirectStandardOutput (Join-Path $backendPath 'programme-worker.log') -RedirectStandardError (Join-Path $backendPath 'programme-worker-error.log') -PassThru
Write-Output "Started local programme worker (process $($workerProcess.Id)). Production hosting still needs its own supervised worker."
