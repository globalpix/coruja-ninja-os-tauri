# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 0.1.x   | :white_check_mark: |
| < 0.1   | :x:                |

## Reporting a Vulnerability

We take security seriously. If you discover a security vulnerability in Coruja Ninja OS, please report it responsibly.

### How to Report

**Do not create a public GitHub issue** for security vulnerabilities.

Instead, please report vulnerabilities by emailing: **security@coruja.ninja**

Include the following information:
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Any suggested fixes or mitigations
- Your contact information for follow-up

### Response Timeline

- **Acknowledgment**: Within 48 hours
- **Initial Assessment**: Within 5 business days
- **Fix Development**: Within 30 days for critical/high severity
- **Public Disclosure**: After fix is released, coordinated with reporter

## Security Measures

### Supply Chain Security

- **cargo-audit**: Automated vulnerability scanning on every CI run
- **cargo-deny**: License compliance, advisory checking, duplicate detection
- **SBOM Generation**: CycloneDX SBOM generated on every release
- **Dependency Pinning**: All dependencies pinned in Cargo.lock
- **Allowed Registries**: Only crates.io allowed by default

### Binary Security

- **Release Binary Scanning**: Automated `strings` analysis for secrets/tokens
- **No Hardcoded Secrets**: Zero-tolerance policy for credentials in code
- **Git-secrets + truffleHog**: Pre-commit and CI scanning for leaked secrets
- **Stripped Binaries**: Release builds use `strip = true`, `lto = "fat"`, `panic = "abort"`

### Runtime Security

- **CSP Headers**: Content Security Policy configured for Tauri webview
- **Capability-based Permissions**: Tauri 2 capabilities system for fine-grained access
- **FS Scope**: Restricted to `$APPDATA`, `$HOME`, `$DOCUMENTS` only
- **Shell Scope**: Allowlisted commands only (`whisper`, `git`)
- **No Node.js in Production**: Frontend served as static assets only

### Communication Security

- **Local-First Architecture**: Core functionality works offline
- **WebSocket/REST**: Only to user-configured endpoints (Hermes, Supabase)
- **No Telemetry**: Zero data collection by default
- **Voice Processing**: Local STT (Whisper) preferred; cloud only with explicit consent

### Access Control

- **Authentication**: Supabase Auth with RLS (Row Level Security)
- **Authorization**: Capability-based tokens, short-lived
- **Rate Limiting**: Applied at API gateway level
- **Input Validation**: Strict validation on all user inputs

## Threat Model

### Assets to Protect

1. **User Voice Data**: Audio recordings, transcripts
2. **Second Brain Content**: Obsidian vault, notes, embeddings
3. **Credentials**: API keys, tokens stored in OS keyring
4. **Conversation History**: Local Honcho/gbrain memory
5. **System Access**: Global hotkeys, microphone, filesystem

### Attack Vectors Mitigated

| Vector | Mitigation |
|--------|------------|
| Malicious dependency | cargo-audit, cargo-deny, SBOM review |
| Secret leakage | git-secrets, truffleHog, binary scan |
| XSS in webview | CSP, input sanitization, no `eval` |
| Path traversal | FS scope restrictions, path validation |
| Command injection | Shell allowlist, argument validation |
| Microphone eavesdropping | Explicit user activation, visual indicator |
| Auto-update hijacking | Signed releases, checksum verification |
| Supply chain compromise | Pinned deps, vendoring for critical deps |

## Secure Development Practices

### For Contributors

1. **Never commit secrets** - Use `.env.local` (gitignored) for local config
2. **Run security checks locally** - `cargo audit && cargo deny check all`
3. **Validate all inputs** - Both frontend and backend
4. **Use allowlists** - For shell commands, filesystem paths, network endpoints
5. **Follow least privilege** - Request minimal Tauri capabilities

### Code Review Checklist

- [ ] No hardcoded credentials or tokens
- [ ] Input validation on all user-facing APIs
- [ ] Proper error handling (no info leakage in errors)
- [ ] Capabilities requested are minimal
- [ ] Dependencies are necessary and maintained
- [ ] Tests cover security-relevant paths

## Incident Response

### Severity Levels

| Level | Criteria | Response |
|-------|----------|----------|
| Critical | RCE, data exfiltration, auth bypass | 24h hotfix, immediate disclosure |
| High | Privilege escalation, significant data leak | 72h fix, coordinated disclosure |
| Medium | Info disclosure, DoS, logic flaw | 30d fix, scheduled release |
| Low | Minor info leak, hardening opportunity | Next minor release |

### Process

1. **Detect** - Automated scanning, user reports, security research
2. **Triage** - Assess severity, impact, exploitability
3. **Fix** - Develop patch, test thoroughly
4. **Release** - Ship fix, update SBOM, publish advisory
5. **Postmortem** - Document root cause, improve defenses

## Compliance

- **No GDPR Personal Data** collected by default
- **Local-First**: User data never leaves machine without consent
- **Open Source**: Full transparency of code and dependencies
- **Reproducible Builds**: Planned for future releases

## Contact

- **Security Email**: security@coruja.ninja
- **PGP Key**: Available on request
- **Bug Bounty**: Not currently offered (open source project)

## Updates

This policy is reviewed quarterly. Last updated: 2026-12-08