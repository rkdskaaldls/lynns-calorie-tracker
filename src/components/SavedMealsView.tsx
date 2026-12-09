import type { SavedMeal } from '../types'

type Props = {
  meals: SavedMeal[]
  onUse: (meal: SavedMeal) => void
  onDelete: (id: string) => void
}

export function SavedMealsView({ meals, onUse, onDelete }: Props) {
  return (
    <div className="stack">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">♡</div>
          Saved
        </div>
      </header>

      <section className="panel">
        {meals.length === 0 ? (
          <div className="empty">No saved meals</div>
        ) : (
          <div className="entry-list">
            {meals.map((m) => (
              <article key={m.id} className="entry">
                <div>
                  <h3>{m.nameKo || m.name}</h3>
                  <div className="time">
                    {m.servingNote || ''}
                    {m.macros?.protein != null ? ` P${m.macros.protein}` : ''}
                  </div>
                </div>
                <div className="cals">{m.calories}</div>
                <div className="actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onUse(m)}
                  >
                    Log
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => onDelete(m.id)}
                  >
                    Remove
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
