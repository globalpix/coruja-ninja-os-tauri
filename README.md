# Coruja Ninja OS

> Sua voz, seu agente, seu cérebro. Interface de voz acessível que une
> **OpenJarvis** (voz local) + **Hermes Agent** (orquestração) +
> **Segundo Cérebro** (Obsidian).

## O problema

Achar o botão de microfone do Telegram é lento para quem depende de ampliação
de tela. A voz existe no computador, mas não está onde a mão chega.

## O que este projeto faz

Falar **"e aí, Major"** e conversar. Ela responde por voz com o clone da Major,
verifica o estado do sistema **antes** de dizer que está tudo bem, e anota no
segundo cérebro quando você pede.

## Estado

**Desenvolvimento ativo.** Security + Tests + CI/CD pipeline implementado.

## Documentos

- [`docs/concepts_brief.md`](docs/concepts_brief.md) — brief do conceito, com as decisões e o que ficou fora do MVP
- [`docs/API.md`](docs/API.md) — documentação completa da API (Tauri + Hermes)
- [`docs/spec/`](docs/spec/) — a especificação, seção por seção
- [`SECURITY.md`](SECURITY.md) — política de segurança e relato de vulnerabilidades

## Estrutura

Monorepo: cada programa **novo** mora em `apps/`, com um trabalho só. `app/` e
`mobile/` ficam na raiz até o card que os move.

- [`apps/`](apps/README.md) — `harness-adapter`, `kanban`, `bibliotecario`
- `app/` — Mission Control, o painel (Next.js, porta 3901)
- `src-tauri/` — Backend Rust/Tauri v2 (desktop app)
- `docs/` — Documentação e especificações

## Pilares

1. **Performance** — o critério mais importante
2. **Usabilidade**
3. **Customização**
4. **Resultado**

## Princípios de acessibilidade

- **Não usa leitor de tela — usa a lupa (Zoom) do Windows.** O critério é ser **legível e ampliável**, não navegável por leitor.
- **Acessibilidade é primordial, mas não é o diferencial. O diferencial é ser modular.**
- Nunca transmitir informação apenas por cor, posição ou imagem.
- Contraste mínimo **7:1 (AAA)**, tamanho base **20px**, escalável a 200%.
- Foco visível **3px**, navegação só por teclado.
- Toda informação visual tem equivalente falado (comando de voz).

## Quick Start

### Pré-requisitos

- **Rust 1.82+** (`rustup default stable`)
- **Node.js 22+** (`nvm use 22`)
- **Windows 10/11** (target principal) ou Linux
- **VoiceStudio** instalado e rodando (para TTS)
- **Supabase CLI** (opcional, para desenvolvimento local)

### Instalação

```bash
# Clone
git clone https://github.com/globalpix/coruja-ninja-os.git
cd coruja-ninja-os

# Frontend dependencies
cd app && npm ci && cd ..

# Rust dependencies (auto on first build)
# No manual step needed - cargo fetches on build
```

### Desenvolvimento

```bash
# Terminal 1: Frontend dev server (porta 3901)
cd app && npm run dev

# Terminal 2: Tauri dev (hot reload Rust + Frontend)
cargo tauri dev
```

## 🔨 Scripts de Build (Novo - Simplificados)

Criei scripts para buildar sem dor de cabeça. São 3 arquivos na raiz:

| Script             | Plataforma             | Uso                  |
| ------------------ | ---------------------- | -------------------- |
| `build.ps1`      | Windows (PowerShell)   | `.\build.ps1`      |
| `build-linux.sh` | Linux/WSL (bash)       | `./build-linux.sh` |
| `build.sh`       | Unificado (detecta SO) | `./build.sh both`  |

### Comandos Rápidos

**PowerShell (Windows):**

```powershell
# Build Windows completo
.\build.ps1

# Rápido (sem limpar, sem instalar deps)
.\build.ps1 --skip-clean --skip-deps
```

**Bash (WSL/Linux):**

```bash
# Build os dois (Windows + Linux)
./build.sh both

# Só Linux, rápido
./build.sh linux --skip-clean --skip-deps

# Build Linux direto
./build-linux.sh --skip-clean --skip-deps
```

### O Que Cada Script Faz

| Etapa                   | Descrição                                                                   |
| ----------------------- | ----------------------------------------------------------------------------- |
| **Limpeza**       | Apaga `.next/`, `target/`, `node_modules/.cache`                        |
| **Dependências** | Roda `pnpm install --frozen-lockfile` (só se `node_modules` não existe) |
| **Build Tauri**   | Roda `pnpm tauri build` (compila Rust + Next.js + empacota)                 |

### Opções

| Flag             | Efeito                               |
| ---------------- | ------------------------------------ |
| `--skip-clean` | Pula limpeza (mais rápido)          |
| `--skip-deps`  | Pula `pnpm install` (mais rápido) |

### Binários Gerados

```
app/src-tauri/target/release/bundle/
├── nsis/           # Windows .exe (NSIS installer)
├── msi/            # Windows .msi
├── appimage/       # Linux .AppImage
├── deb/            # Linux .deb (Ubuntu/Debian)
└── tar.gz/         # Linux tarball genérico
```

---

## 🔧 Build de Produção (Original)

```bash
# Build frontend
cd app && npm run build && cd ..

# Build Tauri (release otimizado)
cargo tauri build --release

# Binário final em: src-tauri/target/release/coruja.exe (Windows)
# ou src-tauri/target/release/coruja (Linux)
```

## Testes

### Testes Rust (Unit + Integration)

```bash
# Todos os testes
cargo test --all-features

# Apenas unit tests
cargo test --lib --all-features

# Apenas integration tests
cargo test --test integration --all-features

# Com output detalhado
cargo test --all-features -- --nocapture
```

### Testes Frontend (React Testing Library + Jest)

```bash
cd app

# Todos os testes
npm test

# Modo watch
npm test:watch

# Com coverage
npm test:coverage

# Apenas acessibilidade
npm test:a11y
```

### Testes de Integração (WebSocket + REST)

```bash
# Requer frontend buildado e backend rodando
cd app && npm run build && cd ..
cargo build --release
cargo test --test integration --all-features -- websocket rest
```

### Testes de Acessibilidade

```bash
# axe-core (automatizado)
cd app && npm test:a11y

# High Contrast Mode - testar manualmente no Windows:
# 1. Ativar "Modo de alto contraste" (Win+U → Contraste)
# 2. Abrir app e verificar: sem perda de informação, foco visível
# 3. Testar com Zoom 200% (Win + '+')

# NVDA Smoke Test - testar manualmente:
# 1. Instalar NVDA (gratuito)
# 2. Navegar por todo o app só com Tab/Setas
# 3. Verificar: títulos anunciados, labels de formulário, estados
```

### Security Tests

```bash
# Cargo audit (vulnerabilidades)
cargo audit --deny warnings

# Cargo deny (licenças, duplicatas, advisories)
cargo deny check all

# TruffleHog (segredos no código)
trufflehog filesystem --directory=. --fail

# Git-secrets (segredos no histórico)
git secrets --scan-history

# Binary scan (strings no .exe)
strings target/release/coruja.exe | grep -iE "api[_-]?key|secret|token|password"
```

### SBOM Generation

```bash
# CycloneDX SBOM
cargo cyclonedx -o sbom.json --format json
```

## CI/CD Pipeline

O pipeline roda no GitHub Actions (`.github/workflows/ci.yml`):

### Stages

1. **Security Scan** (ubuntu-latest)

   - cargo audit
   - cargo deny
   - truffleHog + git-secrets
   - SBOM generation
2. **Rust Tests** (ubuntu-latest + windows-latest)

   - fmt + clippy
   - unit + integration tests
   - Release build
   - Binary security scan
3. **Frontend Tests** (ubuntu-latest)

   - TypeScript check
   - Jest unit tests
   - axe-core accessibility
   - Build
4. **Integration Tests** (ubuntu-latest)

   - WebSocket round-trip
   - REST CRUD (MSW)
   - Widget tests (hotkey, mic, STT)
5. **Release** (tags `v*` on ubuntu + windows)

   - Release build
   - Binary scan
   - SHA256 checksums
   - GitHub Release upload
6. **Documentation** (ubuntu-latest)

   - Rust docs (`cargo doc`)
   - README/SECURITY/API checks

### Artifacts

- **SBOM**: `sbom.json` (90 dias)
- **Binaries**: `coruja-<target>` (7 dias)
- **Frontend build**: `frontend-build` (7 dias)
- **Rust docs**: `rust-docs` (30 dias)

## Configuração

### Variáveis de Ambiente

```bash
# app/.env.local (não commitar)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
TAURI_DEV_SERVER_URL=http://localhost:3901
```

### Tauri Config

Edite `src-tauri/tauri.conf.json`:

- `identifier`: `com.coruja.ninja`
- `build.frontendDist`: `../app/out`
- `build.devUrl`: `http://localhost:3901`
- `plugins.fs.scope`: Diretórios permitidos
- `plugins.shell.scope`: Comandos permitidos

### Cargo Features

```bash
# Features disponíveis
cargo build --features cli,test
```

## Troubleshooting

### "cargo tauri dev" falha

- Verificar se `app` roda na porta 3901: `curl http://localhost:3901`
- Linux: instalar deps `sudo apt install libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev`

### "Microfone não funciona"

- Verificar permissões do Windows: Configurações → Privacidade → Microfone
- VoiceStudio deve estar rodando antes do Coruja

### "Testes de acessibilidade falham"

- Verificar contraste 7:1 no `globals.css`
- `focus-visible` com 3px outline
- Sem `color-only` indicators

### "Binary scan encontra falsos positivos"

- Strings como "password" em comentários/strings de erro são OK
- Apenas credenciais reais (API keys, tokens) são problema

## Contribuindo

1. Fork → Branch → Commit → PR
2. `cargo fmt && cargo clippy` antes de commit
3. Testes passam: `cargo test && cd app && npm test`
4. Security clean: `cargo audit && cargo deny check all`
5. Documentar mudanças no `CHANGELOG.md`

## Licença

MIT OR Apache-2.0 — veja `LICENSE` (a criar).
