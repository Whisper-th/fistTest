import { Bot, Download, Settings2 } from 'lucide-react'

export default function Header({ hasCustomKey, historyCount, onOpenSettings, onExport }) {
  return (
    <header className="z-20 flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/85 px-5 backdrop-blur-md lg:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/30">
          <Bot size={19} strokeWidth={2.1} />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-[15px] font-semibold tracking-tight text-slate-900">
            AI 简历初筛工作台 <span className="text-slate-300">·</span>{' '}
            <span className="text-indigo-600">HR Copilot</span>
          </h1>
          <p className="hidden text-[11.5px] text-slate-400 sm:block">
            人岗匹配 · 防注水审查 · 面试追问生成
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenSettings}
          className="group inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
          title={
            hasCustomKey
              ? '已使用自定义 Dify API Key / 接口地址，点击修改'
              : '默认使用服务端演示通道；也可展开配置填写自己的 Dify API Key'
          }
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span className="hidden sm:inline">{hasCustomKey ? '自定义 Key' : '演示通道'}</span>
          <Settings2 size={15} className="text-slate-400 transition group-hover:text-slate-600" />
        </button>

        <button
          type="button"
          onClick={onExport}
          disabled={historyCount === 0}
          className="btn-primary px-3.5 py-2 text-[13px]"
          title="导出全部筛选记录为 CSV"
        >
          <Download size={15} />
          <span className="hidden sm:inline">导出筛选结果 (CSV)</span>
          <span className="sm:hidden">导出</span>
          {historyCount > 0 && (
            <span className="ml-0.5 rounded-md bg-white/20 px-1.5 py-0.5 text-[10.5px] font-semibold">
              {historyCount}
            </span>
          )}
        </button>
      </div>
    </header>
  )
}
