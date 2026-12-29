import type { Edition } from '../core/fortunes'
import type { Reading } from '../core/reading'
import { cards, duration, type CardId } from '../core/deck'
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
export async function exportPng(r: Reading, index: number | null, demo: boolean, edition: Edition) {
  const single = index !== null
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d')!
  const { facts, quotes } = edition
  const { score, rank, earned } = r.power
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
  function lines(text: string, y: number, size: number, max: number) {
    const font = 'italic 500 ' + size + 'px "Cormorant Garamond"'
    ctx.font = font
    let line = ''
    for (const word of text.split(' ')) {
      if (ctx.measureText((line + ' ' + word).trim()).width > max) {
        label(line, w / 2, y, font)
        y += size * 1.1
        line = ''
      }
      line = (line + ' ' + word).trim()
    }
    label(line, w / 2, y, font)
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
  function power(y: number) {
    const center = w / 2
    const offset = single ? 300 : 330
    const font = single ? '600 31px Cinzel' : '600 34px Cinzel'
    label('ARCANA POWER', center - offset, y, font, gold, offset - 28)
    label(score + ' / 100', center, y + 5, '600 50px Cinzel', gold, 240)
    label(rank.toUpperCase(), center + offset, y, font, gold, offset - 28)
    for (const direction of [-1, 1]) {
      const x = center + (direction * offset) / 2
      rule(x, y - 31, x, y + 7)
    }
    const step = single ? 33 : 31
    const mid = y + (single ? 48 : 35)
    ctx.lineWidth = 2
    ctx.strokeStyle = gold
    ctx.fillStyle = gold
    for (let j = 0; j < r.badges.length; j++) {
      const x = center + (j - (r.badges.length - 1) / 2) * step
      ctx.beginPath()
      ctx.moveTo(x, mid - 10)
      ctx.lineTo(x + 9, mid)
      ctx.lineTo(x, mid + 10)
      ctx.lineTo(x - 9, mid)
      ctx.closePath()
      if (j < earned) ctx.fill()
      ctx.stroke()
    }
    label(
      edition.remark,
      center,
      mid + (single ? 65 : 49),
      single ? 'italic 500 42px "Cormorant Garamond"' : 'italic 500 37px "Cormorant Garamond"',
      cream,
      w - 152,
    )
  }
  frame(24, 24, w - 48, h - 48, 22, '#b49053')
  label('✦   D E V I N A T I O N   ✦', w / 2, single ? 88 : 77, '600 42px Cinzel', gold)
  const metadata = [
    duration(r.months),
    r.summary.n.toLocaleString('en-US') + (r.summary.n === 1 ? ' prompt' : ' prompts'),
  ]
  if (demo) metadata.unshift('Demo')
  metadata.push(earned + (earned === 1 ? ' badge' : ' badges'))
  label(metadata.join('    ·    ').toUpperCase(), w / 2, single ? 141 : 122, '400 28px "DM Sans Variable"')
  if (single) {
    const item = r.spread[index]
    await card(item.id, 315, 173, 450)
    label(item.title + '   ✦   ' + cards[item.id][2], 540, 983, '600 37px Cinzel', gold)
    power(1052)
    frame(73, 1204, 934, 470, 18, '#a4845a', 1.6, '#160c20e8')
    facts.forEach((fact, j) => factRow(fact, 540, 1261 + 143 * j, 880))
    lines('“' + quotes[index] + '”', 1738, 46, 908)
  } else {
    for (const [j, t] of r.spread.entries()) {
      const x = 420 + j * 480
      label(t.title.toUpperCase(), x, 166, '600 28px Cinzel', gold)
      await card(t.id, x - 157, 185, 314)
    }
    power(767)
    frame(88, 873, 1624, 165, 18, '#a4845a', 1.6, '#160c20ed')
    facts.forEach((fact, j) => {
      const x = 360 + 540 * j
      if (j) rule(x - 270, 894, x - 270, 1017)
      factRow(fact, x, 924, 497)
    })
    lines('“' + quotes[2] + '”', 1102, 44, 1560)
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw Error('No image')
  save(blob, 'Devination-' + (single ? r.spread[index].id : 'spread') + '.png')
}
