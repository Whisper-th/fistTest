import { DEFAULT_ENDPOINT } from './constants'

/**
 * 规范化用户填写的接口地址：
 * - 留空 → 使用 Vite 代理地址
 * - 填了 .../v1 或域名 → 自动补全 /workflows/run
 * - 填了完整 /workflows/run → 原样使用
 */
export function normalizeEndpoint(input) {
  const raw = (input || '').trim()
  if (!raw) return DEFAULT_ENDPOINT
  if (/\/workflows\/run\/?$/.test(raw)) return raw.replace(/\/+$/, '')
  return `${raw.replace(/\/+$/, '')}/workflows/run`
}

/**
 * 从 Dify 返回的 outputs 中提取可读文本。
 * 兼容：纯字符串、对象多字段、数组、以及「字符串里塞了 JSON」的场景。
 */
export function extractMarkdown(payload) {
  if (!payload) return ''

  const data = payload.data || payload
  const outputs = data.outputs ?? payload.outputs

  if (typeof outputs === 'string') {
    const parsed = tryJson(outputs)
    return parsed ? jsonToMarkdown(parsed) : outputs
  }

  if (Array.isArray(outputs)) {
    return outputs
      .map((item) => (typeof item === 'string' ? item : jsonToMarkdown(item)))
      .filter(Boolean)
      .join('\n\n')
  }

  if (outputs && typeof outputs === 'object') {
    const parts = []
    for (const [key, value] of Object.entries(outputs)) {
      if (value == null || value === '') continue
      if (typeof value === 'string') {
        const parsed = tryJson(value)
        parts.push(parsed && typeof parsed === 'object' ? jsonToMarkdown(parsed) : value)
      } else if (typeof value === 'number' || typeof value === 'boolean') {
        parts.push(`**${key}**：${value}`)
      } else if (Array.isArray(value)) {
        parts.push(
          `### ${key}\n` +
            value
              .map((item) =>
                typeof item === 'object' ? jsonToMarkdown(item) : `- ${String(item)}`,
              )
              .join('\n'),
        )
      } else if (typeof value === 'object') {
        parts.push(`### ${key}\n${jsonToMarkdown(value)}`)
      }
    }
    return parts.join('\n\n').trim()
  }

  return ''
}

function tryJson(text) {
  const trimmed = String(text).trim()
  if (!/^[[{]/.test(trimmed)) return null
  try {
    return JSON.parse(trimmed)
  } catch {
    return null
  }
}

function jsonToMarkdown(value, depth = 0) {
  if (value == null) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)

  const heading = (title) => `${'#'.repeat(Math.min(depth + 3, 6))} ${title}`
  const lines = []

  if (Array.isArray(value)) {
    for (const item of value) {
      if (item == null) continue
      if (typeof item === 'object') lines.push(jsonToMarkdown(item, depth + 1))
      else lines.push(`- ${String(item)}`)
    }
    return lines.filter(Boolean).join('\n')
  }

  for (const [key, val] of Object.entries(value)) {
    if (val == null || val === '') continue
    if (typeof val === 'object') {
      lines.push(`${heading(key)}\n${jsonToMarkdown(val, depth + 1)}`)
    } else if (Array.isArray(val)) {
      lines.push(`${heading(key)}\n${jsonToMarkdown(val, depth + 1)}`)
    } else {
      lines.push(`${heading(key)}\n${String(val)}`)
    }
  }

  return lines.filter(Boolean).join('\n\n')
}

export const REQUEST_TIMEOUT_MS = 120_000

function createTimeoutSignal(externalSignal) {
  const controller = new AbortController()
  let timedOut = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, REQUEST_TIMEOUT_MS)

  const handleExternalAbort = () => {
    controller.abort()
  }

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort()
    } else {
      externalSignal.addEventListener('abort', handleExternalAbort, { once: true })
    }
  }

  return {
    signal: controller.signal,
    timedOut: () => timedOut,
    cleanup: () => {
      clearTimeout(timeoutId)
      if (externalSignal) {
        externalSignal.removeEventListener('abort', handleExternalAbort)
      }
    },
  }
}

/**
 * 调用 Dify Workflow（blocking 模式）
 * 变量名严格使用 jd_test / resume_test
 * 前端等待超时：120 秒。
 */
export async function runWorkflow({ apiKey, endpoint, jd, resume, signal }) {
  const url = normalizeEndpoint(endpoint)
  const authKey = (apiKey || '').trim()
  const timeout = createTimeoutSignal(signal)

  const headers = {
    'Content-Type': 'application/json',
  }
  // 未填写自定义 Key 时交给 Cloudflare Pages Function 注入服务端 DIFY_API_KEY。
  if (authKey) {
    headers.Authorization = `Bearer ${authKey}`
  }

  let response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        inputs: {
          jd_test: jd,
          resume_test: resume,
        },
        response_mode: 'blocking',
        user: 'hr-copilot-user',
      }),
      signal: timeout.signal,
    })
  } catch (error) {
    timeout.cleanup()
    if (timeout.timedOut()) {
      throw new Error(
        '本次评估超过 120 秒仍未返回。可能是 Dify 工作流执行较久或链路网关中断，请稍后重试；若多次出现，建议联系管理员检查 Dify 工作流性能与 Cloudflare 代理超时。',
      )
    }
    if (error?.name === 'AbortError') throw error
    throw new Error(
      '网络请求失败，无法连接评估服务。请检查当前网络，或在「高级配置」中确认接口地址；生产环境还需确认 /api/dify 反向代理 Function 已部署。',
    )
  }

  try {
    const text = await response.text()
    let payload = null
    try {
      payload = text ? JSON.parse(text) : null
    } catch {
      payload = null
    }

    if (!response.ok) {
      const detail = pickErrorMessage(payload)
      const statusMessage = formatHttpError(response.status, detail, Boolean(authKey))
      throw new Error(statusMessage)
    }

    const data = payload?.data || payload
    if (data?.status === 'failed') {
      const workflowError =
        typeof data?.error === 'string'
          ? data.error
          : data?.error?.message || 'Dify 工作流执行失败，请检查工作流节点日志。'
      throw new Error(workflowError)
    }

    const markdown = extractMarkdown(payload)
    if (!markdown) {
      throw new Error('Dify 已返回，但没有解析到评估报告内容。请检查工作流输出变量是否包含 Markdown 文本。')
    }

    return {
      markdown,
      elapsedTime: data?.elapsed_time ?? null,
      totalTokens: data?.total_tokens ?? null,
      workflowRunId: data?.workflow_run_id || payload?.workflow_run_id || null,
    }
  } catch (error) {
    if (timeout.timedOut()) {
      throw new Error(
        '读取评估结果超过 120 秒。请稍后重试；若工作流耗时较长，建议改用 streaming 流式返回。',
      )
    }
    throw error
  } finally {
    timeout.cleanup()
  }
}

function pickErrorMessage(payload) {
  const candidates = [payload?.message, payload?.error, payload?.detail]
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim()
    if (candidate && typeof candidate.message === 'string' && candidate.message.trim()) {
      return candidate.message.trim()
    }
  }
  return ''
}

function formatHttpError(status, detail, hasCustomKey) {
  const suffix = detail ? `：${detail}` : ''

  if (status === 400) {
    return `请求参数或简历内容未通过 Dify 校验（400）${suffix || '，请检查 JD、简历文本以及工作流入参 jd_test / resume_test'}`
  }
  if (status === 401 || status === 403) {
    return hasCustomKey
      ? `自定义 API Key 无效、失效或无权访问该工作流（${status}）。请在「高级配置」中检查 Key；若使用演示通道，请联系管理员检查服务端 DIFY_API_KEY。`
      : `演示通道鉴权失败（${status}）。访客可展开「高级配置」填写自己的 Dify API Key，或联系站点管理员检查服务端 DIFY_API_KEY。`
  }
  if (status === 404) {
    return `评估接口不存在（404）。请检查「高级配置」中的接口地址，或确认 Cloudflare Pages Function 已部署到 /api/dify/workflows/run。`
  }
  if (status === 429) {
    return '请求过于频繁或触发 Dify 限流（429）。请稍等片刻后重试。'
  }
  if (status === 504 || status === 524) {
    return `评估服务等待超时（HTTP ${status}）。Dify 工作流可能执行过久，或 Cloudflare / 上游网关提前断开了 blocking 长连接；请稍后重试或联系管理员改为 streaming 模式。`
  }
  if (status >= 500) {
    return `评估服务暂时不可用（HTTP ${status}）${suffix || '，请稍后重试；若持续出现，请检查 Dify 服务状态、DIFY_API_BASE 与服务端日志'}`
  }

  return `Dify 接口返回异常状态 HTTP ${status}${suffix}`
}
