export type TabId = 'today' | 'add' | 'saved' | 'export' | 'settings'

const TABS: { id: TabId; icon: string; label: string }[] = [
  { id: 'today', icon: '❀', label: 'Today' },
  { id: 'add', icon: '＋', label: 'Add' },
  { id: 'saved', icon: '♡', label: 'Saved' },
  { id: 'export', icon: '↑', label: 'Export' },
  { id: 'settings', icon: '✿', label: 'Settings' },
]

type Props = {
  tab: TabId
  onChange: (tab: TabId) => void
}

export function BottomNav({ tab, onChange }: Props) {
  return (
    <nav className="bottom-nav" aria-label="Main">
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          className={`nav-btn${tab === t.id ? ' active' : ''}`}
          onClick={() => onChange(t.id)}
        >
          <span className="icon">{t.icon}</span>
          {t.label}
        </button>
      ))}
    </nav>
  )
}
