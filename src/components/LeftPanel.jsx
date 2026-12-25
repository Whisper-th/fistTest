import { useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
  Wand2,
  X,
} from 'lucide-react'

const STATUS_STYLE = {
  pending: { text: '待筛选', className: 'bg-slate-100 text-slate-500' },
  running: { text: '筛选中', className: 'bg-indigo-50 text-indigo-600' },
  done: { text: '已完成', className: 'bg-emerald-50 text-emerald-600' },
  error: { text: '失败', className: 'bg-rose-50 text-rose-600' },
}

function QueueStatus({ status }) {
  const meta = STATUS_STYLE[status] || STATUS_STYLE.pending
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium ${meta.className}`}>
      {status === 'running' && <Loader2 size={10} className="animate-spin" />}
      {status === 'done' && <CheckCircle2 size={10} />}
      {status === 'error' && <AlertCircle size={10} />}
      {meta.text}
    </span>
  )
}

export default function LeftPanel({
  jd,
  onJdChange,
  onRestoreDefaultJD,
  name,
  onNameChange,
  resumeText,
  onResumeTextChange,
  queue,
  queueStatus,
  onAddFiles,
  onRemoveQueueItem,
  onSelectQueueItem,
  onClearQueue,
  onFillDemo,
  running,
  elapsed,
  progress,
  onRun,
}) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const handleFiles = (fileList) => {
    const files = Array.from(fileList || [])
    if (files.length) onAddFiles(files)
  }

  const onDrop = (event) => {
    event.preventDefault()
    setDragging(false)
    handleFiles(event.dataTransfer?.files)
  }

  const pendingCount = queue.filter((item) => queueStatus[item.id] !== 'done').length

  return (
    <section className="space-y-4 p-5 md:h-full md:overflow-y-auto md:pr-4">
      {/* 一键演示样例 */}
      <button
        type="button"
        onClick={onFillDemo}
        disabled={running}
        className="group flex w-full items-center gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-left text-white shadow-lg shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-violet-700 active:scale-[0.995] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
          <Wand2 size={17} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13.5px] font-semibold">一键填充演示样例</span>
          <span className="mt-0.5 block text-[11px] leading-4 text-indigo-100">
            自动填入大模型开发岗 JD 和脱敏测试简历，无需准备材料即可体验
          </span>
        </span>
        <Sparkles size={17} className="shrink-0 text-indigo-100 transition group-hover:rotate-6" />
      </button>

      {/* 岗位 JD */}
      <div className="card flex flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
              <FileText size={13.5} />
            </span>
            <h2 className="text-[13.5px] font-semibold text-slate-800">目标岗位 JD</h2>
            <span className="text-[10.5px] text-slate-400">{jd.length} 字</span>
          </div>
          <button type="button" onClick={onRestoreDefaultJD} className="btn-subtle gap-1" title="填入默认大模型岗位 JD">
            <RotateCcw size={12} />
            一键填入默认 JD
          </button>
        </div>
        <textarea
          value={jd}
          onChange={(event) => onJdChange(event.target.value)}
          placeholder="粘贴岗位 JD，或点击右上角「一键填入默认 JD」"
          spellCheck={false}
          className="h-40 w-full resize-none border-0 bg-transparent px-4 py-3 text-[12.5px] leading-6 text-slate-700 placeholder:text-slate-400 focus:outline-none"
        />
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-4 py-1.5">
          <span className="text-[10.5px] text-slate-400">自动保存至本地，刷新不丢失</span>
          <span className="flex items-center gap-1 text-[10.5px] text-emerald-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            已保存
          </span>
        </div>
      </div>

      {/* 简历录入 */}
      <div className="card flex flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-50 text-violet-600">
              <UserRound size={13.5} />
            </span>
            <h2 className="text-[13.5px] font-semibold text-slate-800">候选人简历</h2>
            {queue.length > 0 && (
              <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10.5px] font-medium text-indigo-600">
                队列 {queue.length} 份
              </span>
            )}
          </div>
          {queue.length > 0 && !running && (
            <button type="button" onClick={onClearQueue} className="btn-subtle text-[11.5px]">
              清空队列
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3 p-4">
          <div
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={`group flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-4 text-center transition ${
              dragging
                ? 'border-indigo-400 bg-indigo-50/70'
                : 'border-slate-300 bg-slate-50/50 hover:border-indigo-300 hover:bg-indigo-50/40'
            }`}
          >
            <div className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-white text-indigo-500 shadow-sm ring-1 ring-slate-200 transition group-hover:scale-105">
              <Upload size={15} />
            </div>
            <p className="text-[12.5px] font-medium text-slate-700">
              拖拽简历到此处，或<span className="text-indigo-600"> 点击选择文件</span>
            </p>
            <p className="mt-0.5 text-[10.5px] text-slate-400">
              支持 PDF / DOCX / TXT / MD · 可多选批量上传
            </p>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.txt,.md,application/pdf,text/plain"
              className="hidden"
              onChange={(event) => {
                handleFiles(event.target.files)
                event.target.value = ''
              }}
            />
          </div>

          {queue.length > 0 && (
            <div className="max-h-32 shrink-0 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-1.5">
              {queue.map((item) => (
                <div
                  key={item.id}
                  className="group flex items-center gap-2 rounded-lg bg-white px-2 py-1.5 text-[11.5px] ring-1 ring-slate-100 transition hover:ring-indigo-200"
                >
                  <button
                    type="button"
                    onClick={() => onSelectQueueItem(item)}
                    className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                    title="载入到下方编辑框"
                  >
                    <FileText size={12} className="shrink-0 text-slate-400" />
                    <span className="truncate text-slate-700">{item.name}</span>
                    <span className="shrink-0 text-[10px] text-slate-400">{item.text.length} 字</span>
                  </button>
                  <QueueStatus status={queueStatus[item.id]} />
                  {!running && (
                    <button
                      type="button"
                      onClick={() => onRemoveQueueItem(item.id)}
                      className="rounded p-0.5 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100"
                      title="移出队列"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <label htmlFor="candidate-name" className="shrink-0 text-[11.5px] font-medium text-slate-500">
              候选人姓名
            </label>
            <input
              id="candidate-name"
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              placeholder="上传文件后将自动识别，也可手动填写"
              className="field h-8 flex-1 px-2.5 py-1 text-[12.5px]"
            />
          </div>

          <div className="relative flex flex-col">
            <textarea
              value={resumeText}
              onChange={(event) => onResumeTextChange(event.target.value)}
              placeholder="在此粘贴纯文本简历，或通过上方上传文件自动提取文本…"
              spellCheck={false}
              className="h-44 w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[12.5px] leading-6 text-slate-700 placeholder:text-slate-400 focus:border-indigo-300 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
            <div className="mt-1 flex items-center justify-between px-0.5">
              <span className="text-[10.5px] text-slate-400">
                {resumeText.length > 0 ? `${resumeText.length} 字符` : '尚未录入简历内容'}
              </span>
              {resumeText.length > 0 && !running && (
                <button
                  type="button"
                  onClick={() => onResumeTextChange('')}
                  className="flex items-center gap-1 text-[10.5px] text-slate-400 hover:text-rose-500"
                >
                  <Trash2 size={11} />
                  清空
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 主操作按钮 */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onRun}
          disabled={running || (!resumeText.trim() && pendingCount === 0)}
          className="btn relative w-full overflow-hidden bg-gradient-to-r from-indigo-600 to-violet-600 py-3 text-[14px] font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-700 hover:to-violet-700 active:scale-[0.995] disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none"
        >
          {running ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              <span>AI 深度分析中…</span>
              <span className="rounded-md bg-white/20 px-1.5 py-0.5 font-mono text-[11px]">
                {elapsed.toFixed(1)}s
              </span>
              {progress && progress.total > 1 && (
                <span className="text-[11px] font-normal text-white/80">
                  {progress.index}/{progress.total}
                </span>
              )}
            </>
          ) : (
            <>
              <Sparkles size={16} />
              开始 AI 深度初筛
              {queue.length > 0 && (
                <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[11px]">
                  批量 {queue.length} 份
                </span>
              )}
            </>
          )}
        </button>
        {running ? (
          <div className="mt-2.5 rounded-xl border border-indigo-100 bg-indigo-50/80 px-3 py-2.5 text-[11.5px] leading-5 text-indigo-700">
            <div className="flex items-start gap-2">
              <Loader2 size={14} className="mt-0.5 shrink-0 animate-spin" />
              <div className="min-w-0">
                <p className="font-medium">
                  AI 正在拆解 JD 权重并生成评估与追问，预计耗时 10–15 秒…
                </p>
                <p className="mt-0.5 text-indigo-600/80">
                  {progress?.total > 1
                    ? `正在处理第 ${progress.index}/${progress.total} 份：${progress.name}。`
                    : progress?.name
                      ? `正在评估：${progress.name}。`
                      : ''}
                  已等待 {elapsed.toFixed(0)} 秒，前端最长等待 120 秒，请勿关闭或重复提交。
                </p>
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-1.5 text-center text-[10.5px] text-slate-400">
            默认演示通道已内置服务端 Key · 人岗匹配 + 防注水审查 + 面试追问
          </p>
        )}
      </div>
    </section>
  )
}
