import { useEffect, useState } from 'react'
import type { DietGoals, FoodEntry } from '../types'
import { ProgressRing } from './ProgressRing'
import { formatDayLabel, sumCalories, sumMacros, todayKey } from '../lib/storage'

type Props = {
  day: string
  entries: FoodEntry[]
  goals: DietGoals
  burned: number
  onPrevDay: () => void
  onNextDay: () => void
  onJumpToday: () => void
  onSetBurned: (burned: number) => void
  onDelete: (id: string) => void
  onSaveMeal: (entry: FoodEntry) => void
  onAdd: () => void
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function foodName(e: FoodEntry) {
  return e.nameKo || e.name
}

export function TodayView({
  day,
  entries,
  goals,
  burned,
  onPrevDay,
  onNextDay,
  onJumpToday,
  onSetBurned,
  onDelete,
  onSaveMeal,
  onAdd,
}: Props) {
  const eaten = sumCalories(entries)
  const macros = sumMacros(entries)
  const net = eaten - burned
  const isToday = day === todayKey()
  const [burnInput, setBurnInput] = useState(
    burned > 0 ? String(burned) : '',
  )

  useEffect(() => {
    setBurnInput(burned > 0 ? String(burned) : '')
  }, [burned, day])

  function saveBurned() {
    const n = Math.max(0, Math.round(Number(burnInput) || 0))
    onSetBurned(n)
    setBurnInput(n ? String(n) : '')
  }

  return (
    <div className="stack">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">❀</div>
          Lynn&apos;s Calorie Tracker
        </div>
      </header>

      <div className="day-nav">
        <button type="button" className="btn btn-soft btn-sm day-nav-btn" onClick={onPrevDay}>
          ‹
        </button>
        <button
          type="button"
          className="day-nav-label"
          onClick={onJumpToday}
          title="Jump to today"
        >
          {formatDayLabel(day)}
        </button>
        <button
          type="button"
          className="btn btn-soft btn-sm day-nav-btn"
          onClick={onNextDay}
          disabled={isToday}
        >
          ›
        </button>
      </div>

      <section className="panel hero-card">
        <div className="cal-row">
          <ProgressRing value={net} max={goals.dailyCalories || 1} />
          <div className="cal-meta">
            <h2>{net} net</h2>
            <p>goal {goals.dailyCalories} kcal</p>
            <p style={{ marginTop: 6 }}>
              {net <= goals.dailyCalories
                ? `${goals.dailyCalories - net} under`
                : `${net - goals.dailyCalories} over`}
            </p>
          </div>
        </div>
        <div className="macros">
          <div className="macro-chip">
            <strong>{eaten}</strong>
            <span>eaten</span>
          </div>
          <div className="macro-chip">
            <strong>{burned}</strong>
            <span>burned</span>
          </div>
          <div className="macro-chip">
            <strong>{net}</strong>
            <span>net</span>
          </div>
        </div>
        <div className="macros" style={{ marginTop: 8 }}>
          <div className="macro-chip">
            <strong>{Math.round(macros.protein)}</strong>
            <span>protein</span>
          </div>
          <div className="macro-chip">
            <strong>{Math.round(macros.carbs)}</strong>
            <span>carbs</span>
          </div>
          <div className="macro-chip">
            <strong>{Math.round(macros.fat)}</strong>
            <span>fat</span>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2 className="section-title" style={{ marginTop: 0, fontSize: '1.05rem' }}>
          Burned
        </h2>
        <div className="field-row">
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="burned">Samsung Health (kcal)</label>
            <input
              id="burned"
              inputMode="numeric"
              value={burnInput}
              onChange={(e) => setBurnInput(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0, justifyContent: 'end' }}>
            <label>&nbsp;</label>
            <button type="button" className="btn btn-primary btn-block" onClick={saveBurned}>
              Update
            </button>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="section-title">
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Food</h2>
          <button type="button" className="btn btn-soft btn-sm" onClick={onAdd}>
            Add
          </button>
        </div>
        {entries.length === 0 ? (
          <div className="empty">No food logged</div>
        ) : (
          <div className="entry-list">
            {entries.map((e) => (
              <article key={e.id} className="entry">
                <div>
                  <h3>{foodName(e)}</h3>
                  <div className="time">
                    {formatTime(e.consumedAt)}
                    {e.servingNote ? ` · ${e.servingNote}` : ''}
                  </div>
                </div>
                <div className="cals">{e.calories}</div>
                <div className="actions">
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => onSaveMeal(e)}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => onDelete(e.id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
