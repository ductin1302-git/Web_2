$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$javaHome = "C:\Program Files\Java\jdk-21"
$env:JAVA_HOME = $javaHome
$env:PATH = "$javaHome\bin;$env:PATH"

function Test-PortInUse {
    param([int]$Port)
    return [bool](Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)
}

function Start-ServiceIfNeeded {
    param(
        [string]$Name,
        [string]$Folder,
        [int]$Port,
        [int]$WaitSeconds = 3
    )

    if (Test-PortInUse -Port $Port) {
        Write-Host "[SKIP] $Name is already running on port $Port" -ForegroundColor Yellow
        return
    }

    Write-Host "[START] $Name on port $Port" -ForegroundColor Cyan
    $workDir = Join-Path $root $Folder
    $logPath = Join-Path $root "$Folder-run.log"
    $errPath = Join-Path $root "$Folder-run.err.log"
    $cmd = "set `"JAVA_HOME=$javaHome`" && set `"PATH=$javaHome\bin;%PATH%`" && `"$workDir\mvnw.cmd`" spring-boot:run"
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c", $cmd -WorkingDirectory $workDir -RedirectStandardOutput $logPath -RedirectStandardError $errPath -WindowStyle Hidden
    Start-Sleep -Seconds $WaitSeconds
}

function Start-FrontendIfNeeded {
    $port = 5173
    if (Test-PortInUse -Port $port) {
        Write-Host "[SKIP] Frontend is already running on port $port" -ForegroundColor Yellow
        return
    }

    Write-Host "[START] Frontend on port $port" -ForegroundColor Cyan
    $workDir = Join-Path $root "frontend"
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "npm.cmd run dev -- --host 127.0.0.1 > vite-run.log 2>&1" -WorkingDirectory $workDir -WindowStyle Hidden
}

Start-ServiceIfNeeded -Name "Eureka Server" -Folder "eureka-server" -Port 8761 -WaitSeconds 12
Start-ServiceIfNeeded -Name "User Service" -Folder "user-service" -Port 8811
Start-ServiceIfNeeded -Name "Product Catalog Service" -Folder "product-catalog-service" -Port 8810
Start-ServiceIfNeeded -Name "Order Service" -Folder "order-service" -Port 8813
Start-ServiceIfNeeded -Name "Payment Service" -Folder "payment-service" -Port 8814
Start-ServiceIfNeeded -Name "Notification Service" -Folder "notification-service" -Port 8815
Start-ServiceIfNeeded -Name "Recommendation Service" -Folder "product-recommendation-service" -Port 8812
Start-ServiceIfNeeded -Name "API Gateway" -Folder "api-gateway" -Port 8900 -WaitSeconds 5
Start-FrontendIfNeeded

Write-Host ""
Write-Host "Done. Use stop-all.bat before restarting everything from scratch." -ForegroundColor Green
Write-Host "Frontend: http://localhost:5173"
Write-Host "Gateway:  http://localhost:8900"
