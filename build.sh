#!/bin/bash
# Unified build script - detects OS and runs appropriate build
# Usage: ./build.sh [windows|linux|both] [--skip-clean] [--skip-deps]

set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPT_DIR="$PROJECT_ROOT"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

log_info() { echo -e "${CYAN}$1${NC}"; }
log_warn() { echo -e "${YELLOW}$1${NC}"; }
log_error() { echo -e "${RED}$1${NC}"; }
log_ok() { echo -e "${GREEN}$1${NC}"; }

show_help() {
    cat << EOF
${CYAN}Coruja Ninja OS - Unified Build Script${NC}
${CYAN}=========================================${NC}

Usage: ./build.sh [TARGET] [OPTIONS]

TARGET:
  windows   Build only Windows (runs .ps1 via pwsh)
  linux     Build only Linux (runs .sh)
  both      Build both Windows and Linux (default)

OPTIONS:
  --skip-clean    Skip cache cleanup
  --skip-deps     Skip dependency installation
  --help          Show this help

EXAMPLES:
  ./build.sh                    # Build both
  ./build.sh windows            # Build only Windows
  ./build.sh linux --skip-clean # Build Linux, skip cleanup
  ./build.sh both --skip-deps   # Build both, skip deps install

NOTE: 
- On Windows: Run in PowerShell (right-click > Run with PowerShell)
- On WSL/Linux: Run in bash terminal
- For 'both', run from WSL (it will call PowerShell for Windows build)
EOF
}

# Detect OS
detect_os() {
    case "$(uname -s)" in
        Linux*)     echo "linux" ;;
        MINGW*|MSYS*|CYGWIN*) echo "windows" ;;
        *)          echo "unknown" ;;
    esac
}

# Build Windows
build_windows() {
    log_info "\n🪟 Building Windows..."
    
    if command -v pwsh &> /dev/null; then
        pwsh -File "$PROJECT_ROOT/build-windows.ps1" "$@"
    elif command -v powershell &> /dev/null; then
        powershell -File "$PROJECT_ROOT/build-windows.ps1" "$@"
    else
        log_error "PowerShell not found! Cannot build Windows from Linux."
        log_warn "Run build-windows.ps1 directly on Windows."
        return 1
    fi
}

# Build Linux
build_linux() {
    log_info "\n🐧 Building Linux..."
    bash "$PROJECT_ROOT/build-linux.sh" "$@"
}

# Main
TARGET="${1:-both}"
SKIP_CLEAN=false
SKIP_DEPS=false

# Parse args
for arg in "$@"; do
    case $arg in
        windows|linux|both) TARGET="$arg" ;;
        --skip-clean) SKIP_CLEAN=true ;;
        --skip-deps) SKIP_DEPS=true ;;
        --help) show_help; exit 0 ;;
    esac
done

ARGS=()
[ "$SKIP_CLEAN" = true ] && ARGS+=("--skip-clean")
[ "$SKIP_DEPS" = true ] && ARGS+=("--skip-deps")

echo -e "${CYAN}🔨 Coruja Ninja OS - Unified Build${NC}"
echo -e "${CYAN}===================================${NC}"
echo -e "Target: ${YELLOW}$TARGET${NC}"

case $TARGET in
    windows)
        build_windows "${ARGS[@]}"
        ;;
    linux)
        build_linux "${ARGS[@]}"
        ;;
    both)
        log_info "\n🔨 Building BOTH Windows and Linux..."
        build_windows "${ARGS[@]}"
        build_linux "${ARGS[@]}"
        ;;
    *)
        log_error "Target inválido: $TARGET"
        show_help
        exit 1
        ;;
esac

log_ok "\n🎉 Build(s) concluído(s) com sucesso!"
log_info "\nBinários gerados:"
find "$PROJECT_ROOT/app/src-tauri/target/release/bundle" -type f \( -name "*.exe" -o -name "*.AppImage" -o -name "*.deb" -o -name "*.tar.gz" -o -name "*.msi" \) 2>/dev/null | while read file; do
    size_mb=$(du -m "$file" 2>/dev/null | cut -f1)
    echo "  • $file (${size_mb} MB)"
done
