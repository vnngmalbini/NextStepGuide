import sharp from 'sharp'
import { fileURLToPath } from 'node:url'
const [source, slug] = process.argv.slice(2)
if (!source || !/^[a-z0-9-]+$/.test(slug || '')) throw new Error('Usage: node scripts/generate-career-variants.mjs <original-file> <slug>')
// Never set height, fit:cover, or extract: every responsive size keeps the entire composition.
for (const width of [384, 640]) {
  await sharp(source, { limitInputPixels: 120000000 }).rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 88 }).toFile(fileURLToPath(new URL(`../public/images/careers/${slug}-${width}.webp`, import.meta.url)))
}
