<#>
.SYNOPSIS
    Build script for Coruja Ninja OS - Windows native build
.DESCRIPTION
    Cleans cache, removes old builds, installs deps, and builds Tauri app for Windows
#>

param(
    [switch]$SkipDeps,
    [switch]$SkipClean
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Definition
$AppDir = Join-Path $ProjectRoot "app"
$TauriDir = Join-Path $AppDir "src-tauri"
$OutDir = Join-Path $TauriDir "target\release\bundle"

Write-Host "🔨 Coruja Ninja OS - Windows Build" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan

# Clean function
function Invoke-Clean {
    Write-Host "`n🧹 Limpando cache e builds antigos..." -ForegroundColor Yellow
    
    # Next.js cache
    if (Test-Path (Join-Path $AppDir ".next")) {
        Remove-Item -Recurse -Force (Join-Path $AppDir ".next") -ErrorAction SilentlyContinue
        Write-Host "  ✓ .next removido"
    }
    
    # Node modules cache
    if (Test-Path (Join-Path $AppDir "node_modules\.cache")) {
        Remove-Item -Recurse -Force (Join-Path $AppDir "node_modules\.cache") -ErrorAction SilentlyContinue
        Write-Host "  ✓ node_modules/.cache removido"
    }
    
    # Tauri build cache
    if (Test-Path (Join-Path $TauriDir "target")) {
        Remove-Item -Recurse -Force (Join-Path $TauriDir "target") -ErrorAction SilentlyContinue
        Write-Host "  ✓ target/ removido"
    }
    
    # Cargo cache (optional - keeps it for faster rebuilds)
    # if (Test-Path "$env:USERPROFILE\.cargo\registry\cache") {
    #     Remove-Item -Recurse -Force "$env:USERPROFILE\.cargo\registry\cache" -ErrorAction SilentlyContinue
    # }
    
    Write-Host "  ✅ Limpeza concluída" -ForegroundColor Green
}

# Install dependencies
function Invoke-InstallDeps {
    Write-Host "`n📦 Instalando dependências..." -ForegroundColor Yellow
    Set-Location $AppDir
    
    if (-not (Test-Path "node_modules")) {
        Write-Host "  Instalando node_modules..." -ForegroundColor Yellow
        pnpm install --frozen-lockfile
    } else {
        Write-Host "  node_modules já existe, pulando..." -ForegroundColor Gray
    }
    
    # Ensure Tauri CLI is installed
    if (-not (Get-Command "cargo-tauri" -ErrorAction SilentlyContinue)) {
        Write-Host "  Instalando Tauri CLI..." -ForegroundColor Yellow
        cargo install tauri-cli --locked
    }
    
    Write-Host "  ✅ Dependências OK" -ForegroundColor Green
}

# Build Tauri app
function Invoke-Build {
    Write-Host "`n🚀 Iniciando build Tauri (Windows)..." -ForegroundColor Cyan
    Set-Location $AppDir
    
    $startTime = Get-Date
    
    try {
        pnpm tauri build
        
        $endTime = Get-Date
        $duration = $endTime - $startTime
        
        Write-Host "`n✅ Build concluído em $($duration.TotalMinutes.ToString('F1')) minutos!" -ForegroundColor Green
        
        # Show output location
        $outFiles = Get-ChildItem -Path (Join-Path $TauriDir "target\release\bundle") -Recurse -Filter "*.exe" -ErrorAction SilentlyContinue
        if ($outFiles) {
            Write-Host "`n📦 Instaladores gerados:" -ForegroundColor Cyan
            foreach ($file in $outFiles) {
                $sizeMB = [math]::Round($file.Length / 1MB, 1)
                Write-Host "  • $($file.FullName) ($sizeMB MB)" -ForegroundColor White
            }
        }
    }
    catch {
        Write-Host "`n❌ Erro no build: $_" -ForegroundColor Red
        throw
    }
}

# Main
try {
    if (-not $SkipClean) { Invoke-Clean }
    if (-not $SkipDeps) { Invoke-InstallDeps }
    Invoke-Build
    
    Write-Host "`n🎉 Build Windows concluído com sucesso!" -ForegroundColor Green
}
catch {
    Write-Host "`n💥 Falha: $_" -ForegroundColor Red
    exit 1
}