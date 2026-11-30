import { expect, test } from 'claude-code/testing'

import { expire, resetText, THEMES, tone, usageSvg } from './register'

test('reset time reads like the plan card', async () => {
  const now = new Date(2026, 10, 30, 9, 0).getTime()
  expect(resetText(new Date(2026, 10, 30, 16, 50).toISOString(), now)).toBe('오후 4:50에 초기화')
  expect(resetText(new Date(2026, 11, 5, 10, 0).toISOString(), now)).toBe('(토) 오전 10:00에 초기화')
  expect(resetText(new Date(2026, 10, 30, 0, 5).toISOString(), now)).toBe('')
  expect(resetText(undefined, now)).toBe('')
})

test('svg has the top rule, one divider and both labels', async () => {
  const svg = usageSvg([
    { label: '5시간 제한', l: { kind: 'five_hour', percentUsed: 43 } },
    { label: '주간 · 모든 모델', l: { kind: 'seven_day', percentUsed: 28 } },
  ], 0)
  expect((svg.match(/<line /g) ?? []).length).toBe(2)
  expect(svg.includes('5시간 제한')).toBe(true)
  expect(svg.includes('43%')).toBe(true)
})

test('bar color follows the percent bands', async () => {
  expect([1, 20, 21, 50, 51, 70, 71, 100].map(tone).join('')).toBe('ggbboorr')
})

test('battery lights one cell per 10% and uses the chosen theme', async () => {
  const svg = usageSvg([{ label: '5시간 제한', l: { kind: 'five_hour', percentUsed: 43 } }], 0, 'apple')
  expect((svg.match(/class="b" x=/g) ?? []).length).toBe(4)
  expect((svg.match(/class="e" x=/g) ?? []).length).toBe(6)
  expect(svg.includes(THEMES.apple.light[1])).toBe(true)
  expect(svg.includes(THEMES.claude.light[1])).toBe(false)
})

test('an unknown theme falls back to claude colors', async () => {
  const svg = usageSvg([{ label: 'x', l: { kind: 'five_hour', percentUsed: 90 } }], 0, 'nope' as never)
  expect(svg.includes(THEMES.claude.light[3])).toBe(true)
})

test('a window past its reset time reads empty right away', async () => {
  const now = Date.parse('2026-12-01T12:00:00Z')
  const [five, week, live] = expire([
    { kind: 'five_hour', percentUsed: 80, resetsAt: '2026-12-01T11:00:00Z' },
    { kind: 'seven_day', percentUsed: 60, resetsAt: '2026-11-20T10:00:00Z' },
    { kind: 'five_hour', percentUsed: 30, resetsAt: '2026-12-01T13:00:00Z' },
  ], now)
  expect(five?.percentUsed).toBe(0)
  expect(five?.resetsAt).toBe(undefined)
  expect(week?.percentUsed).toBe(0)
  expect(week?.resetsAt).toBe('2026-12-04T10:00:00.000Z')
  expect(live?.percentUsed).toBe(30)
})

test('rules appear only next to another row', async () => {
  const cells = [{ label: 'a', l: undefined }, { label: 'b', l: undefined }]
  const lines = (above: boolean, below: boolean) => (usageSvg(cells, 0, 'claude', { above, below }).match(/<line /g) ?? []).length
  expect(lines(false, false)).toBe(1) // the divider between the two batteries only
  expect(lines(true, false)).toBe(2)
  expect(lines(false, true)).toBe(2)
  expect(lines(true, true)).toBe(3)
})
