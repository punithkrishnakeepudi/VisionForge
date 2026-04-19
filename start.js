#!/usr/bin/env node
/**
 * VisionForge — Single-command launcher
 * Usage: node start.js [--dev] [--no-python]
 *
 * Starts:
 *   1. Node.js API server (server/index.js)
 *   2. Python inference bridge (python/bridge.py)
 *   3. Vite dev server (client/) in --dev mode
 */

import { spawn, execSync } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'
import os from 'os'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const DEV    = args.includes('--dev')
const NO_PY  = args.includes('--no-python')

const COLORS = {
  reset:  '\x1b[0m',
  dim:    '\x1b[2m',
  green:  '\x1b[32m',
  cyan:   '\x1b[36m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  blue:   '\x1b[34m',
  mag:    '\x1b[35m',
}

function log(prefix, color, msg) {
  console.log(`${color}[${prefix}]${COLORS.reset} ${msg}`)
}

function checkNodeVersion() {
  const [major] = process.versions.node.split('.').map(Number)
  if (major < 18) {
    console.error(`${COLORS.red}✗ Node.js >= 18 required. Current: ${process.versions.node}${COLORS.reset}`)
    process.exit(1)
  }
  log('Node', COLORS.green, `v${process.versions.node} ✓`)
}

function checkPython() {
  try {
    const ver = execSync('python3 --version 2>&1').toString().trim()
    const [, major, minor] = ver.match(/Python (\d+)\.(\d+)/) || []
    if (parseInt(major) < 3 || (parseInt(major) === 3 && parseInt(minor) < 10)) {
      log('Python', COLORS.yellow, `${ver} — recommend >= 3.10`)
    } else {
      log('Python', COLORS.green, `${ver} ✓`)
    }
    return true
  } catch {
    log('Python', COLORS.yellow, 'python3 not found — Python bridge will be skipped')
    return false
  }
}

function checkUltralytics() {
  try {
    execSync('python3 -c "import ultralytics" 2>/dev/null')
    log('ultralytics', COLORS.green, 'installed ✓')
    return true
  } catch {
    log('ultralytics', COLORS.yellow, 'not installed — run: pip install ultralytics')
    return false
  }
}

function spawnProc(name, color, cmd, cwd, env = {}) {
  const proc = spawn(cmd, { cwd, shell: true, env: { ...process.env, ...env }, stdio: 'pipe' })

  proc.stdout.on('data', (d) => {
    d.toString().split('\n').filter(Boolean).forEach(line =>
      console.log(`${color}[${name}]${COLORS.reset} ${COLORS.dim}${line}${COLORS.reset}`)
    )
  })

  proc.stderr.on('data', (d) => {
    d.toString().split('\n').filter(Boolean).forEach(line =>
      console.log(`${color}[${name}]${COLORS.reset} ${COLORS.red}${line}${COLORS.reset}`)
    )
  })

  proc.on('exit', (code, signal) => {
    if (signal !== 'SIGTERM' && code !== null && code !== 0) {
      log(name, COLORS.red, `Exited with code ${code}`)
    }
  })

  return proc
}

async function main() {
  console.log('\n')
  console.log('  ██╗   ██╗██╗███████╗██╗ ██████╗ ███╗   ██╗')
  console.log('  ██║   ██║██║██╔════╝██║██╔═══██╗████╗  ██║')
  console.log('  ██║   ██║██║███████╗██║██║   ██║██╔██╗ ██║')
  console.log('  ╚██╗ ██╔╝██║╚════██║██║██║   ██║██║╚██╗██║')
  console.log('   ╚████╔╝ ██║███████║██║╚██████╔╝██║ ╚████║')
  console.log('    ╚═══╝  ╚═╝╚══════╝╚═╝ ╚═════╝ ╚═╝  ╚═══╝')
  console.log(`  ${COLORS.cyan}FORGE${COLORS.reset}  — Open-source computer vision platform\n`)

  // ── Preflight checks ─────────────────────────────────────────────
  checkNodeVersion()
  const hasPython = checkPython()
  if (hasPython && !NO_PY) checkUltralytics()

  // ── Install server deps if needed ────────────────────────────────
  const serverNM = path.join(__dirname, 'server/node_modules')
  if (!fs.existsSync(serverNM)) {
    log('Setup', COLORS.cyan, 'Installing server dependencies...')
    execSync('npm install', { cwd: path.join(__dirname, 'server'), stdio: 'inherit' })
  }

  const clientNM = path.join(__dirname, 'client/node_modules')
  if (!fs.existsSync(clientNM)) {
    log('Setup', COLORS.cyan, 'Installing client dependencies...')
    execSync('npm install', { cwd: path.join(__dirname, 'client'), stdio: 'inherit' })
  }

  const procs = []

  // ── 1. API Server ────────────────────────────────────────────────
  log('Server', COLORS.blue, 'Starting Node.js API server...')
  const serverEnv = { PORT: '7071', DATA_DIR: path.join(__dirname, 'data'), NODE_ENV: DEV ? 'development' : 'production' }
  const serverProc = spawnProc('Server', COLORS.blue, 'node index.js', path.join(__dirname, 'server'), serverEnv)
  procs.push(serverProc)

  await new Promise(r => setTimeout(r, 1500))

  // ── 2. Python Bridge ─────────────────────────────────────────────
  if (hasPython && !NO_PY) {
    log('Python', COLORS.mag, 'Starting Python inference bridge...')
    const pyProc = spawnProc('Python', COLORS.mag,
      'python3 bridge.py',
      path.join(__dirname, 'python'),
      { PYTHON_BRIDGE_PORT: '7072', DATA_DIR: path.join(__dirname, 'data') }
    )
    procs.push(pyProc)
  }

  // ── 3. Client (dev mode) ─────────────────────────────────────────
  if (DEV) {
    log('Client', COLORS.cyan, 'Starting Vite dev server...')
    const clientProc = spawnProc('Client', COLORS.cyan,
      'npm run dev -- --port 7074 --strictPort',
      path.join(__dirname, 'client')
    )
    procs.push(clientProc)
  }

  await new Promise(r => setTimeout(r, 2000))

  console.log('\n' + '─'.repeat(56))
  console.log(`  ${COLORS.green}✓${COLORS.reset} VisionForge is running!`)
  console.log(`  ${COLORS.cyan}→${COLORS.reset} Frontend:  http://localhost:${DEV ? 7074 : 7071}`)
  console.log(`  ${COLORS.cyan}→${COLORS.reset} API:       http://localhost:7071/api`)
  if (!NO_PY && hasPython) {
    console.log(`  ${COLORS.cyan}→${COLORS.reset} Python:    http://localhost:7072`)
  }
  console.log('─'.repeat(56) + '\n')

  // ── Graceful shutdown ────────────────────────────────────────────
  const shutdown = () => {
    log('System', COLORS.yellow, 'Shutting down...')
    procs.forEach(p => p.kill('SIGTERM'))
    setTimeout(() => process.exit(0), 1000)
  }
  process.on('SIGINT',  shutdown)
  process.on('SIGTERM', shutdown)
}

main().catch((err) => {
  console.error(COLORS.red + 'Fatal error:', err.message + COLORS.reset)
  process.exit(1)
})
