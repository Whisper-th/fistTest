import { useEffect, useState } from 'react'
import { ChevronDown, Eye, EyeOff, KeyRound, Link2, ShieldCheck, X } from 'lucide-react'
import { DEFAULT_ENDPOINT } from '../lib/constants'
import { normalizeEndpoint } from '../lib/dify'

export default function SettingsModal({ open, settings, onClose, onSave }) {
  const [apiKey, setApiKey] = useState('')
  const [endpoint, setEndpoint] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)

  useEffect(() => {
    if (!open) return
    setApiKey(settings.apiKey || '')
    setEndpoint(settings.endpoint || DEFAULT_ENDPOINT)
    setShowKey(false)
    // 默认收纳高级配置；已填写 Key 时通过折叠按钮上的徽标提示状态。
    setShowAdvanced(false)
  }, [open, settings])

  useEffect(() => {
    if (!open) return undefined
    const handler = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!open) return null

  const submit = (event) => {
    event.preventDefault()
    onSave({ apiKey: apiKey.trim(), endpoint: normalizeEndpoint(endpoint) })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-fade-in bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <form
        onSubmit={submit}
        className="relative z-10 w-full max-w-lg animate-fade-up rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <ShieldCheck size={18} className="text-indigo-600" />
              Dify API 连接配置
            </h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              默认已启用服务端演示通道，访客无需填写 API Key。
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X size={17} />
          </button>
        </div>

        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-[12px] leading-5 text-emerald-800">
          <span className="font-semibold">默认已内置演示通道，无需填写。</span>
          <br />
          仅当你希望使用自己的 Dify 应用、切换自建实例或排查接口地址时，才需要展开下方选填配置。
        </div>

        <button
          type="button"
          onClick={() => setShowAdvanced((value) => !value)}
          aria-expanded={showAdvanced}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-[12.5px] font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
        >
          <span className="flex items-center gap-2">
            <KeyRound size={14} className="text-slate-400" />
            自定义 API Key 与接口地址（选填）
            {apiKey && (
              <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10.5px] font-medium text-indigo-600">
                已填写 Key
              </span>
            )}
          </span>
          <ChevronDown
            size={15}
            className={`text-slate-400 transition-transform ${showAdvanced ? 'rotate-180' : ''}`}
          />
        </button>

        {showAdvanced && (
          <div className="mt-4 space-y-4">
            <div>
              <label className="label mb-1.5 flex items-center gap-1.5" htmlFor="api-key">
                <KeyRound size={13} className="text-slate-400" />
                Dify API Key（选填）
              </label>
              <div className="relative">
                <input
                  id="api-key"
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(event) => setApiKey(event.target.value)}
                  placeholder="留空使用站点服务端 DIFY_API_KEY；自定义 Key 通常以 app- 开头"
                  autoComplete="off"
                  spellCheck={false}
                  className="field pr-10 font-mono text-[13px]"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((value) => !value)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  title={showKey ? '隐藏' : '显示'}
                >
                  {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-5 text-slate-400">
                填写后将优先使用你的 Key；仅保存在本机浏览器 localStorage，不会写入站点代码或构建产物。
              </p>
            </div>

            <div>
              <label className="label mb-1.5 flex items-center gap-1.5" htmlFor="endpoint">
                <Link2 size={13} className="text-slate-400" />
                API Base URL / Workflow 地址（选填）
              </label>
              <input
                id="endpoint"
                type="text"
                value={endpoint}
                onChange={(event) => setEndpoint(event.target.value)}
                placeholder={DEFAULT_ENDPOINT}
                autoComplete="off"
                spellCheck={false}
                className="field font-mono text-[13px]"
              />
              <p className="mt-1.5 text-[11.5px] leading-5 text-slate-400">
                默认 <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] text-slate-600">{DEFAULT_ENDPOINT}</code>
                。部署到 Cloudflare Pages 后由 <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] text-slate-600">functions/api/dify/workflows/run.js</code> 转发；
                本地开发由 Vite proxy 转发到 <span className="text-slate-500">https://api.dify.ai/v1</span>。
                也可直接填写自建实例地址（如 <span className="text-slate-500">https://your-dify.com/v1</span>）。
              </p>
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button type="button" onClick={onClose} className="btn-ghost text-[13px]">
            取消
          </button>
          <button type="submit" className="btn-primary text-[13px]">
            保存配置
          </button>
        </div>
      </form>
    </div>
  )
}
