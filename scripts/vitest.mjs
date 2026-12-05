/*
 * Runs Vitest from a working directory with an uppercase drive letter.
 *
 * On Windows, editors and terminals sometimes open the project as `d:\...`.
 * Vitest then resolves its own runner under both `d:` and `D:`, loads two
 * copies of it, and every suite fails before a single test runs with
 * "Cannot read properties of undefined (reading 'config')" or
 * "No test suite found". Vitest reads the cwd before it reads any config,
 * so this has to happen in a launcher rather than in vite.config.ts.
 */
import { spawn } from 'node:child_process'
import { join } from 'node:path'

const cwd = process.cwd()
const normalizedCwd = /^[a-z]:/.test(cwd) ? cwd[0].toUpperCase() + cwd.slice(1) : cwd
const vitestBin = join(normalizedCwd, 'node_modules', 'vitest', 'vitest.mjs')

const child = spawn(process.execPath, [vitestBin, ...process.argv.slice(2)], {
  cwd: normalizedCwd,
  stdio: 'inherit',
})

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal)
  process.exit(code ?? 1)
})
