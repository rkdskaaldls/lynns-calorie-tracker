type Props = {
  value: number
  max: number
}

export function ProgressRing({ value, max }: Props) {
  const pct = max > 0 ? Math.min(value / max, 1) : 0
  const r = 44
  const c = 2 * Math.PI * r
  const offset = c * (1 - pct)
  const over = value > max

  return (
    <div className="ring" aria-hidden>
      <svg viewBox="0 0 108 108">
        <circle
          cx="54"
          cy="54"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="10"
        />
        <circle
          cx="54"
          cy="54"
          r={r}
          fill="none"
          stroke={over ? '#ff6b8a' : '#f56aa3'}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
        <g transform="rotate(90 54 54)">
          <text
            x="54"
            y="50"
            textAnchor="middle"
            fill="#d94d88"
            fontFamily="Fredoka, sans-serif"
            fontSize="18"
            fontWeight="600"
          >
            {Math.round(pct * 100)}%
          </text>
          <text
            x="54"
            y="68"
            textAnchor="middle"
            fill="#b07a90"
            fontFamily="Nunito, sans-serif"
            fontSize="10"
          >
            of goal
          </text>
        </g>
      </svg>
    </div>
  )
}
