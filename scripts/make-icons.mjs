import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const assets = new URL('../assets/', import.meta.url)
const asset = (name) => fileURLToPath(new URL(name, assets))
const background = '#eee4ff'
const transparent = '#00000000'
const source = await sharp(asset('roleta-source.png')).trim({ background: transparent, threshold: 12 }).png().toBuffer()

const centered = async (size, markSize, fill, target) => {
  const mark = await sharp(source).resize(markSize, markSize, { fit: 'contain', background: transparent }).png().toBuffer()
  return sharp({ create: { width: size, height: size, channels: 4, background: fill } })
    .composite([{ input: mark, gravity: 'centre' }])
    .png({ compressionLevel: 9, palette: true, quality: 95 })
    .toFile(target)
}

const iconSize = 1024
await Promise.all([
  centered(256, 242, transparent, fileURLToPath(new URL('../public/simbolo-roleta.png', import.meta.url))),
  centered(iconSize, 720, background, asset('icon-only.png')),
  centered(iconSize, 710, transparent, asset('icon-foreground.png')),
  sharp({ create: { width: iconSize, height: iconSize, channels: 4, background } })
    .png({ palette: true }).toFile(asset('icon-background.png')),
  centered(2732, 480, '#faf6ff', asset('splash.png')),
])
