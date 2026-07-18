$ErrorActionPreference = "Continue"

$root = (Split-Path -Parent $PSScriptRoot).ToLowerInvariant()
$serviceNames = @(
    "eureka-server",
    "api-gateway",
    "user-service",
    "product-catalog-service",
    "order-service",
    "payment-service",
    "notification-service",
    "product-recommendation-service"
)

$ports = @(5173, 8761, 8900, 8810, 8811, 8812, 8813, 8814, 8815)

Write-Host "Stopping project services..." -ForegroundColor Cyan

$projectProcesses = Get-CimInstance Win32_Process | Where-Object {
    $cmd = ($_.CommandLine + "").ToLowerInvariant()
    if (-not $cmd.Contains($root)) { return $false }
    foreach ($name in $serviceNames) {
        if ($cmd.Contains($name)) { return $true }
    }
    return $cmd.Contains("frontend") -and ($cmd.Contains("vite") -or $cmd.Contains("npm"))
}

foreach ($process in $projectProcesses) {
    try {
        Write-Host "[STOP] PID $($process.ProcessId) $($process.Name)"
        Stop-Process -Id $process.ProcessId -Force -ErrorAction Stop
    } catch {
        Write-Host "[WARN] Could not stop PID $($process.ProcessId): $($_.Exception.Message)" -ForegroundColor Yellow
    }
}

Start-Sleep -Seconds 2

foreach ($port in $ports) {
    $listeners = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
    foreach ($listener in $listeners) {
        try {
            Write-Host "[STOP] Port $port PID $($listener.OwningProcess)"
            Stop-Process -Id $listener.OwningProcess -Force -ErrorAction Stop
        } catch {
            Write-Host "[WARN] Could not stop port $port PID $($listener.OwningProcess): $($_.Exception.Message)" -ForegroundColor Yellow
        }
    }
}

Write-Host "Done." -ForegroundColor Green
