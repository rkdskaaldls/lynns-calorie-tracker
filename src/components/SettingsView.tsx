import { useRef, useState } from 'react'
import type { AppData, DietGoals } from '../types'
import {
  backupToDrive,
  downloadBackup,
  restoreFromDrive,
  restoreFromFile,
} from '../lib/backup'

type Props = {
  data: AppData
  onGoals: (goals: DietGoals) => void
  onSettings: (patch: Partial<AppData['settings']>) => void
  onRestored: (data: AppData) => void
  onToast: (msg: string) => void
}

export function SettingsView({
  data,
  onGoals,
  onSettings,
  onRestored,
  onToast,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [goals, setGoals] = useState(data.goals)
  const [apiKey, setApiKey] = useState(data.settings.openaiApiKey)
  const [model, setModel] = useState(data.settings.openaiModel)
  const [clientId, setClientId] = useState(data.settings.googleClientId)

  function saveGoals() {
    onGoals({
      dailyCalories: Number(goals.dailyCalories) || 1800,
      protein:
        goals.protein !== undefined && goals.protein !== null
          ? Number(goals.protein) || undefined
          : undefined,
      carbs: goals.carbs != null ? Number(goals.carbs) || undefined : undefined,
      fat: goals.fat != null ? Number(goals.fat) || undefined : undefined,
      notes: goals.notes,
    })
    onToast('Saved')
  }

  function saveKeys() {
    onSettings({
      openaiApiKey: apiKey.trim(),
      openaiModel: model.trim() || 'gpt-4o-mini',
      googleClientId: clientId.trim(),
    })
    onToast('Saved')
  }

  async function onImportFile(file: File | null) {
    if (!file) return
    try {
      const restored = await restoreFromFile(file)
      onRestored(restored)
      onToast('Restored')
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Restore failed')
    }
  }

  async function driveBackup() {
    setBusy(true)
    try {
      await backupToDrive(clientId || data.settings.googleClientId)
      onToast('Drive backup done')
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Drive backup failed')
    } finally {
      setBusy(false)
    }
  }

  async function driveRestore() {
    setBusy(true)
    try {
      const restored = await restoreFromDrive(
        clientId || data.settings.googleClientId,
      )
      onRestored(restored)
      onToast('Drive restored')
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Drive restore failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">✿</div>
          Settings
        </div>
      </header>

      <section className="panel">
        <h2 className="section-title" style={{ marginTop: 0 }}>
          Goals
        </h2>
        <div className="field">
          <label htmlFor="goal-cal">Daily calories</label>
          <input
            id="goal-cal"
            inputMode="numeric"
            value={goals.dailyCalories}
            onChange={(e) =>
              setGoals({ ...goals, dailyCalories: Number(e.target.value) || 0 })
            }
          />
        </div>
        <div className="field-row-3">
          <div className="field">
            <label htmlFor="goal-p">Protein</label>
            <input
              id="goal-p"
              inputMode="decimal"
              value={goals.protein ?? ''}
              onChange={(e) =>
                setGoals({
                  ...goals,
                  protein:
                    e.target.value === '' ? undefined : Number(e.target.value),
                })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="goal-c">Carbs</label>
            <input
              id="goal-c"
              inputMode="decimal"
              value={goals.carbs ?? ''}
              onChange={(e) =>
                setGoals({
                  ...goals,
                  carbs:
                    e.target.value === '' ? undefined : Number(e.target.value),
                })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="goal-f">Fat</label>
            <input
              id="goal-f"
              inputMode="decimal"
              value={goals.fat ?? ''}
              onChange={(e) =>
                setGoals({
                  ...goals,
                  fat:
                    e.target.value === '' ? undefined : Number(e.target.value),
                })
              }
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor="goal-notes">Notes</label>
          <textarea
            id="goal-notes"
            rows={2}
            value={goals.notes ?? ''}
            onChange={(e) => setGoals({ ...goals, notes: e.target.value })}
          />
        </div>
        <button type="button" className="btn btn-primary btn-block" onClick={saveGoals}>
          Save
        </button>
      </section>

      <section className="panel">
        <h2 className="section-title" style={{ marginTop: 0 }}>
          OpenAI
        </h2>
        <div className="field">
          <label htmlFor="api-key">API key</label>
          <input
            id="api-key"
            type="password"
            autoComplete="off"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="model">Model</label>
          <select
            id="model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          >
            <option value="gpt-4o-mini">gpt-4o-mini</option>
            <option value="gpt-4o">gpt-4o</option>
          </select>
        </div>
        <button type="button" className="btn btn-soft btn-block" onClick={saveKeys}>
          Save
        </button>
      </section>

      <section className="panel">
        <h2 className="section-title" style={{ marginTop: 0 }}>
          Backup
        </h2>
        <div className="stack">
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={downloadBackup}
          >
            Download
          </button>
          <button
            type="button"
            className="btn btn-soft btn-block"
            onClick={() => fileRef.current?.click()}
          >
            Restore file
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => void onImportFile(e.target.files?.[0] ?? null)}
          />
        </div>
        <div className="field" style={{ marginTop: 14 }}>
          <label htmlFor="g-client">Google Client ID</label>
          <input
            id="g-client"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
          />
        </div>
        <div className="stack">
          <button
            type="button"
            className="btn btn-soft btn-block"
            disabled={busy}
            onClick={() => {
              saveKeys()
              void driveBackup()
            }}
          >
            Drive backup
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-block"
            disabled={busy}
            onClick={() => void driveRestore()}
          >
            Drive restore
          </button>
        </div>
      </section>
    </div>
  )
}
