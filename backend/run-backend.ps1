<#
.SYNOPSIS
    Loads backend/.env into the process environment and starts the Spring Boot
    AI Chatbot backend using cached Maven Wrapper binaries (no global `mvn` required).
#>
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

# Load .env variables into process env so SPRING_PROFILES_ACTIVE=supabase activates immediately
$envFile = Join-Path $PSScriptRoot ".env"
if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $idx = $line.IndexOf("=")
            $name = $line.Substring(0, $idx).Trim()
            $value = $line.Substring($idx + 1).Trim()
            if ($name) {
                if ($name -eq "MAIL_PASSWORD") {
                    $value = $value -replace '\s+', ''
                }
                [System.Environment]::SetEnvironmentVariable($name, $value, "Process")
            }
        }
    }
    Write-Host "Loaded dev environment variables from backend\.env" -ForegroundColor Green
}

# Prefer global mvn if installed, otherwise use already-cached Maven from ~/.m2/wrapper/dists
$mvnCmd = Get-Command mvn -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1
if (-not $mvnCmd) {
    $mvnCmd = Get-ChildItem -Path "$env:USERPROFILE\.m2\wrapper\dists" -Recurse -Filter "mvn.cmd" -ErrorAction SilentlyContinue |
        Where-Object { $_.FullName -match "3\.9\." } |
        Sort-Object FullName -Descending |
        Select-Object -ExpandProperty FullName -First 1
}

if (-not $mvnCmd) {
    Write-Error "Could not find Maven on PATH or in $env:USERPROFILE\.m2\wrapper\dists. Please install Apache Maven or run from Eclipse."
    exit 1
}

Write-Host "Using Maven: $mvnCmd" -ForegroundColor Cyan
Write-Host "Active Spring profile: $env:SPRING_PROFILES_ACTIVE" -ForegroundColor Cyan
& $mvnCmd spring-boot:run
