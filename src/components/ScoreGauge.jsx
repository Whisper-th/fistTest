export default function ScoreGauge({ score = 0, color = '#6366f1', size = 148, label = '综合匹配分' }) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0))
  const stroke = 12
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dash = (safeScore / 100) * circumference

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#eef2f7" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="flex items-baseline gap-0.5">
          <span className="text-[34px] font-bold leading-none tracking-tight text-slate-900">{safeScore}</span>
          <span className="text-xs font-medium text-slate-400">分</span>
        </div>
        <span className="mt-1 text-[11px] font-medium tracking-wide text-slate-400">{label}</span>
      </div>
    </div>
  )
}
