import { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Code2,
  Eye,
  FileSearch,
  FileText,
  Lightbulb,
  MessageSquareQuote,
  Quote,
  ShieldAlert,
  Sparkles,
  Timer,
} from 'lucide-react'
import ScoreGauge from './ScoreGauge'
import MarkdownBlock from './MarkdownBlock'
import { CONCLUSION_META } from '../lib/constants'
import { formatDateTime } from '../lib/csv'

function EvidenceTag({ children }) {
  if (!children) return null
  return (
    <span className="mt-1 flex items-start gap-1 rounded-md bg-white/70 px-2 py-1 text-[11px] leading-4 text-slate-500 ring-1 ring-inset ring-slate-200/80">
      <Quote size={10} className="mt-0.5 shrink-0 text-slate-400" />
      <span className="line-clamp-2">{children}</span>
    </span>
  )
}

function SectionHeader({ icon, title, count, tone = 'text-slate-500', action }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <span className={tone}>{icon}</span>
        <h3 className="text-[13.5px] font-semibold text-slate-800">{title}</h3>
        {typeof count === 'number' && count > 0 && (
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-500">{count}</span>
        )}
      </div>
      {action}
    </div>
  )
}

export default function ReportView({ record, onCopy }) {
  const [view, setView] = useState(() => {
    const parsed = record?.parsed
    const hasStructure =
      parsed && (parsed.score !== null || parsed.conclusion !== null || parsed.risks?.length || parsed.highlights?.length || parsed.questions?.length)
    return hasStructure ? 'visual' : 'markdown'
  })

  if (!record) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-slate-50 ring-1 ring-slate-200">
          <FileSearch size={26} className="text-slate-300" />
        </div>
        <h3 className="text-[15px] font-semibold text-slate-700">还没有评估报告</h3>
        <p className="mt-1.5 max-w-sm text-[12.5px] leading-6 text-slate-400">
          在左侧上传候选人简历（或粘贴文本），选择目标岗位 JD 后点击「开始 AI 深度初筛」，
          即可获得人岗匹配评分、防注水预警与定制化面试追问。
        </p>
        <div className="mt-5 flex items-center gap-2 rounded-xl bg-indigo-50/70 px-3.5 py-2 text-[11.5px] text-indigo-600 ring-1 ring-inset ring-indigo-100">
          <Sparkles size={13} />
          报告将自动归档到「筛选历史与人才库」
        </div>
      </div>
    )
  }

  const meta = CONCLUSION_META[record.conclusion] || CONCLUSION_META['未知']
  const risks = record.parsed?.risks || []
  const highlights = record.parsed?.highlights || []
  const questions = record.parsed?.questions || []
  const isWaterRisk = record.parsed?.isWaterRisk
  const isReject = record.conclusion === '淘汰'
  const bodyMarkdown = (record.markdown || '').replace(/^#{1,6}[^\n]*$/gm, '')
  const dangerRisk = isReject || /注水/.test(bodyMarkdown)
  const durationText =
    record.durationMs == null
      ? null
      : record.durationMs < 1000
        ? `${Math.round(record.durationMs)}ms`
        : `${(record.durationMs / 1000).toFixed(1)}s`
  const score = record.score
  const gaugeColor = record.conclusion
    ? meta.hex
    : score === null
      ? '#94a3b8'
      : score >= 75
        ? '#10b981'
        : score >= 60
          ? '#f59e0b'
          : '#f43f5e'

  const copyQuestions = () => {
    if (!questions.length) return
    const text = questions
      .map((item, index) => {
        const head = `${index + 1}. ${item.question}`
        return item.intent ? `${head}\n   考察意图：${item.intent}` : head
      })
      .join('\n')
    onCopy?.(text, `已复制 ${questions.length} 道面试题`)
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 p-5 pb-8">
      {/* 视图切换 */}
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setView('visual')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition ${
              view === 'visual' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Eye size={13} />
            可视化视图
          </button>
          <button
            type="button"
            onClick={() => setView('markdown')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition ${
              view === 'markdown' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Code2 size={13} />
            原始 Markdown
          </button>
        </div>
        {record.parsed && !record.parsed.complete && (
          <span className="flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
            <AlertTriangle size={12} />
            已启用兜底渲染
          </span>
        )}
      </div>

      {view === 'markdown' ? (
        <div className="card animate-fade-up overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-slate-600">
              <FileText size={13} className="text-slate-400" />
              模型原始输出 · {record.name}
            </span>
            <button
              type="button"
              onClick={() => onCopy?.(record.markdown, '已复制完整报告 Markdown')}
              className="btn-subtle gap-1 text-[11.5px]"
            >
              <ClipboardCopy size={12} />
              复制原文
            </button>
          </div>
          <div className="px-5 py-3">
            <MarkdownBlock markdown={record.markdown} />
          </div>
        </div>
      ) : (
        <div className="animate-fade-up space-y-4">
          {/* 总览 */}
          <div className="card overflow-hidden">
            <div className="flex flex-col items-center gap-5 p-5 sm:flex-row sm:items-center">
              <ScoreGauge score={score ?? 0} color={gaugeColor} />
              <div className="min-w-0 flex-1 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <h2 className="truncate text-[19px] font-bold tracking-tight text-slate-900">
                    {record.name || '未命名候选人'}
                  </h2>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${meta.badge}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                    {record.conclusion ? `${record.conclusion}` : '待判定'}
                  </span>
                  {score === null && (
                    <span className="text-[11px] text-slate-400">未识别到明确分数</span>
                  )}
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11.5px] text-slate-400 sm:justify-start">
                  <span className="inline-flex items-center gap-1">
                    <Timer size={12} />
                    {formatDateTime(record.createdAt)}
                  </span>
                  {durationText ? (
                    <span className="inline-flex items-center gap-1">
                      <Sparkles size={12} />
                      分析耗时 {durationText}
                    </span>
                  ) : null}
                  {record.fileName && (
                    <span className="inline-flex max-w-[220px] items-center gap-1">
                      <FileText size={12} className="shrink-0" />
                      <span className="truncate" title={record.fileName}>
                        {record.fileName}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>
            {isWaterRisk && (
              <div className="flex items-start gap-2 border-t border-rose-100 bg-rose-50/70 px-5 py-2.5 text-[11.5px] text-rose-700">
                <ShieldAlert size={14} className="mt-0.5 shrink-0" />
                <span>报告检测到「经历注水 / 夸大表述」相关信号，建议在面试中重点交叉验证。</span>
              </div>
            )}
          </div>

          {/* 风险 / 注水预警 */}
          <div
            className={`overflow-hidden rounded-2xl border shadow-sm ${
              dangerRisk ? 'border-rose-200 bg-rose-50/80' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="px-4 py-3.5">
              <SectionHeader
                icon={<AlertTriangle size={14} className={dangerRisk ? 'text-rose-500' : 'text-amber-500'} />}
                title="潜在风险与防注水预警"
                count={risks.length}
                tone={dangerRisk ? 'text-rose-500' : 'text-amber-500'}
              />
              {risks.length > 0 ? (
                <ul className="space-y-2">
                  {risks.map((item, index) => (
                    <li
                      key={index}
                      className={`rounded-xl px-3 py-2 ring-1 ring-inset ${
                        dangerRisk ? 'bg-white/80 ring-rose-100' : 'bg-slate-50/80 ring-slate-100'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span
                          className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                            dangerRisk ? 'bg-rose-400' : 'bg-amber-400'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className={`text-[12.5px] leading-6 ${dangerRisk ? 'text-rose-900' : 'text-slate-700'}`}>
                            {item.text}
                          </p>
                          <EvidenceTag>{item.evidence}</EvidenceTag>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50/60 px-3 py-2.5 text-[12.5px] text-emerald-700 ring-1 ring-inset ring-emerald-100">
                  <CheckCircle2 size={14} className="shrink-0" />
                  未发现明显的经历注水或夸大表述风险。
                </div>
              )}
            </div>
          </div>

          {/* 核心匹配亮点 */}
          <div className="card px-4 py-3.5">
            <SectionHeader
              icon={<Lightbulb size={14} className="text-emerald-500" />}
              title="核心匹配亮点"
              count={highlights.length}
              tone="text-emerald-500"
            />
            {highlights.length > 0 ? (
              <ul className="space-y-2">
                {highlights.map((item, index) => (
                  <li key={index} className="rounded-xl bg-emerald-50/50 px-3 py-2 ring-1 ring-inset ring-emerald-100/80">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 size={13} className="mt-1 shrink-0 text-emerald-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] leading-6 text-slate-700">{item.text}</p>
                        <EvidenceTag>{item.evidence}</EvidenceTag>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-[12px] text-slate-400">
                本次输出未识别到结构化的匹配亮点，可切换「原始 Markdown」查看完整分析。
              </p>
            )}
          </div>

          {/* 面试追问 */}
          <div className="card px-4 py-3.5">
            <SectionHeader
              icon={<MessageSquareQuote size={14} className="text-indigo-500" />}
              title="定制化面试追问"
              count={questions.length}
              tone="text-indigo-500"
              action={
                questions.length > 0 ? (
                  <button
                    type="button"
                    onClick={copyQuestions}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    <ClipboardCopy size={12} />
                    一键复制面试题
                  </button>
                ) : null
              }
            />
            {questions.length > 0 ? (
              <ol className="space-y-2">
                {questions.map((item, index) => (
                  <li
                    key={index}
                    className="rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50/80 to-white px-3 py-2.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-100 text-[11px] font-bold text-indigo-600">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-medium leading-6 text-slate-800">{item.question}</p>
                        {item.intent && (
                          <p className="mt-1 flex items-start gap-1 text-[11.5px] leading-5 text-slate-500">
                            <span className="mt-0.5 shrink-0 rounded bg-slate-100 px-1 py-0.5 text-[10px] font-medium text-slate-500">
                              考察意图
                            </span>
                            <span>{item.intent}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-[12px] text-slate-400">
                暂无结构化面试追问，可切换「原始 Markdown」查看完整内容。
              </p>
            )}
          </div>

          {record.parsed && !record.parsed.complete && (
            <button
              type="button"
              onClick={() => setView('markdown')}
              className="flex w-full items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-left text-[11.5px] leading-5 text-amber-800 transition hover:bg-amber-50"
            >
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>
                本次模型输出的 Markdown 结构与预设格式略有差异，部分字段可能未能完整提取。
                页面已自动保留完整内容，点击此处查看原始 Markdown。
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
