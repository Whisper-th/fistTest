import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Database, History, Sparkles, X } from 'lucide-react'
import Header from './components/Header'
import SettingsModal from './components/SettingsModal'
import LeftPanel from './components/LeftPanel'
import ReportView from './components/ReportView'
import HistoryTable from './components/HistoryTable'
import {
  DEFAULT_ENDPOINT,
  DEFAULT_JD,
  DEMO_CANDIDATE_NAME,
  DEMO_RESUME,
  STORAGE_KEYS,
} from './lib/constants'
import { extractFiles } from './lib/fileParser'
import { runWorkflow, normalizeEndpoint } from './lib/dify'
import { parseReport } from './lib/reportParser'
import { exportHistoryToCSV, loadJSON, saveJSON } from './lib/csv'

const createId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`

export default function App() {
  const [settings, setSettings] = useState(() => ({
    apiKey: '',
    endpoint: DEFAULT_ENDPOINT,
    ...loadJSON(STORAGE_KEYS.settings, {}),
  }))
  const [jd, setJd] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.jd) ?? DEFAULT_JD
    } catch {
      return DEFAULT_JD
    }
  })
  const [candidateName, setCandidateName] = useState('')
  const [resumeText, setResumeText] = useState('')
  const [queue, setQueue] = useState([])
  const [queueStatus, setQueueStatus] = useState({})
  const [history, setHistory] = useState(() => {
    const stored = loadJSON(STORAGE_KEYS.history, [])
    return Array.isArray(stored) ? stored : []
  })
  const [activeReport, setActiveReport] = useState(null)
  const [tab, setTab] = useState('report')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [progress, setProgress] = useState(null)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  const notify = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type })
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 3800)
    return () => clearTimeout(toastTimer.current)
  }, [toast])

  // 本地持久化
  useEffect(() => {
    saveJSON(STORAGE_KEYS.settings, settings)
  }, [settings])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.jd, jd)
    } catch {
      /* 忽略存储异常 */
    }
  }, [jd])

  useEffect(() => {
    saveJSON(STORAGE_KEYS.history, history.slice(0, 100))
  }, [history])

  // 加载计时器
  useEffect(() => {
    if (!running) return undefined
    const startedAt = Date.now()
    setElapsed(0)
    const timer = setInterval(() => setElapsed((Date.now() - startedAt) / 1000), 100)
    return () => clearInterval(timer)
  }, [running])

  const copyText = useCallback(
    async (text, successMessage = '已复制') => {
      try {
        await navigator.clipboard.writeText(text)
        notify(successMessage)
      } catch {
        try {
          const textarea = document.createElement('textarea')
          textarea.value = text
          textarea.style.position = 'fixed'
          textarea.style.opacity = '0'
          document.body.appendChild(textarea)
          textarea.select()
          document.execCommand('copy')
          document.body.removeChild(textarea)
          notify(successMessage)
        } catch {
          notify('复制失败，请手动选择文本复制', 'error')
        }
      }
    },
    [notify],
  )

  const handleAddFiles = useCallback(
    async (files) => {
      const { results, failures } = await extractFiles(files)
      if (results.length > 0) {
        const items = results.map((item) => ({
          id: createId(),
          name: item.name,
          text: item.text,
          fileName: item.file.name,
        }))
        setQueue((prev) => [...prev, ...items])
        setCandidateName(items[0].name)
        setResumeText(items[0].text)
        notify(
          results.length > 1
            ? `已解析 ${results.length} 份简历并加入筛选队列`
            : `已解析简历：${items[0].name}`,
        )
      }
      if (failures.length > 0) {
        const detail = failures.map((item) => `${item.file.name}（${item.message}）`).join('；')
        notify(`${failures.length} 个文件解析失败：${detail}`, 'error')
      }
    },
    [notify],
  )

  const handleFillDemo = useCallback(() => {
    setJd(DEFAULT_JD)
    setCandidateName(DEMO_CANDIDATE_NAME)
    setResumeText(DEMO_RESUME)
    // 队列优先于文本框参与运行；填入演示样例时清空待处理队列，确保访客可直接运行演示简历。
    setQueue([])
    setQueueStatus({})
    notify('已填入演示 JD 与脱敏简历，可直接点击「开始 AI 深度初筛」')
  }, [notify])

  const handleRun = useCallback(async () => {
    const jdSnapshot = jd.trim()
    if (!jdSnapshot) {
      notify('请先填写目标岗位 JD', 'error')
      return
    }

    const pendingQueue = queue.filter((item) => queueStatus[item.id] !== 'done')
    const batch =
      pendingQueue.length > 0
        ? pendingQueue
        : resumeText.trim()
          ? [
              {
                id: 'adhoc',
                name: candidateName.trim() || '未命名候选人',
                text: resumeText,
                fileName: null,
              },
            ]
          : []

    if (batch.length === 0) {
      notify('请先上传简历文件或粘贴简历文本', 'error')
      return
    }

    setRunning(true)
    const statusMap = {}
    if (pendingQueue.length > 0) {
      const initial = { ...queueStatus }
      for (const item of pendingQueue) initial[item.id] = 'pending'
      setQueueStatus(initial)
    }

    let successCount = 0

    try {
      for (let index = 0; index < batch.length; index += 1) {
        const item = batch[index]
        setProgress({ index: index + 1, total: batch.length, name: item.name })
        statusMap[item.id] = 'running'
        setQueueStatus((prev) => ({ ...prev, [item.id]: 'running' }))

        // 同步到左侧，让 HR 看到正在处理的简历
        setCandidateName(item.name)
        setResumeText(item.text)

        const startedAt = Date.now()
        try {
          const { markdown } = await runWorkflow({
            apiKey: (settings.apiKey || '').trim(),
            endpoint: settings.endpoint,
            jd: jdSnapshot,
            resume: item.text,
          })
          const parsed = parseReport(markdown)
          const record = {
            id: createId(),
            name: item.name || '未命名候选人',
            fileName: item.fileName || null,
            score: parsed.score,
            conclusion: parsed.conclusion,
            riskSummary: parsed.riskSummary,
            createdAt: new Date().toISOString(),
            durationMs: Date.now() - startedAt,
            markdown,
            parsed,
            jd: jdSnapshot,
          }
          setHistory((prev) => [record, ...prev])
          setActiveReport(record)
          setTab('report')
          statusMap[item.id] = 'done'
          setQueueStatus((prev) => ({ ...prev, [item.id]: 'done' }))
          successCount += 1
        } catch (error) {
          statusMap[item.id] = 'error'
          setQueueStatus((prev) => ({ ...prev, [item.id]: 'error' }))
          notify(`「${item.name}」初筛失败：${error?.message || '未知错误'}`, 'error')
        }
      }

      if (successCount > 0) {
        notify(
          batch.length > 1 ? `批量初筛完成，成功 ${successCount} / ${batch.length} 份` : 'AI 初筛完成，报告已生成',
        )
      }
    } finally {
      setRunning(false)
      setProgress(null)
      setQueue((prev) =>
        pendingQueue.length > 0 ? prev.filter((item) => statusMap[item.id] === 'error') : prev,
      )
    }
  }, [candidateName, jd, notify, queue, queueStatus, resumeText, settings])

  const handleDelete = useCallback(
    (record) => {
      const confirmed = window.confirm(`确定删除「${record.name}」的筛选记录吗？该操作不可恢复。`)
      if (!confirmed) return
      setHistory((prev) => prev.filter((item) => item.id !== record.id))
      setActiveReport((prev) => (prev && prev.id === record.id ? null : prev))
      notify('已删除该条筛选记录')
    },
    [notify],
  )

  const handleExport = useCallback(() => {
    if (history.length === 0) {
      notify('暂无可导出的筛选记录', 'error')
      return
    }
    exportHistoryToCSV(history)
    notify(`已导出 ${history.length} 条筛选记录（UTF-8 BOM）`)
  }, [history, notify])

  const handleSaveSettings = useCallback(
    (next) => {
      setSettings({ apiKey: next.apiKey, endpoint: normalizeEndpoint(next.endpoint) })
      setSettingsOpen(false)
      notify(next.apiKey ? 'API 配置已保存' : '已清空 API Key，配置已保存')
    },
    [notify],
  )

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50">
      <Header
        hasCustomKey={Boolean(settings.apiKey)}
        historyCount={history.length}
        onOpenSettings={() => setSettingsOpen(true)}
        onExport={handleExport}
      />

      <main className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[38fr_62fr] md:overflow-hidden">
        <LeftPanel
          jd={jd}
          onJdChange={setJd}
          onRestoreDefaultJD={() => {
            setJd(DEFAULT_JD)
            notify('已填入默认大模型岗位 JD')
          }}
          name={candidateName}
          onNameChange={setCandidateName}
          resumeText={resumeText}
          onResumeTextChange={setResumeText}
          queue={queue}
          queueStatus={queueStatus}
          onAddFiles={handleAddFiles}
          onRemoveQueueItem={(id) => {
            setQueue((prev) => prev.filter((item) => item.id !== id))
            setQueueStatus((prev) => {
              const next = { ...prev }
              delete next[id]
              return next
            })
          }}
          onSelectQueueItem={(item) => {
            setCandidateName(item.name)
            setResumeText(item.text)
          }}
          onClearQueue={() => {
            setQueue([])
            setQueueStatus({})
          }}
          onFillDemo={handleFillDemo}
          running={running}
          elapsed={elapsed}
          progress={progress}
          onRun={handleRun}
        />

        <section className="flex min-h-0 flex-col overflow-hidden border-slate-200 bg-white md:border-l">
          <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-slate-200 px-5">
            <div className="flex h-full items-center gap-1">
              <button
                type="button"
                onClick={() => setTab('report')}
                className={`relative flex h-full items-center gap-1.5 px-2 text-[13px] font-medium transition ${
                  tab === 'report' ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Sparkles size={14} className={tab === 'report' ? 'text-indigo-500' : ''} />
                当前评估报告
                {tab === 'report' && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-t bg-indigo-500" />}
              </button>
              <button
                type="button"
                onClick={() => setTab('history')}
                className={`relative flex h-full items-center gap-1.5 px-2 text-[13px] font-medium transition ${
                  tab === 'history' ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Database size={14} className={tab === 'history' ? 'text-indigo-500' : ''} />
                筛选历史与人才库
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10.5px] ${
                    tab === 'history' ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {history.length}
                </span>
                {tab === 'history' && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-t bg-indigo-500" />}
              </button>
            </div>

            {activeReport && tab === 'report' && (
              <span className="hidden items-center gap-1 text-[11px] text-slate-400 sm:flex">
                <History size={12} />
                报告 ID {String(activeReport.id).slice(0, 8)}
              </span>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {tab === 'report' ? (
              <ReportView key={activeReport?.id || 'empty'} record={activeReport} onCopy={copyText} />
            ) : (
              <HistoryTable
                history={history}
                activeId={activeReport?.id}
                onSelect={(record) => {
                  setActiveReport(record)
                  setTab('report')
                }}
                onDelete={handleDelete}
                onExport={handleExport}
              />
            )}
          </div>
        </section>
      </main>

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />

      {toast && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 animate-fade-up">
          <div
            className={`pointer-events-auto flex max-w-lg items-start gap-2 rounded-xl px-3.5 py-2.5 text-[12.5px] shadow-lg ring-1 ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white ring-rose-700/40'
                : 'bg-slate-900 text-white ring-slate-900/20'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
            ) : (
              <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
            )}
            <span className="leading-5">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-1 shrink-0 rounded p-0.5 text-white/60 hover:text-white"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
