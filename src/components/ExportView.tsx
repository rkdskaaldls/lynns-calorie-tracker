import { useMemo, useState } from 'react'
import type { AppData } from '../types'
import { buildChatGptExport } from '../lib/exportChatgpt'

type Props = {
  data: AppData
  onToast: (msg: string) => void
}

export function ExportView({ data, onToast }: Props) {
  const [days, setDays] = useState<number | 'all'>(7)
  const text = useMemo(
    () => buildChatGptExport(data, { days }),
    [data, days],
  )

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      onToast('Copied')
    } catch {
      onToast('Copy failed')
    }
  }

  function download() {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lynn-cal-${new Date().toISOString().slice(0, 10)}.txt`
    a.click()
    URL.revokeObjectURL(url)
    onToast('Downloaded')
  }

  return (
    <div className="stack">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">↑</div>
          Export
        </div>
      </header>

      <section className="panel">
        <div className="field">
          <label htmlFor="export-days">Days</label>
          <select
            id="export-days"
            value={days}
            onChange={(e) => {
              const v = e.target.value
              setDays(v === 'all' ? 'all' : Number(v))
            }}
          >
            <option value={1}>Today</option>
            <option value={3}>3</option>
            <option value={7}>7</option>
            <option value={14}>14</option>
            <option value={30}>30</option>
            <option value="all">All</option>
          </select>
        </div>
        <div className="stack">
          <button type="button" className="btn btn-primary btn-block" onClick={() => void copy()}>
            Copy for ChatGPT
          </button>
          <button type="button" className="btn btn-soft btn-block" onClick={download}>
            Download
          </button>
        </div>
      </section>

      <section className="panel">
        <pre className="export-preview">{text}</pre>
      </section>
    </div>
  )
}
