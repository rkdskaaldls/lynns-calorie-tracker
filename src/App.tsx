import { useCallback, useEffect, useMemo, useState } from 'react'
import { BottomNav, type TabId } from './components/BottomNav'
import { TodayView } from './components/TodayView'
import { AddFoodView } from './components/AddFoodView'
import { SavedMealsView } from './components/SavedMealsView'
import { ExportView } from './components/ExportView'
import { SettingsView } from './components/SettingsView'
import {
  draftFromSaved,
  type FoodDraft,
} from './components/FoodForm'
import {
  dayKey,
  entriesForDay,
  shiftDayKey,
  storage,
  todayKey,
} from './lib/storage'
import type {
  AppData,
  DietGoals,
  FoodEntry,
  SavedMeal,
} from './types'

export default function App() {
  const [data, setData] = useState<AppData>(() => storage.get())
  const [tab, setTab] = useState<TabId>('today')
  const [selectedDay, setSelectedDay] = useState(todayKey)
  const [toast, setToast] = useState<string | null>(null)
  const [addDraft, setAddDraft] = useState<FoodDraft | undefined>()

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 2600)
  }, [])

  useEffect(() => {
    storage.set(data)
  }, [data])

  const dayEntries = useMemo(
    () => entriesForDay(data.entries, selectedDay),
    [data.entries, selectedDay],
  )
  const burned = data.activityByDay[selectedDay]?.burned ?? 0

  function refresh(next: AppData) {
    setData(next)
  }

  function handleLog(
    entry: Omit<FoodEntry, 'id'>,
    alsoSaveMeal: boolean,
  ) {
    const full: FoodEntry = { ...entry, id: crypto.randomUUID() }
    let next = storage.addEntry(full)
    if (alsoSaveMeal) {
      const meal: SavedMeal = {
        id: crypto.randomUUID(),
        name: full.name,
        nameKo: full.nameKo,
        calories: full.calories,
        macros: full.macros,
        servingNote: full.servingNote,
        barcode: full.barcode,
        createdAt: new Date().toISOString(),
      }
      next = storage.addSavedMeal(meal)
    }
    refresh(next)
    setAddDraft(undefined)
    setSelectedDay(dayKey(full.consumedAt))
    setTab('today')
  }

  function handleSaveMealFromEntry(entry: FoodEntry) {
    const meal: SavedMeal = {
      id: crypto.randomUUID(),
      name: entry.name,
      nameKo: entry.nameKo,
      calories: entry.calories,
      macros: entry.macros,
      servingNote: entry.servingNote,
      barcode: entry.barcode,
      createdAt: new Date().toISOString(),
    }
    refresh(storage.addSavedMeal(meal))
    showToast('Saved')
  }

  function handleUseSaved(meal: SavedMeal) {
    setAddDraft(draftFromSaved(meal))
    setTab('add')
  }

  return (
    <div className="app-shell">
      {tab === 'today' && (
        <TodayView
          day={selectedDay}
          entries={dayEntries}
          goals={data.goals}
          burned={burned}
          onPrevDay={() => setSelectedDay((d) => shiftDayKey(d, -1))}
          onNextDay={() =>
            setSelectedDay((d) => {
              const next = shiftDayKey(d, 1)
              return next > todayKey() ? d : next
            })
          }
          onJumpToday={() => setSelectedDay(todayKey())}
          onSetBurned={(n) => {
            refresh(
              storage.setDayActivity(selectedDay, {
                burned: n,
                updatedAt: new Date().toISOString(),
                source: 'samsung-health',
              }),
            )
            showToast('Updated')
          }}
          onDelete={(id) => {
            refresh(storage.deleteEntry(id))
            showToast('Removed')
          }}
          onSaveMeal={handleSaveMealFromEntry}
          onAdd={() => {
            setAddDraft(undefined)
            setTab('add')
          }}
        />
      )}

      {tab === 'add' && (
        <AddFoodView
          apiKey={data.settings.openaiApiKey}
          model={data.settings.openaiModel}
          initialDraft={addDraft}
          onSaved={handleLog}
          onToast={showToast}
        />
      )}

      {tab === 'saved' && (
        <SavedMealsView
          meals={data.savedMeals}
          onUse={handleUseSaved}
          onDelete={(id) => {
            refresh(storage.deleteSavedMeal(id))
            showToast('Removed')
          }}
        />
      )}

      {tab === 'export' && (
        <ExportView data={data} onToast={showToast} />
      )}

      {tab === 'settings' && (
        <SettingsView
          data={data}
          onGoals={(goals: DietGoals) => refresh(storage.setGoals(goals))}
          onSettings={(patch) => refresh(storage.setSettings(patch))}
          onRestored={(restored) => {
            setData(restored)
          }}
          onToast={showToast}
        />
      )}

      <BottomNav tab={tab} onChange={setTab} />
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
