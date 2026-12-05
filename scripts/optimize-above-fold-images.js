/*
 * Generates the right-sized derivatives for images visible on first paint.
 *
 *   npm install --no-save sharp
 *   node scripts/optimize-above-fold-images.js
 *
 * - Hero portrait: profile-2026.webp is 800px wide but renders at about
 *   300 CSS px. 400w and 600w variants let `srcset` pick a file that matches
 *   the device instead of always shipping the 800px original.
 * - Navbar logo: icon-192.png (44 KB) renders at 32 CSS px. A 96px WebP
 *   covers up to 3x displays at a fraction of the size. icon-192.png itself
 *   stays untouched because the PWA manifest needs it.
 *
 * Re-run whenever profile-2026.* or icon-192.png changes.
 */
import sharp from 'sharp'
import { statSync } from 'node:fs'

const jobs = [
  { input: 'public/profile-2026.webp', output: 'public/profile-2026-400.webp', width: 400, quality: 78 },
  { input: 'public/profile-2026.webp', output: 'public/profile-2026-600.webp', width: 600, quality: 78 },
  { input: 'public/icon-192.png', output: 'public/logo-96.webp', width: 96, quality: 85 },
]

for (const { input, output, width, quality } of jobs) {
  await sharp(input).resize({ width, withoutEnlargement: true }).webp({ quality, effort: 6 }).toFile(output)
  const before = statSync(input).size
  const after = statSync(output).size
  console.log(`${output}: ${(after / 1024).toFixed(1)} KB (source ${(before / 1024).toFixed(1)} KB)`)
}
