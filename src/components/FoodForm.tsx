import { useState } from 'react'
import type { FoodEntry, Macros, SavedMeal } from '../types'

export type FoodDraft = {
  name: string
  calories: string
  protein: string
  carbs: string
  fat: string
  servingNote: string
  consumedAt: string
  barcode: string
}

export function blankDraft(now = new Date()): FoodDraft {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return {
    name: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    servingNote: '',
    consumedAt: local.toISOString().slice(0, 16),
    barcode: '',
  }
}

export function draftFromSaved(meal: SavedMeal): FoodDraft {
  const d = blankDraft()
  return {
    ...d,
    name: meal.nameKo || meal.name,
    calories: String(meal.calories),
    protein: meal.macros?.protein != null ? String(meal.macros.protein) : '',
    carbs: meal.macros?.carbs != null ? String(meal.macros.carbs) : '',
    fat: meal.macros?.fat != null ? String(meal.macros.fat) : '',
    servingNote: meal.servingNote || '',
    barcode: meal.barcode || '',
  }
}

function macrosFromDraft(d: FoodDraft): Macros | undefined {
  const macros: Macros = {}
  if (d.protein !== '') macros.protein = Number(d.protein)
  if (d.carbs !== '') macros.carbs = Number(d.carbs)
  if (d.fat !== '') macros.fat = Number(d.fat)
  return Object.keys(macros).length ? macros : undefined
}

export function draftToEntry(
  d: FoodDraft,
  source: FoodEntry['source'] = 'manual',
): Omit<FoodEntry, 'id'> {
  return {
    name: d.name.trim() || 'Untitled',
    calories: Number(d.calories) || 0,
    macros: macrosFromDraft(d),
    consumedAt: new Date(d.consumedAt).toISOString(),
    servingNote: d.servingNote.trim() || undefined,
    barcode: d.barcode.trim() || undefined,
    source,
  }
}

export function draftToSaved(d: FoodDraft): Omit<SavedMeal, 'id' | 'createdAt'> {
  return {
    name: d.name.trim() || 'Untitled',
    calories: Number(d.calories) || 0,
    macros: macrosFromDraft(d),
    servingNote: d.servingNote.trim() || undefined,
    barcode: d.barcode.trim() || undefined,
  }
}

type Props = {
  draft: FoodDraft
  onChange: (draft: FoodDraft) => void
  showTime?: boolean
}

export function FoodForm({ draft, onChange, showTime = true }: Props) {
  const set = (patch: Partial<FoodDraft>) => onChange({ ...draft, ...patch })

  return (
    <div>
      <div className="field">
        <label htmlFor="name">Name</label>
        <input
          id="name"
          value={draft.name}
          onChange={(e) => set({ name: e.target.value })}
        />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="cals">Calories</label>
          <input
            id="cals"
            inputMode="decimal"
            value={draft.calories}
            onChange={(e) => set({ calories: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="serving">Serving</label>
          <input
            id="serving"
            value={draft.servingNote}
            onChange={(e) => set({ servingNote: e.target.value })}
          />
        </div>
      </div>
      <div className="field-row-3">
        <div className="field">
          <label htmlFor="protein">Protein</label>
          <input
            id="protein"
            inputMode="decimal"
            value={draft.protein}
            onChange={(e) => set({ protein: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="carbs">Carbs</label>
          <input
            id="carbs"
            inputMode="decimal"
            value={draft.carbs}
            onChange={(e) => set({ carbs: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="fat">Fat</label>
          <input
            id="fat"
            inputMode="decimal"
            value={draft.fat}
            onChange={(e) => set({ fat: e.target.value })}
          />
        </div>
      </div>
      {showTime && (
        <div className="field">
          <label htmlFor="when">When</label>
          <input
            id="when"
            type="datetime-local"
            value={draft.consumedAt}
            onChange={(e) => set({ consumedAt: e.target.value })}
          />
        </div>
      )}
    </div>
  )
}

export function useFoodDraft(initial?: FoodDraft) {
  const [draft, setDraft] = useState(initial ?? blankDraft())
  return { draft, setDraft, reset: () => setDraft(blankDraft()) }
}
