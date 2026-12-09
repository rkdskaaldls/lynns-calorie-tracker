import type { AppData, FoodEntry } from '../types'
import {
  dayKey,
  entriesForDay,
  sumCalories,
  sumMacros,
  todayKey,
} from './storage'

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function lineForEntry(e: FoodEntry) {
  const name = e.nameKo || e.name
  const macros = e.macros
    ? ` | P${e.macros.protein ?? '-'} C${e.macros.carbs ?? '-'} F${e.macros.fat ?? '-'}`
    : ''
  const serving = e.servingNote ? ` (${e.servingNote})` : ''
  return `- ${formatWhen(e.consumedAt)} — ${name}${serving}: ${e.calories} kcal${macros}`
}

function collectAllDayKeys(data: AppData): string[] {
  const keys = new Set<string>()
  for (const e of data.entries) keys.add(dayKey(e.consumedAt))
  for (const key of Object.keys(data.activityByDay)) keys.add(key)
  keys.add(todayKey())
  return [...keys].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0))
}

function dayKeysForRange(days: number): string[] {
  const keys: string[] = []
  for (let i = 0; i < days; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    keys.push(`${y}-${m}-${day}`)
  }
  return keys
}

export function buildChatGptExport(
  data: AppData,
  options?: { days?: number | 'all' },
): string {
  const range = options?.days ?? 7
  const today = todayKey()
  const todayEntries = entriesForDay(data.entries, today)
  const eaten = sumCalories(todayEntries)
  const macros = sumMacros(todayEntries)
  const burned = data.activityByDay[today]?.burned ?? 0
  const net = eaten - burned

  const dayKeys =
    range === 'all' ? collectAllDayKeys(data) : dayKeysForRange(range)

  const historyBlocks = dayKeys.map((key) => {
    const list = entriesForDay(data.entries, key).sort(
      (a, b) => +new Date(a.consumedAt) - +new Date(b.consumedAt),
    )
    const dayEaten = sumCalories(list)
    const dayBurned = data.activityByDay[key]?.burned ?? 0
    const dayNet = dayEaten - dayBurned
    const header = `### ${key}\nEaten ${dayEaten} | Burned ${dayBurned} | Net ${dayNet}`
    if (list.length === 0) return `${header}\n(none)`
    return `${header}\n${list.map(lineForEntry).join('\n')}`
  })

  const goals = data.goals
  const notes = goals.notes?.trim() ? `\nNotes: ${goals.notes.trim()}` : ''
  const logLabel = range === 'all' ? 'all' : `${range} days`

  return `Lynn's Calorie Tracker

## Goals
Daily: ${goals.dailyCalories} kcal
Macros: P ${goals.protein ?? '—'} / C ${goals.carbs ?? '—'} / F ${goals.fat ?? '—'}${notes}

## Today (${today})
Eaten: ${eaten}
Burned: ${burned}
Net: ${net}
Macros: P ${Math.round(macros.protein)} / C ${Math.round(macros.carbs)} / F ${Math.round(macros.fat)}

## Log (${logLabel})
${historyBlocks.join('\n\n')}
`
}
