#!/bin/bash
# Build script for Coruja Ninja OS - Linux build (WSL)
# Cleans cache, removes old builds, installs deps, and builds Tauri app for Linux

set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$PROJECT_ROOT/app"
TAURI_DIR="$APP_DIR/src-tauri"
OUT_DIR="$TAURI_DIR/target/release/bundle"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

log_info() { echo -e "${CYAN}$1${NC}"; }
log_warn() { echo -e "${YELLOW}$1${NC}"; }
log_error() { echo -e "${RED}$1${NC}"; }
log_ok() { echo -e "${GREEN}$1${NC}"; }

SKIP_CLEAN=false
SKIP_DEPS=false

# Parse args
for arg in "$@"; do
    case $arg in
        --skip-clean) SKIP_CLEAN=true ;;
        --skip-deps) SKIP_DEPS=true ;;
    esac
done

echo -e "${CYAN}🔨 Coruja Ninja OS - Linux Build${NC}"
echo -e "${CYAN}=====================================${NC}"

clean() {
    echo -e "\n${YELLOW}🧹 Limpando cache e builds antigos...${NC}"
    
    # Next.js cache
    if [ -d "$APP_DIR/.next" ]; then
        rm -rf "$APP_DIR/.next"
        log_ok "  ✓ .next removido"
    fi
    
    # Node modules cache
    if [ -d "$APP_DIR/node_modules/.cache" ]; then
        rm -rf "$APP_DIR/node_modules/.cache"
        log_ok "  ✓ node_modules/.cache removido"
    fi
    
    # Tauri build cache
    if [ -d "$TAURI_DIR/target" ]; then
        rm -rf "$TAURI_DIR/target"
        log_ok "  ✓ target/ removido"
    fi
    
    log_ok "  ✅ Limpeza concluída"
}

install_deps() {
    echo -e "\n${YELLOW}📦 Instalando dependências...${NC}"
    cd "$APP_DIR"
    
    if [ ! -d "node_modules" ]; then
        log_warn "  Instalando node_modules..."
        pnpm install --frozen-lockfile
    else
        log_warn "  node_modules já existe, pulando..."
    fi
    
    # Ensure Tauri CLI is installed
    if ! command -v cargo-tauri &> /dev/null; then
        log_warn "  Instalando Tauri CLI..."
        cargo install tauri-cli --locked
    fi
    
    log_ok "  ✅ Dependências OK"
}

build() {
    echo -e "\n${CYAN}🚀 Iniciando build Tauri (Linux)...${NC}"
    cd "$APP_DIR"
    
    local start_time=$(date +%s)
    
    pnpm tauri build
    
    local end_time=$(date +%s)
    local duration=$(( (end_time - start_time) / 60 ))
    
    echo -e "\n${GREEN}✅ Build concluído em ${duration} minutos!${NC}"
    
    # Show output location
    echo -e "\n${CYAN}📦 Binários gerados:${NC}"
    find "$TAURI_DIR/target/release/bundle" -type f \( -name "*.AppImage" -o -name "*.deb" -o -name "*.tar.gz" \) 2>/dev/null | while read file; do
        size_mb=$(du -m "$file" | cut -f1)
        echo "  • $file (${size_mb} MB)"
    done
}

# Parse args
SKIP_CLEAN=false
SKIP_DEPS=false
for arg in "$@"; do
    case $arg in
        --skip-clean) SKIP_CLEAN=true ;;
        --skip-deps) SKIP_DEPS=true ;;
    esac
done

# Main
set -e
trap 'echo -e "\n${RED}💥 Falha: $?${NC}"; exit 1' ERR

if [ "$SKIP_CLEAN" = false ]; then clean; fi
if [ "$SKIP_DEPS" = false ]; then install_deps; fi

echo -e "\n${CYAN}🚀 Iniciando build Tauri (Linux)...${NC}"
cd "$APP_DIR"
start_time=$(date +%s)

pnpm tauri build

end_time=$(date +%s)
duration=$(( (end_time - start_time) / 60 ))

echo -e "\n${GREEN}✅ Build Linux concluído em $((duration)) minutos!${NC}"

# Show output
echo -e "\n${CYAN}📦 Binários gerados:${NC}"
find "$TAURI_DIR/target/release/bundle" -type f \( -name "*.AppImage" -o -name "*.deb" -o -name "*.tar.gz" \) 2>/dev/null | while read file; do
    size_mb=$(du -m "$file" | cut -f1)
    echo "  • $file (${size_mb} MB)"
done

echo -e "\n${GREEN}🎉 Build Linux concluído com sucesso!${NC}"