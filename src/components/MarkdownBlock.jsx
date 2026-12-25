import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const components = {
  h1: (props) => <h1 className="mb-3 mt-6 text-xl font-bold text-slate-900 first:mt-0" {...props} />,
  h2: (props) => (
    <h2 className="mb-2 mt-6 border-b border-slate-100 pb-1.5 text-lg font-semibold text-slate-900 first:mt-0" {...props} />
  ),
  h3: (props) => <h3 className="mb-2 mt-5 text-[15px] font-semibold text-slate-800 first:mt-0" {...props} />,
  h4: (props) => <h4 className="mb-1.5 mt-4 text-sm font-semibold text-slate-800" {...props} />,
  p: (props) => <p className="my-2 text-[13.5px] leading-7 text-slate-700" {...props} />,
  ul: (props) => <ul className="my-2 list-disc space-y-1.5 pl-5 text-[13.5px] leading-7 text-slate-700" {...props} />,
  ol: (props) => <ol className="my-2 list-decimal space-y-1.5 pl-5 text-[13.5px] leading-7 text-slate-700" {...props} />,
  li: (props) => <li className="pl-0.5 marker:text-slate-400" {...props} />,
  strong: (props) => <strong className="font-semibold text-slate-900" {...props} />,
  em: (props) => <em className="text-slate-600" {...props} />,
  blockquote: (props) => (
    <blockquote className="my-3 rounded-r-lg border-l-4 border-indigo-200 bg-indigo-50/50 px-4 py-2 text-slate-700" {...props} />
  ),
  hr: () => <hr className="my-5 border-slate-200" />,
  a: (props) => <a className="text-indigo-600 underline underline-offset-2" target="_blank" rel="noreferrer" {...props} />,
  table: (props) => (
    <div className="my-3 overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full border-collapse text-left text-[13px]" {...props} />
    </div>
  ),
  thead: (props) => <thead className="bg-slate-50 text-slate-600" {...props} />,
  th: (props) => <th className="border-b border-slate-200 px-3 py-2 font-semibold" {...props} />,
  td: (props) => <td className="border-b border-slate-100 px-3 py-2 align-top text-slate-700" {...props} />,
  code: ({ className, children, ...props }) => {
    const isBlock = /language-/.test(className || '')
    if (!isBlock) {
      return (
        <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12.5px] text-rose-600" {...props}>
          {children}
        </code>
      )
    }
    return (
      <code className={`font-mono text-[12.5px] text-slate-100 ${className || ''}`} {...props}>
        {children}
      </code>
    )
  },
  pre: (props) => (
    <pre className="my-3 overflow-x-auto rounded-xl bg-slate-900 p-4 text-[12.5px] leading-6 text-slate-100" {...props} />
  ),
}

export default function MarkdownBlock({ markdown }) {
  return (
    <div className="markdown-body">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown || ''}
      </ReactMarkdown>
    </div>
  )
}
