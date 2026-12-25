import { useMemo, useState } from 'react'
import { ArrowDownWideNarrow, Clock3, Download, Eye, Inbox, Trash2 } from 'lucide-react'
import { CONCLUSION_META } from '../lib/constants'
import { formatDateTime } from '../lib/csv'

const FILTERS = [
  { key: '全部', label: '全部' },
  { key: '推荐', label: '推荐' },
  { key: '待定', label: '待定' },
  { key: '淘汰', label: '淘汰' },
]

function scoreColor(score) {
  if (score === null || score === undefined) return 'text-slate-400'
  if (score >= 75) return 'text-emerald-600'
  if (score >= 60) return 'text-amber-600'
  return 'text-rose-600'
}

export default function HistoryTable({ history, activeId, onSelect, onDelete, onExport }) {
  const [filter, setFilter] = useState('全部')
  const [sortMode, setSortMode] = useState('time')

  const counts = useMemo(() => {
    const base = { 全部: history.length, 推荐: 0, 待定: 0, 淘汰: 0 }
    for (const record of history) {
      if (record.conclusion && base[record.conclusion] !== undefined) base[record.conclusion] += 1
    }
    return base
  }, [history])

  const rows = useMemo(() => {
    const filtered = filter === '全部' ? history : history.filter((record) => record.conclusion === filter)
    const list = [...filtered]
    if (sortMode === 'score') {
      list.sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
    } else {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    }
    return list
  }, [history, filter, sortMode])

  if (history.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-slate-50 ring-1 ring-slate-200">
          <Inbox size={26} className="text-slate-300" />
        </div>
        <h3 className="text-[15px] font-semibold text-slate-700">人才库还是空的</h3>
        <p className="mt-1.5 max-w-sm text-[12.5px] leading-6 text-slate-400">
          完成第一次 AI 初筛后，候选人会自动归档到这里，支持按结论筛选、按分数排序与 CSV 导出。
        </p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 px-5 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition ${
                filter === item.key
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100/80 text-slate-500 hover:bg-slate-100 hover:text-slate-700'
              }`}
            >
              {item.label}
              <span
                className={`rounded px-1 text-[10.5px] ${
                  filter === item.key ? 'bg-white/20 text-white' : 'bg-white text-slate-400'
                }`}
              >
                {counts[item.key] ?? 0}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSortMode((mode) => (mode === 'score' ? 'time' : 'score'))}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px] font-medium transition ${
              sortMode === 'score'
                ? 'border-indigo-200 bg-indigo-50 text-indigo-600'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
            }`}
            title="切换排序方式"
          >
            {sortMode === 'score' ? <ArrowDownWideNarrow size={12} /> : <Clock3 size={12} />}
            {sortMode === 'score' ? '分数从高到低' : '按筛选时间'}
          </button>
          <button
            type="button"
            onClick={onExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-slate-500 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
          >
            <Download size={12} />
            导出 CSV
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full border-separate border-spacing-0 text-left">
          <thead className="sticky top-0 z-10 bg-white/95 backdrop-blur">
            <tr className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
              <th className="border-b border-slate-100 px-5 py-2.5 font-medium">候选人</th>
              <th className="border-b border-slate-100 px-3 py-2.5 text-center font-medium">匹配分</th>
              <th className="border-b border-slate-100 px-3 py-2.5 text-center font-medium">初筛结论</th>
              <th className="border-b border-slate-100 px-3 py-2.5 font-medium">核心风险摘要</th>
              <th className="border-b border-slate-100 px-3 py-2.5 font-medium">筛选时间</th>
              <th className="border-b border-slate-100 px-3 py-2.5 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((record) => {
              const meta = CONCLUSION_META[record.conclusion] || CONCLUSION_META['未知']
              const active = record.id === activeId
              return (
                <tr
                  key={record.id}
                  onClick={() => onSelect(record)}
                  className={`cursor-pointer text-[12.5px] transition hover:bg-indigo-50/40 ${
                    active ? 'bg-indigo-50/60' : ''
                  }`}
                >
                  <td className="max-w-[160px] border-b border-slate-50 px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-semibold text-slate-500">
                        {(record.name || '?').slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-800">{record.name || '未命名候选人'}</p>
                        {record.fileName && (
                          <p className="truncate text-[10.5px] text-slate-400" title={record.fileName}>
                            {record.fileName}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="border-b border-slate-50 px-3 py-3 text-center">
                    <span className={`text-[14px] font-bold tabular-nums ${scoreColor(record.score)}`}>
                      {record.score ?? '—'}
                    </span>
                  </td>
                  <td className="border-b border-slate-50 px-3 py-3 text-center">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                      {record.conclusion || '待判定'}
                    </span>
                  </td>
                  <td className="max-w-[220px] border-b border-slate-50 px-3 py-3">
                    <p className="truncate text-slate-500" title={record.riskSummary}>
                      {record.riskSummary || '—'}
                    </p>
                  </td>
                  <td className="whitespace-nowrap border-b border-slate-50 px-3 py-3 text-[11.5px] text-slate-400">
                    {formatDateTime(record.createdAt)}
                  </td>
                  <td className="border-b border-slate-50 px-3 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          onSelect(record)
                        }}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                        title="查看报告"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          onDelete(record)
                        }}
                        className="rounded-lg p-1.5 text-slate-300 transition hover:bg-rose-50 hover:text-rose-500"
                        title="删除记录"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-[12.5px] text-slate-400">
                  当前筛选条件下暂无记录
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-2 text-[11px] text-slate-400">
        <span>共 {rows.length} 条记录 · 点击任意行可查看完整报告</span>
        <span>数据仅保存在本地浏览器</span>
      </div>
    </div>
  )
}
