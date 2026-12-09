export type Macros = {
  protein?: number
  carbs?: number
  fat?: number
}

export type FoodEntry = {
  id: string
  name: string
  nameKo?: string
  calories: number
  macros?: Macros
  consumedAt: string // ISO
  servingNote?: string
  barcode?: string
  source?: 'manual' | 'barcode' | 'label' | 'saved'
}

export type SavedMeal = {
  id: string
  name: string
  nameKo?: string
  calories: number
  macros?: Macros
  servingNote?: string
  barcode?: string
  createdAt: string
}

export type DietGoals = {
  dailyCalories: number
  protein?: number
  carbs?: number
  fat?: number
  notes?: string
}

/** Active / exercise calories for a calendar day (from Samsung Health, etc.) */
export type DayActivity = {
  burned: number
  updatedAt: string
  source?: 'samsung-health' | 'manual'
}

export type AppSettings = {
  openaiApiKey: string
  openaiModel: string
  googleClientId: string
  language: 'en' | 'ko' | 'both'
}

export type AppData = {
  version: 1
  entries: FoodEntry[]
  savedMeals: SavedMeal[]
  goals: DietGoals
  /** key: YYYY-MM-DD */
  activityByDay: Record<string, DayActivity>
  settings: AppSettings
}

export const DEFAULT_GOALS: DietGoals = {
  dailyCalories: 1800,
}

export const DEFAULT_SETTINGS: AppSettings = {
  openaiApiKey: '',
  openaiModel: 'gpt-4o-mini',
  googleClientId: '',
  language: 'both',
}

export function emptyAppData(): AppData {
  return {
    version: 1,
    entries: [],
    savedMeals: [],
    goals: { ...DEFAULT_GOALS },
    activityByDay: {},
    settings: { ...DEFAULT_SETTINGS },
  }
}
