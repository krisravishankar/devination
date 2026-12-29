import type { Edition } from '../core/fortunes'
import { dateRange, type Reading } from '../core/reading'
import { cards, type CardId } from '../core/deck'
import { readingGif, spreadCards } from './animation'
import { art } from './visuals'
function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export async function exportReading(
  r: Reading,
  format: number | 'spread' | 'gif',
  demo: boolean,
  edition: Edition,
) {
  const single = typeof format === 'number'
  const animated = format === 'gif'
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d')!
  const { facts, quotes } = edition
  const earned = r.badges.filter((b) => b.earned).length
  const w = (canvas.width = single ? 1080 : 1800),
    h = (canvas.height = single ? 1920 : 1200)
  await Promise.all(
    [
      '500 70px "Cormorant Garamond"',
      'italic 500 54px "Cormorant Garamond"',
      '600 36px Cinzel',
      '500 36px "Cormorant Garamond"',
      '400 38px "DM Sans Variable"',
    ].map((f) => document.fonts.load(f)),
  )
  function snapshot() {
    const layer = document.createElement('canvas')
    layer.width = w
    layer.height = h
    layer.getContext('2d')!.drawImage(canvas, 0, 0)
    return layer
  }
  async function img(key: string) {
    const i = new Image()
    i.src = art(key)
    await i.decode()
    return i
  }
  const sky = await img('sky')
  ctx.drawImage(sky, 0, 0, w, h)
  ctx.fillStyle = 'rgba(17,7,30,.45)'
  ctx.fillRect(0, 0, w, h)
  const gold = '#f5d28d',
    cream = '#fff3dc'
  ctx.textAlign = 'center'
  function frame(
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
    border: string,
    thickness = 2,
    fill = '',
  ) {
    ctx.beginPath()
    ctx.roundRect(x, y, width, height, radius)
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill()
    }
    ctx.lineWidth = thickness
    ctx.strokeStyle = border
    ctx.stroke()
  }
  function label(text: string, x: number, y: number, font: string, tint = cream, mw = w - 110) {
    ctx.fillStyle = tint
    ctx.font = font
    ctx.fillText(text, x, y, mw)
  }
  function wrap(text: string, font: string, max: number) {
    const rows: string[] = []
    ctx.font = font
    let line = ''
    for (const word of text.split(' ')) {
      if (ctx.measureText((line + ' ' + word).trim()).width > max) {
        rows.push(line)
        line = ''
      }
      line = (line + ' ' + word).trim()
    }
    return [...rows, line]
  }
  function lines(text: string, y: number, size: number, max: number) {
    const font = 'italic 500 ' + size + 'px "Cormorant Garamond"'
    wrap(text, font, max).forEach((row, i) => label(row, w / 2, y + i * size * 1.1, font))
  }
  async function card(id: CardId, x: number, y: number, b: number) {
    const height = b * 1.67,
      side = b * 0.05
    frame(x, y, b, height, 24, gold, 4, '#170e21')
    frame(x + 9, y + 9, b - 18, height - 18, 17, '#ab804d')
    const image = await img(id)
    ctx.drawImage(image, x + side, y + side, b - 2 * side, b * 1.35)
    frame(x + side, y + side, b - 2 * side, b * 1.35, 0, gold)
    frame(x + b * 0.41, y + side, b * 0.18, b * 0.086, 10, gold, 2, '#170e21')
    label(cards[id][0], x + b / 2, y + b * 0.112, '600 ' + b * 0.051 + 'px Cinzel', gold)
    label(
      cards[id][1].toUpperCase(),
      x + b / 2,
      y + height - b * 0.109,
      '600 ' + b * 0.084 + 'px Cinzel',
      gold,
      b * 0.86,
    )
  }
  function rule(x: number, y: number, right: number, bottom: number) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(right, bottom)
    ctx.strokeStyle = '#ae895b'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
  function meaning(id: CardId, box: (typeof spreadCards)[number]) {
    const [numeral, name, role, , upright, reversed] = cards[id]
    const { center: x, top: y, width: b, height: h } = box
    frame(x - b / 2, y, b, h, 24, gold, 4, '#23122f')
    frame(x - b / 2 + 10, y + 10, b - 20, h - 20, 16, '#ab804d')
    function centered(text: string, baseline: number, font: string, spacing: number) {
      const rows = wrap(text, font, b - 58)
      rows.forEach((row, j) =>
        label(row, x, y + baseline + (j - (rows.length - 1) / 2) * spacing, font, cream, b - 58),
      )
    }
    label('✦    ' + numeral + '    ✦', x, y + 60, '600 26px Cinzel', gold)
    label(name.toUpperCase(), x, y + 116, '600 31px Cinzel', gold, b - 46)
    centered(role, 184, 'italic 500 36px "Cormorant Garamond"', 38)
    rule(x - 112, y + 244, x + 112, y + 244)
    label('UPRIGHT', x, y + 296, '600 25px Cinzel', gold)
    centered(upright, 359, '400 28px "DM Sans Variable"', 34)
    label('REVERSED', x, y + 451, '600 25px Cinzel', gold)
    centered(reversed, 514, '400 28px "DM Sans Variable"', 34)
  }
  function factRow(fact: (typeof facts)[number], x: number, y: number, width: number) {
    label(fact.title.toUpperCase(), x, y, single ? '600 33px Cinzel' : '600 30px Cinzel', gold, width)
    label(
      fact.detail,
      x,
      y + (single ? 48 : 45),
      single ? '400 36px "DM Sans Variable"' : '400 28px "DM Sans Variable"',
      cream,
      width,
    )
    label(
      fact.quip,
      x,
      y + (single ? 92 : 87),
      single ? 'italic 500 40px "Cormorant Garamond"' : 'italic 500 33px "Cormorant Garamond"',
      '#e6c9eb',
      width,
    )
  }
  frame(24, 24, w - 48, h - 48, 22, '#b49053')
  label('✦   D E V I N A T I O N   ✦', w / 2, single ? 95 : 79, '600 42px Cinzel', gold)
  const metadata = [
    dateRange(r.now),
    r.summary.n.toLocaleString('en-US') + (r.summary.n === 1 ? ' prompt' : ' prompts'),
  ]
  if (demo) metadata.unshift('Demo')
  if (!animated) metadata.push(earned + (earned === 1 ? ' badge' : ' badges'))
  label(metadata.join('    ·    ').toUpperCase(), w / 2, single ? 154 : 129, '400 28px "DM Sans Variable"')
  if (single) {
    const item = r.spread[format]
    await card(item.id, 270, 196, 540)
    label(item.title + '   ✦   ' + cards[item.id][2], 540, 1162, '600 37px Cinzel', gold)
    frame(73, 1204, 934, 470, 18, '#a4845a', 1.6, '#160c20e8')
    facts.forEach((fact, j) => factRow(fact, 540, 1261 + 143 * j, 880))
    lines('“' + quotes[format] + '”', 1738, 46, 908)
  } else {
    for (const [j, t] of r.spread.entries()) {
      label(t.title.toUpperCase(), spreadCards[j].center, 193, '600 28px Cinzel', gold)
    }
    frame(88, 873, 1624, 165, 18, '#a4845a', 1.6, '#160c20ed')
    facts.forEach((fact, j) => {
      const x = 360 + 540 * j
      if (j) rule(x - 270, 894, x - 270, 1017)
      factRow(fact, x, 924, 497)
    })
    lines('“' + quotes[2] + '”', 1102, 44, 1560)
    const background = animated ? snapshot() : null
    for (const [j, t] of r.spread.entries()) {
      const { center, top, width } = spreadCards[j]
      await card(t.id, center - width / 2, top, width)
    }
    if (background) {
      const fronts = snapshot()
      ctx.drawImage(background, 0, 0)
      r.spread.forEach((item, j) => meaning(item.id, spreadCards[j]))
      const gif = await readingGif({ background, fronts, backs: canvas })
      save(gif, 'Devination-reading.gif')
      return
    }
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw Error('No image')
  save(blob, 'Devination-' + (single ? r.spread[format].id : 'spread') + '.png')
}
