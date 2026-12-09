import {
  emptyAppData,
  type AppData,
  type AppSettings,
  type DayActivity,
  type DietGoals,
  type FoodEntry,
  type SavedMeal,
} from '../types'

const KEY = 'petal-cal-data-v1'

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyAppData()
    const parsed = JSON.parse(raw) as AppData & { chat?: unknown }
    return {
      ...emptyAppData(),
      ...parsed,
      goals: { ...emptyAppData().goals, ...parsed.goals },
      settings: { ...emptyAppData().settings, ...parsed.settings },
      entries: parsed.entries ?? [],
      savedMeals: parsed.savedMeals ?? [],
      activityByDay: parsed.activityByDay ?? {},
    }
  } catch {
    return emptyAppData()
  }
}

function save(data: AppData) {
  localStorage.setItem(KEY, JSON.stringify(data))
}

export const storage = {
  get(): AppData {
    return load()
  },

  set(data: AppData) {
    save(data)
  },

  exportJson(): string {
    return JSON.stringify(load(), null, 2)
  },

  importJson(json: string): AppData {
    const parsed = JSON.parse(json) as AppData
    if (!parsed || parsed.version !== 1) {
      throw new Error('Invalid backup file')
    }
    const merged: AppData = {
      ...emptyAppData(),
      ...parsed,
      goals: { ...emptyAppData().goals, ...parsed.goals },
      activityByDay: parsed.activityByDay ?? {},
      settings: {
        ...emptyAppData().settings,
        ...parsed.settings,
        openaiApiKey:
          parsed.settings?.openaiApiKey || load().settings.openaiApiKey,
      },
    }
    save(merged)
    return merged
  },

  addEntry(entry: FoodEntry) {
    const data = load()
    data.entries.unshift(entry)
    save(data)
    return data
  },

  updateEntry(id: string, patch: Partial<FoodEntry>) {
    const data = load()
    data.entries = data.entries.map((e) =>
      e.id === id ? { ...e, ...patch } : e,
    )
    save(data)
    return data
  },

  deleteEntry(id: string) {
    const data = load()
    data.entries = data.entries.filter((e) => e.id !== id)
    save(data)
    return data
  },

  addSavedMeal(meal: SavedMeal) {
    const data = load()
    data.savedMeals.unshift(meal)
    save(data)
    return data
  },

  deleteSavedMeal(id: string) {
    const data = load()
    data.savedMeals = data.savedMeals.filter((m) => m.id !== id)
    save(data)
    return data
  },

  setGoals(goals: DietGoals) {
    const data = load()
    data.goals = goals
    save(data)
    return data
  },

  setSettings(settings: Partial<AppSettings>) {
    const data = load()
    data.settings = { ...data.settings, ...settings }
    save(data)
    return data
  },

  setDayActivity(day: string, activity: DayActivity) {
    const data = load()
    data.activityByDay = {
      ...data.activityByDay,
      [day]: activity,
    }
    save(data)
    return data
  },
}

export function dayKey(iso: string) {
  const d = new Date(iso)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayKey() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Shift a YYYY-MM-DD key by n calendar days (local). */
export function shiftDayKey(key: string, delta: number) {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  date.setDate(date.getDate() + delta)
  const yy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

export function formatDayLabel(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const label = date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
  return key === todayKey() ? `Today · ${label}` : label
}

export function entriesForDay(entries: FoodEntry[], key: string) {
  return entries.filter((e) => dayKey(e.consumedAt) === key)
}

export function sumCalories(entries: FoodEntry[]) {
  return entries.reduce((n, e) => n + (e.calories || 0), 0)
}

export function sumMacros(entries: FoodEntry[]) {
  return entries.reduce(
    (acc, e) => ({
      protein: acc.protein + (e.macros?.protein || 0),
      carbs: acc.carbs + (e.macros?.carbs || 0),
      fat: acc.fat + (e.macros?.fat || 0),
    }),
    { protein: 0, carbs: 0, fat: 0 },
  )
}
