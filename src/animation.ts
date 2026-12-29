import { GIFEncoder, applyPalette, quantize } from 'gifenc'

type Layer = HTMLCanvasElement
type Scenes = { background: Layer; fronts: Layer; backs: Layer }
export const spreadCards = [420, 900, 1380].map((center) => ({ center, top: 218, width: 366, height: 612 }))

// Project a card rotating around its vertical axis. Sample the visible face in
// screen-space columns so that the near edge grows while the far edge recedes.
function flip(
  ctx: CanvasRenderingContext2D,
  scenes: Scenes,
  card: (typeof spreadCards)[number],
  t: number,
) {
  const { center, top, width, height } = card
  const angle = Math.PI * (t * t * (3 - 2 * t))
  const face = t < 0.5 ? scenes.fronts : scenes.backs
  const half = width / 2 + 3
  const mid = top + height / 2
  const tall = height + 6
  if (t === 0 || t === 1) {
    ctx.drawImage(
      face,
      center - half,
      mid - tall / 2,
      2 * half,
      tall,
      center - half,
      mid - tall / 2,
      2 * half,
      tall,
    )
    return
  }
  const cos = Math.abs(Math.cos(angle))
  const depth = (Math.sin(angle) * (t < 0.5 ? 1 : -1)) / 3400
  if (cos < 0.01) {
    ctx.fillStyle = '#f5d28d'
    ctx.fillRect(center - 2, mid - tall / 2, 4, tall)
    return
  }
  const left = (-half * cos) / (1 - half * depth)
  const right = (half * cos) / (1 + half * depth)
  const step = scenes.fronts.width / ctx.canvas.width
  const source = (x: number) => x / (cos - x * depth)
  for (let x = left; x < right; x += step) {
    const end = Math.min(right, x + step)
    const u = source(x)
    const projected = tall / (1 + u * depth)
    const y = mid - projected / 2
    ctx.drawImage(
      face,
      center + u,
      mid - tall / 2,
      source(end) - u,
      tall,
      center + x,
      y,
      step + 0.5,
      projected,
    )
    ctx.fillStyle = 'rgba(15, 3, 28, ' + 0.32 * Math.sin(angle) ** 2 + ')'
    ctx.fillRect(center + x, y, step, projected)
  }
}

export async function readingGif(scenes: Scenes) {
  const canvas = document.createElement('canvas')
  const width = (canvas.width = 1200)
  const height = (canvas.height = 800)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const { width: w, height: h } = scenes.fronts
  ctx.scale(width / w, height / h)
  const gif = GIFEncoder()
  let previous: Uint8Array | undefined
  let palette: number[][]
  async function record(delay: number) {
    const data = ctx.getImageData(0, 0, width, height).data
    // One shared palette prevents shimmer. Reserve a transparent entry so
    // unchanged pixels can reuse the preceding frame instead of re-encoding it.
    palette ??= quantize(data, 255)
    const pixels = applyPalette(data, palette)
    if (previous) {
      for (let i = 0; i < pixels.length; i++) {
        if (pixels[i] === previous[i]) pixels[i] = palette.length
        else previous[i] = pixels[i]
      }
      gif.writeFrame(pixels, width, height, {
        delay,
        transparent: true,
        transparentIndex: palette.length,
        dispose: 1,
      })
    } else {
      previous = pixels
      gif.writeFrame(pixels, width, height, {
        delay,
        palette: [...palette, [0, 0, 0]],
        repeat: 0,
        dispose: 1,
      })
    }
    // Yield between frames, including on browsers throttling background tabs.
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  ctx.drawImage(scenes.fronts, 0, 0)
  await record(5500)
  const steps = 14,
    offset = 8
  const last = steps + offset * (spreadCards.length - 1)
  for (let frame = 1; frame <= last; frame++) {
    ctx.drawImage(scenes.background, 0, 0)
    spreadCards.forEach((card, i) =>
      flip(ctx, scenes, card, Math.min(1, Math.max(0, (frame - i * offset) / steps))),
    )
    await record(frame === last ? 10500 : 50)
  }
  gif.finish()
  return new Blob([gif.bytes()], { type: 'image/gif' })
}
