// Cloudflare Pages Function: /api/dify/workflows/run
// 生产环境同源反向代理，避免前端直连 Dify 产生 CORS / 404，并允许服务端注入 API Key。

const DEFAULT_DIFY_API_BASE = 'https://api.dify.ai/v1/workflows/run'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Max-Age': '86400',
}

function normalizeDifyUrl(input) {
  const raw = (input || '').trim() || DEFAULT_DIFY_API_BASE
  if (/\/workflows\/run\/?$/.test(raw)) return raw.replace(/\/+$/, '')
  return `${raw.replace(/\/+$/, '')}/workflows/run`
}

function jsonResponse(payload, status) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

function resolveAuthorization(request, env) {
  const clientAuth = (request.headers.get('Authorization') || '').trim()
  if (/^Bearer\s+\S+/i.test(clientAuth)) {
    return { authorization: clientAuth, source: 'client' }
  }

  const serverKey = (env?.DIFY_API_KEY || '').trim()
  if (!serverKey) {
    return { error: '服务端未配置 DIFY_API_KEY，且前端未提供有效的自定义 API Key。' }
  }

  const authorization = /^Bearer\s+/i.test(serverKey)
    ? serverKey
    : `Bearer ${serverKey}`

  return { authorization, source: 'server' }
}

export function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  })
}

export async function onRequestPost({ request, env }) {
  const auth = resolveAuthorization(request, env)
  if (auth.error) {
    return jsonResponse(
      {
        message:
          '演示通道尚未配置 Dify API Key。请在 Cloudflare Pages 环境变量中配置 DIFY_API_KEY，或在页面「高级配置」中填写自己的 Dify API Key。',
        detail: auth.error,
      },
      500,
    )
  }

  const difyUrl = normalizeDifyUrl(env?.DIFY_API_BASE)

  let requestBody
  try {
    requestBody = await request.text()
    JSON.parse(requestBody)
  } catch {
    return jsonResponse({ message: '请求体不是有效的 JSON，请检查输入内容后重试。' }, 400)
  }

  let upstream
  try {
    upstream = await fetch(difyUrl, {
      method: 'POST',
      headers: {
        'Content-Type': request.headers.get('Content-Type') || 'application/json',
        Accept: 'application/json',
        Authorization: auth.authorization,
      },
      body: requestBody,
    })
  } catch (error) {
    return jsonResponse(
      {
        message: `无法连接 Dify 服务（${difyUrl}）。请检查 Cloudflare 环境变量 DIFY_API_BASE 是否正确，或稍后重试。`,
        detail: error?.message || String(error),
      },
      502,
    )
  }

  const responseText = await upstream.text()
  const contentType = upstream.headers.get('Content-Type') || 'application/json; charset=utf-8'

  return new Response(responseText, {
    status: upstream.status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
    },
  })
}
