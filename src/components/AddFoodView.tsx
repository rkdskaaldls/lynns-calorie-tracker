import { useEffect, useRef, useState } from 'react'
import {
  FoodForm,
  blankDraft,
  draftToEntry,
  type FoodDraft,
} from './FoodForm'
import {
  lookupBarcode,
  scanBarcodeFromVideo,
  supportsBarcodeDetector,
} from '../lib/barcode'
import { parseNutritionLabel } from '../lib/openai'
import type { FoodEntry } from '../types'

type Mode = 'manual' | 'barcode' | 'label'

type Props = {
  apiKey: string
  model: string
  initialDraft?: FoodDraft
  onSaved: (entry: Omit<FoodEntry, 'id'>, alsoSaveMeal: boolean) => void
  onToast: (msg: string) => void
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read image'))
    reader.readAsDataURL(file)
  })
}

export function AddFoodView({
  apiKey,
  model,
  initialDraft,
  onSaved,
  onToast,
}: Props) {
  const [mode, setMode] = useState<Mode>('manual')
  const [draft, setDraft] = useState<FoodDraft>(initialDraft ?? blankDraft())
  const [alsoSave, setAlsoSave] = useState(false)
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [manualCode, setManualCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const scanLoop = useRef(0)

  useEffect(() => {
    if (initialDraft) setDraft(initialDraft)
  }, [initialDraft])

  useEffect(() => {
    return () => stopCamera()
  }, [])

  function stopCamera() {
    cancelAnimationFrame(scanLoop.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setScanning(false)
  }

  async function startCamera() {
    if (!supportsBarcodeDetector()) {
      onToast('Use Chrome, or type the barcode')
      return
    }
    try {
      stopCamera()
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setScanning(true)
      const tick = async () => {
        if (!videoRef.current) return
        try {
          const code = await scanBarcodeFromVideo(videoRef.current)
          if (code) {
            stopCamera()
            await applyBarcode(code)
            return
          }
        } catch {
          /* keep scanning */
        }
        scanLoop.current = requestAnimationFrame(tick)
      }
      scanLoop.current = requestAnimationFrame(tick)
    } catch {
      onToast('Camera permission denied')
    }
  }

  async function applyBarcode(code: string) {
    setBusy(true)
    try {
      const product = await lookupBarcode(code)
      if (!product) {
        onToast('Not found')
        setDraft((d) => ({ ...d, barcode: code }))
        setMode('manual')
        return
      }
      setDraft((d) => ({
        ...d,
        name: product.nameKo || product.name,
        calories: String(product.calories),
        protein:
          product.macros?.protein != null ? String(product.macros.protein) : '',
        carbs:
          product.macros?.carbs != null ? String(product.macros.carbs) : '',
        fat: product.macros?.fat != null ? String(product.macros.fat) : '',
        servingNote: product.servingNote || '',
        barcode: product.barcode,
      }))
      setMode('manual')
      onToast('Found')
    } catch {
      onToast('Lookup failed')
    } finally {
      setBusy(false)
    }
  }

  async function onLabelFile(file: File | null) {
    if (!file) return
    if (!apiKey.trim()) {
      onToast('Add OpenAI key in Settings')
      return
    }
    setBusy(true)
    try {
      const dataUrl = await fileToDataUrl(file)
      setPreview(dataUrl)
      const parsed = await parseNutritionLabel(apiKey, model, dataUrl)
      setDraft((d) => ({
        ...d,
        name: parsed.name,
        calories: String(parsed.calories),
        protein:
          parsed.macros?.protein != null ? String(parsed.macros.protein) : '',
        carbs:
          parsed.macros?.carbs != null ? String(parsed.macros.carbs) : '',
        fat: parsed.macros?.fat != null ? String(parsed.macros.fat) : '',
        servingNote: parsed.servingNote || d.servingNote,
      }))
      setMode('manual')
      onToast('Label read')
    } catch (e) {
      onToast(e instanceof Error ? e.message.slice(0, 120) : 'Label read failed')
    } finally {
      setBusy(false)
    }
  }

  function submit() {
    if (!draft.name.trim()) {
      onToast('Add a name')
      return
    }
    if (!draft.calories.trim()) {
      onToast('Add calories')
      return
    }
    const source = draft.barcode ? 'barcode' : preview ? 'label' : 'manual'
    onSaved(draftToEntry(draft, source), alsoSave)
    setDraft(blankDraft())
    setPreview(null)
    setAlsoSave(false)
    onToast(alsoSave ? 'Logged + saved' : 'Logged')
  }

  return (
    <div className="stack">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">＋</div>
          Add
        </div>
      </header>

      <div className="tabs">
        <button
          type="button"
          className={`tab${mode === 'manual' ? ' active' : ''}`}
          onClick={() => {
            stopCamera()
            setMode('manual')
          }}
        >
          Manual
        </button>
        <button
          type="button"
          className={`tab${mode === 'barcode' ? ' active' : ''}`}
          onClick={() => setMode('barcode')}
        >
          Barcode
        </button>
        <button
          type="button"
          className={`tab${mode === 'label' ? ' active' : ''}`}
          onClick={() => {
            stopCamera()
            setMode('label')
          }}
        >
          Label
        </button>
      </div>

      {mode === 'barcode' && (
        <section className="panel">
          <div className="scanner" style={{ marginBottom: 12 }}>
            <video ref={videoRef} muted playsInline />
            {scanning && <div className="scanner-frame" />}
          </div>
          <div className="stack">
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={scanning ? stopCamera : startCamera}
              disabled={busy}
            >
              {scanning ? 'Stop' : 'Scan'}
            </button>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="barcode-manual">Barcode</label>
              <input
                id="barcode-manual"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn-soft btn-block"
              disabled={busy || !manualCode.trim()}
              onClick={() => applyBarcode(manualCode.trim())}
            >
              Look up
            </button>
          </div>
        </section>
      )}

      {mode === 'label' && (
        <section className="panel">
          {preview && <img className="preview-img" src={preview} alt="Label" />}
          <label className="btn btn-primary btn-block">
            {busy ? 'Reading…' : 'Photo'}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              disabled={busy}
              onChange={(e) => onLabelFile(e.target.files?.[0] ?? null)}
            />
          </label>
        </section>
      )}

      {mode === 'manual' && (
        <section className="panel">
          {preview && <img className="preview-img" src={preview} alt="Label" />}
          <FoodForm draft={draft} onChange={setDraft} />
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 14,
              color: 'var(--ink-soft)',
              fontWeight: 700,
              fontSize: '0.9rem',
            }}
          >
            <input
              type="checkbox"
              checked={alsoSave}
              onChange={(e) => setAlsoSave(e.target.checked)}
            />
            Save meal
          </label>
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={submit}
            disabled={busy}
          >
            Log
          </button>
        </section>
      )}
    </div>
  )
}
