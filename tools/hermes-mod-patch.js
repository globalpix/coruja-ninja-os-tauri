#!/usr/bin/env node
// Patch do Hermes Mod (cocktailpeanut/hermes-mod) para nao destruir skins.
// Uso: node hermes-mod-patch.js <pasta app do mod>   (onde vive server.js)
// Idempotente; faz backup server.js.bak-<timestamp> uma vez.
const fs = require('fs')
const path = require('path')

const dir = process.argv[2] || '.'
const file = path.join(dir, 'server.js')
const src = fs.readFileSync(file, 'utf8')

if (src.includes('MOD_PATCH_APPLIED')) {
  console.log('ja aplicado; nada a fazer')
  process.exit(0)
}

const banner = '// MOD_PATCH_APPLIED: preserva cores fora da lista e o customCSS\n'

// 1. COLOR_KEYS vira catalogo + uniao dinamica com as cores que vierem.
const colorsRe = /const COLOR_KEYS = \[[\s\S]*?\];/
if (!colorsRe.test(src)) {
  console.error('nao achei COLOR_KEYS; versao diferente do mod')
  process.exit(1)
}
// MOD_PATCH_APPLIED: preserva cores fora da lista e o customCSS
// execFile com array: sem shell, nada a injetar (o argumento e' constante).
const palette = require('child_process')
  .execFileSync(
    'python3',
    [
      '-c',
      "from hermes_cli.skin_engine import _BUILTIN_SKINS;print(' '.join(sorted(_BUILTIN_SKINS['default']['colors'])))"
    ],
    { encoding: 'utf8', cwd: process.env.HERMES_REPO || process.cwd() }
  )
  .trim()
  .split(/\s+/)
  .filter(Boolean)

const newKeys = `const COLOR_KEYS = ${JSON.stringify(palette)}`
const replaced = src.replace(colorsRe, newKeys)
if (replaced === src) { console.error("nao trocou COLOR_KEYS"); process.exit(1) }
let out = replaced

// 2. normalizeSkin: cores desconhecidas passam; customCSS e chaves de topo sobrevivem.
out = out.replace(
  /for \(const key of COLOR_KEYS\) \{\n([ \t]+)if \(colors\[key\]\) normalized\.colors\[key\] = String\(colors\[key\]\)/,
  'for (const key of Object.keys(colors)) {\n$1if (colors[key]) normalized.colors[key] = String(colors[key])'
)
const beforeColors = out;
if (out.indexOf('for (const key of COLOR_KEYS)') !== -1) {
  console.error('nao achei o filtro de cores em normalizeSkin')
  process.exit(1)
}

// customCSS: entra na saida (o Hermes le customCSS, cortado em 32 KiB)
out = out.replace(
  /    banner_hero: String\(source\.banner_hero \|\| ''\)\n  \}/,
  "    banner_hero: String(source.banner_hero || ''),\n    customCSS: String(source.customCSS || '').slice(0, 32768)\n  }"
)
if (!out.includes('customCSS: String(source.customCSS')) {
  console.error('nao achei onde inserir customCSS')
  process.exit(1)
}

fs.copyFileSync(file, `${file}.bak-${Date.now()}`)
fs.writeFileSync(file, banner + out)
console.log(`patch aplicado em ${file} (${palette.length} cores no catalogo)`)
