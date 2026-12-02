import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { Limit, Neighbors } from '../types'

const limits = atom({ plugin: 'usage-band', key: 'limits' } as const, [])
// whether another plugin's row sits above or below ours, so the rules only separate real neighbors
const neighbors = atom({ plugin: 'usage-band', key: 'neighbors' } as const, { above: false, below: false })

const DAYS = ['일', '월', '화', '수', '목', '금', '토']

// "오후 4:50에 초기화" today, "(토) 오전 10:00에 초기화" on another day, like claude.ai's own card
export const resetText = (iso: string | undefined, now: number) => {
  const t = iso ? Date.parse(iso) : NaN
  if (!(t > now)) return ''
  const d = new Date(t)
  const h = d.getHours()
  const time = `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`
  const isToday = d.toDateString() === new Date(now).toDateString()
  return `${isToday ? '' : `(${DAYS[d.getDay()]}) `}${time}에 초기화`
}

const FONT = `-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif`

// [light, dark] per band: 1-20, 21-50, 51-70, 71-100
export const THEMES = {
  claude: { light: ['#5a9e6f', '#5b7fc7', '#d08a3c', '#c8553d'], dark: ['#7cbf8e', '#86a4e0', '#e3a35e', '#e07a62'] },
  apple: { light: ['#34a853', '#007aff', '#ff9500', '#ff3b30'], dark: ['#30d158', '#0a84ff', '#ff9f0a', '#ff453a'] },
  muted: { light: ['#6b9080', '#5c7a99', '#c9924d', '#b5524a'], dark: ['#8fb3a2', '#87a3c2', '#ddb07a', '#d4796f'] },
  earth: { light: ['#7a9a5b', '#4f7ca8', '#d9822b', '#b84a3a'], dark: ['#a0bf80', '#7ea6cc', '#eba45a', '#db7461'] },
  signal: { light: ['#2f9e44', '#1c7ed6', '#f08c00', '#e03131'], dark: ['#51cf66', '#4dabf7', '#ffa94d', '#ff6b6b'] },
} as const
export type Theme = keyof typeof THEMES

const BANDS = ['g', 'b', 'o', 'r'] as const
export const tone = (pct: number) => BANDS[pct <= 20 ? 0 : pct <= 50 ? 1 : pct <= 70 ? 2 : 3]

// line color matches ponytail's band so the two read as one system
const style = (theme: Theme) => {
  const { light, dark } = THEMES[theme] ?? THEMES.claude
  const fills = (c: readonly string[]) => BANDS.map((k, i) => `.${k}{fill:${c[i]}}`).join('')
  return `.l{fill:#1f1e1d;font:13px ${FONT}}.s{fill:#87867f;font:12px ${FONT}}.d{stroke:#1f1e1d;stroke-opacity:.12}.k{stroke:#1f1e1d;stroke-opacity:.35;fill:none}.n{fill:#1f1e1d;fill-opacity:.35}.e{fill:#1f1e1d;fill-opacity:.08}${fills(light)}` +
    `@media (prefers-color-scheme:dark){.l{fill:#ecebe6}.d{stroke:#fff;stroke-opacity:.14}.k{stroke:#ecebe6}.n{fill:#ecebe6}.e{fill:#fff;fill-opacity:.1}${fills(dark)}}`
}

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')

// 10-cell battery, one cell per 10%
const battery = (x: number, y: number, w: number, pct: number) => {
  const bh = 22, n = 10, gap = 3, bw = w - 8
  const cw = (bw - 6 - gap * (n - 1)) / n
  const lit = Math.round(pct / 10)
  let s = `<rect class="k" x="${x + 0.75}" y="${y}" width="${bw}" height="${bh}" rx="6" stroke-width="1.5"/>` +
    `<rect class="n" x="${x + bw + 2}" y="${y + 6}" width="4" height="${bh - 12}" rx="2"/>`
  for (let k = 0; k < n; k++)
    s += `<rect class="${k < lit ? tone(Math.round(pct)) : 'e'}" x="${x + 3.75 + k * (cw + gap)}" y="${y + 3}" width="${cw}" height="${bh - 6}" rx="2"/>`
  return s
}

export const usageSvg = (
  cells: { label: string; l: Limit | undefined }[],
  now: number,
  theme: Theme = 'claude',
  around: Neighbors = { above: true, below: false },
  width = 720,
) => {
  const height = 68
  const colW = width / cells.length
  let body = around.above ? `<line class="d" x1="0" y1="0.5" x2="${width}" y2="0.5"/>` : ''
  if (around.below) body += `<line class="d" x1="0" y1="${height - 0.5}" x2="${width}" y2="${height - 0.5}"/>`
  cells.forEach(({ label, l }, i) => {
    const x = i * colW + (i === 0 ? 0 : 16)
    const right = (i + 1) * colW - (i === cells.length - 1 ? 0 : 16)
    const pct = Math.min(100, Math.max(0, l?.percentUsed ?? 0))
    if (i > 0) body += `<line class="d" x1="${i * colW}" y1="12" x2="${i * colW}" y2="${height - 4}"/>`
    body += `<text class="l" x="${x}" y="26">${esc(label)}</text>`
    body += `<text class="s" x="${right}" y="26" text-anchor="end">${esc(l ? `${resetText(l.resetsAt, now)}  ${Math.round(pct)}%` : '—')}</text>`
    body += battery(x, 38, right - x, pct)
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><style>${style(theme)}</style>${body}</svg>`
}

const WEEK_MS = 7 * 24 * 3600 * 1000

// a window whose reset time has passed is empty again; the weekly one resets every 7 days,
// the 5-hour one only starts its next window on the next use, so its reset time is unknown until then
export const expire = (list: Limit[], now: number): Limit[] =>
  list.map(l => {
    const at = l.resetsAt ? Date.parse(l.resetsAt) : NaN
    if (!(at <= now)) return l
    if (l.kind !== 'seven_day') return { kind: l.kind, percentUsed: 0 }
    let next = at
    while (next <= now) next += WEEK_MS
    return { kind: l.kind, percentUsed: 0, resetsAt: new Date(next).toISOString() }
  })

let timer: Timer | undefined
let self = 'usage-band'

// redraw the moment the next window resets, without waiting for a response
async function setLimits($: EngineInterface, list: Limit[]) {
  const now = await $.clock.now()
  const current = expire(list, now)
  await update($, limits, () => current)
  $.ui.invalidate('ui.render')
  timer?.cancel()
  const next = Math.min(...current.map(l => (l.resetsAt ? Date.parse(l.resetsAt) : Infinity)))
  if (next !== Infinity) timer = $.clock.after(Math.max(1000, next - now + 1000), () => void setLimits($, current))
}

export const register: Register = (on, options) => {
  const theme = (String(options.theme ?? 'claude') in THEMES ? options.theme : 'claude') as Theme

  on('session.start', async ($, e, next) => {
    // a new session has no reading until its first response, so start from the last one any session saw
    const { rateLimits } = await $.session.usage()
    const saved = ((await $.store.get('limits')) ?? []) as Limit[]
    await setLimits($, rateLimits.length > 0 ? rateLimits : saved)
    if (rateLimits.length > 0) await $.store.set('limits', rateLimits)
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    if (e.rateLimits.length > 0) {
      await setLimits($, e.rateLimits)
      await $.store.set('limits', e.rateLimits)
    }
    return next(e)
  })

  // the band's settled rows tell where ours sits; passed on untouched
  on('ui.render', { component: 'AbovePromptList', plugin: '*' }, async ($, e, next) => {
    const rows = e.props.rows
    // the engine may name us 'usage-band@<marketplace>'; the name our own row was asked under is the one to match
    const at = rows.findIndex(r => r.plugin === self || r.plugin.split('@')[0] === 'usage-band')
    const now: Neighbors = { above: at > 0, below: at >= 0 && at < rows.length - 1 }
    const was = await read($, neighbors)
    if (was.above !== now.above || was.below !== now.below) await update($, neighbors, () => now)
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    self = e.plugin
    const now = await $.clock.now()
    // expire again while drawing: any redraw past a reset shows 0% even if the timer's write never landed
    const all = expire(await read($, limits), now)
    if (e.props.hasSurvey || all.length === 0) return next(e)

    const cells = [
      { label: '5시간 제한', l: all.find(l => l.kind === 'five_hour') },
      { label: '주간 · 모든 모델', l: all.find(l => l.kind === 'seven_day') },
    ]
    // text glyphs make broken lines in the desktop's proportional font; an SVG draws solid ones
    if (e.surface === 'desktop') {
      const { Svg } = $.ui.resolve(e)
      const alt = cells.map(c => `${c.label} ${c.l ? Math.round(c.l.percentUsed) : '-'}%`).join(', ')
      return <Svg source={usageSvg(cells, now, theme, await read($, neighbors))} alt={alt} />
    }

    const { Box, Text, Progress } = $.ui.resolve(e)
    // Progress already draws the label and percent, so only the reset time goes under it
    const cell = (label: string, l: Limit | undefined) => (
      <Box flexDirection="column" flexGrow={1}>
        <Progress label={label} value={l?.percentUsed ?? 0} max={100} valueText={l ? `${Math.round(l.percentUsed)}%` : '—'} />
        <Text dimColor>{l ? resetText(l.resetsAt, now) : ''}</Text>
      </Box>
    )

    return (
      <Box flexDirection="row" gap="md" marginTop="md">
        {cell('5시간 제한', all.find(l => l.kind === 'five_hour'))}
        {/* no divider element exists; a dim vertical rule stands in for one */}
        <Box flexDirection="column">
          <Text dimColor>│</Text>
          <Text dimColor>│</Text>
        </Box>
        {cell('주간 · 모든 모델', all.find(l => l.kind === 'seven_day'))}
      </Box>
    )
  })
}
