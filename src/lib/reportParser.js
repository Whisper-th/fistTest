const CONCLUSION_RULES = [
  {
    value: '淘汰',
    re: /(淘汰|不合适|不匹配|不推荐|不建议|不通过|不予通过|拒绝|reject|fail)/i,
  },
  {
    value: '待定',
    re: /(待定|待观察|待确认|待沟通|观望|存疑|hold|pending|部分匹配)/i,
  },
  {
    value: '推荐',
    re: /(强烈推荐|优先推荐|推荐|建议面试|建议进入面试|通过初筛|通过|recommend|pass)/i,
  },
]

const RISK_HEADING = /(风险|注水|预警|疑点|警示|红旗|造假|夸大|concern|risk|red\s*flag)/i
const HIGHLIGHT_HEADING = /(亮点|优势|匹配点|核心匹配|加分|契合|证据|strength|highlight|match)/i
const QUESTION_HEADING = /(追问|面试|提问|考察|问题清单|question|interview)/i

// 只有带有这些关键词的「列表式加粗标题」才会被识别为板块，
// 避免把 `- **技术栈**：xxx` 这类普通条目误判成新板块
const SECTION_HINT =
  /(风险|疑点|亮点|优势|匹配|契合|加分|追问|面试|提问|考察|结论|建议|总评|评估|预警|注水|问题|strength|highlight|risk|question|interview|concern|match)/i

// 有序 / 无序列表标记（兼容 1. / 1、/ 1) / （1） / - / •）
const LIST_MARKER = /^(?:[-*•+·]\s+|\d{1,2}[.．]\s+|\d{1,2}[、)）]\s*|[（(]\d{1,2}[）)]\s*)/

// 考察意图标签，长标签优先匹配
const INTENT_LABELS =
  '考察意图|考察目的|考察方向|考察重点|考察目标|考察维度|考察要点|考察点|测评点|考点|意图|目的|考察'

/** 去掉常见的 Markdown 行内标记 */
function cleanInline(text) {
  return String(text)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`{1,3}/g, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1$2')
    .replace(/~~(.+?)~~/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

function stripMd(text) {
  return cleanInline(String(text).replace(/^#+\s*/, '').replace(/[:：]\s*$/, ''))
}

function detectScore(text) {
  const patterns = [
    /(?:综合)?(?:匹配|适配)(?:得分|评分|分数|度)\s*[:：]?\s*(?:\*\*)?\s*(\d{1,3})\s*(?:\*\*)?\s*(?:\/\s*100)?/i,
    /(?:总评分|总分|综合得分|总体得分|最终得分|初筛得分|匹配分|得分|评分|分数)\s*[:：]?\s*(?:\*\*)?\s*(\d{1,3})\s*(?:\*\*)?/i,
    /(?:得分|评分|分数)\s*(?:\*\*)?\s*[:：]?\s*[^\n\d]{0,12}(\d{1,3})\s*(?:\/\s*100|\s*分)/i,
    /(\d{1,3})\s*\/\s*100/,
    /(\d{1,3})\s*分(?!钟)/,
  ]

  for (const re of patterns) {
    const match = text.match(re)
    if (!match) continue
    const value = Number(match[1])
    if (Number.isFinite(value) && value >= 0 && value <= 100) return value
  }
  return null
}

function detectConclusion(text) {
  // 优先读取带标签的结论行
  const labelRe =
    /(?:初筛)?(?:结论|建议|判定|评级|推荐意见|录用建议|筛选结果|综合结论)\s*[:：]?\s*\**\s*\|?\s*([^\n|]{0,40})/g
  let match
  while ((match = labelRe.exec(text)) !== null) {
    const snippet = match[1] || ''
    for (const rule of CONCLUSION_RULES) {
      if (rule.re.test(snippet)) return rule.value
    }
  }

  // 退化为全文关键词计数
  const counts = CONCLUSION_RULES.map((rule) => {
    const global = new RegExp(rule.re.source, 'gi')
    const hits = text.match(global)
    return { value: rule.value, count: hits ? hits.length : 0 }
  })
  counts.sort((a, b) => b.count - a.count)
  if (counts[0].count > 0 && counts[0].count >= counts[1].count) return counts[0].value

  return null
}

function headingOf(line) {
  const text = line.trim()
  if (!text) return null

  // # / ## 标题
  let match = text.match(/^#{1,6}\s+(.+?)\s*[:：]?\s*$/)
  if (match) return { title: stripMd(match[1]), rest: '' }

  // - **板块标题**：内容（Dify 常见输出格式）
  match = text.match(/^[-*•+·]\s+\*\*(.+?)\*\*\s*[:：]?\s*(.*)$/)
  if (match && SECTION_HINT.test(match[1])) {
    return { title: stripMd(match[1]), rest: normalizeHeadingRest(match[2]) }
  }

  // 1. **板块标题**：内容
  match = text.match(/^\d{1,2}[.、)．]\s+\*\*(.+?)\*\*\s*[:：]?\s*(.*)$/)
  if (match && SECTION_HINT.test(match[1])) {
    return { title: stripMd(match[1]), rest: normalizeHeadingRest(match[2]) }
  }

  // - 【板块标题】
  match = text.match(/^[-*•+·]\s*【(.+?)】\s*[:：]?\s*(.*)$/)
  if (match) return { title: match[1], rest: normalizeHeadingRest(match[2]) }

  // **板块标题**（独占一行）
  match = text.match(/^\*\*(.+?)\*\*\s*[:：]?\s*$/)
  if (match) return { title: stripMd(match[1]), rest: '' }

  // 【板块标题】
  match = text.match(/^【(.{2,40})】\s*[:：]?\s*$/)
  if (match) return { title: match[1], rest: '' }

  // 一、板块标题
  match = text.match(/^([一二三四五六七八九十]+)[、.．]\s*(.{2,30})$/)
  if (match) return { title: match[2].replace(/[:：]\s*$/, ''), rest: '' }

  // > **板块标题**：
  match = text.match(/^>\s*\*\*(.{2,40}?)\*\*\s*[:：]\s*$/)
  if (match) return { title: stripMd(match[1]), rest: '' }

  return null
}

// 标题行冒号后如果只剩一个括注（如「（防注水）」），不当作正文内容
function normalizeHeadingRest(rest) {
  const text = (rest || '').trim()
  if (!text) return ''
  if (/^[（(][^（()）]{0,24}[）)]\s*[:：]?\s*$/.test(text)) return ''
  return text
}

function splitBlocks(markdown) {
  const lines = markdown.split('\n')
  const blocks = []
  let current = { title: '', body: [] }
  let inCode = false

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inCode = !inCode
      current.body.push(line)
      continue
    }
    const heading = inCode ? null : headingOf(line)
    if (heading) {
      blocks.push(current)
      // 标题行冒号后的内容（如「- **亮点**：1. xxx」）作为首条内容保留，避免漏抓第一条
      current = { title: heading.title, body: heading.rest ? [heading.rest] : [] }
    } else {
      current.body.push(line)
    }
  }
  blocks.push(current)

  return blocks.filter((block) => block.title || block.body.join('').trim())
}

function extractItems(bodyLines) {
  const items = []
  let buffer = ''
  const flush = () => {
    if (buffer.trim()) items.push(buffer.trim())
    buffer = ''
  }

  for (let index = 0; index < bodyLines.length; index += 1) {
    const raw = bodyLines[index]
    const line = raw.trim()
    if (!line) {
      flush()
      continue
    }
    if (LIST_MARKER.test(line)) {
      flush()
      buffer = line.replace(LIST_MARKER, '')
      continue
    }
    if (line.startsWith('|')) {
      flush()
      const cells = line
        .split('|')
        .map((cell) => cell.trim())
        .filter(Boolean)
      const nextLine = (bodyLines[index + 1] || '').trim()
      const isSeparator = cells.every((cell) => /^:?-{2,}:?$/.test(cell))
      const isTableHeader = /^\|?[\s:|-]+$/.test(nextLine) && nextLine.includes('-')
      if (cells.length && !isSeparator && !isTableHeader) {
        items.push(cells.join(' · '))
      }
      continue
    }
    if (line.startsWith('>')) {
      flush()
      items.push(line.replace(/^>\s*/, ''))
      continue
    }
    buffer = buffer ? `${buffer} ${line}` : line
  }

  flush()
  return items.map(cleanInline).filter((item) => item.length > 0)
}

function splitEvidence(input) {
  let evidence = ''
  let text = input

  const patterns = [
    /【([^】]{2,90})】/,
    /『([^』]{2,90})』/,
    /「([^」]{2,90})」/,
    /[（(]\s*(?:证据|原文|依据|出处)\s*[:：]\s*([^）)]{2,120})[）)]/i,
    /(?:证据|原文|依据|出处)\s*[:：]\s*["“]([^"”]{2,120})["”]/i,
  ]

  for (const re of patterns) {
    const match = text.match(re)
    if (match) {
      evidence = match[1].trim()
      text = text.replace(match[0], '')
      break
    }
  }

  return {
    text: text.replace(/\s+([，。；、])/g, '$1').replace(/[（(]\s*[）)]/g, '').trim(),
    evidence,
  }
}

function splitQuestion(input) {
  let text = String(input)
    .replace(/^(追问|问题|面试题|Q)\s*\d{1,2}\s*[:：.、]\s*/i, '')
    .replace(/^(?:[-*•+·]|\d{1,2}[.、)．])\s*/, '')
    .trim()

  let intent = ''

  // 形式一：显式标签，如「考察意图：验证项目深度」
  const labeledRe = new RegExp(`(?:${INTENT_LABELS})\\s*[:：]\\s*([\\s\\S]+)$`, 'i')
  const labeled = text.match(labeledRe)
  if (labeled) {
    intent = labeled[1]
    text = text.slice(0, labeled.index)
  } else {
    // 形式二：括号内考察点，如「（考察：验证项目深度）」「（考察候选人对 RAG 的理解）」
    const matches = [
      ...text.matchAll(/[（(][^（()）]*?(?:考察|意图|目的|考点)[^）)]*[）)]/g),
    ]
    const last = matches[matches.length - 1]
    if (last) {
      const inner = last[0].replace(/^[（(]/, '').replace(/[）)]$/, '')
      intent = inner.replace(new RegExp(`^(?:${INTENT_LABELS})\\s*[:：]?\\s*`, 'i'), '')
      text = `${text.slice(0, last.index)} ${text.slice(last.index + last[0].length)}`
    }
  }

  const question = text
    .replace(/[（(]\s*[）)]/g, '')
    .replace(/[（(【\[]\s*$/, '')
    .replace(/[—\-–→]{1,2}\s*$/, '')
    .replace(/[，。；、,;:：\s]+$/, '')
    .replace(/^[（(]|[）)]$/g, '')
    .trim()

  return {
    question,
    intent: intent
      .replace(/^[（(]|[）)]$/g, '')
      .replace(/[，。；、,;\s]+$/, '')
      .trim(),
  }
}

function classify(title) {
  if (!title) return null
  if (QUESTION_HEADING.test(title) && !RISK_HEADING.test(title)) return 'questions'
  if (RISK_HEADING.test(title)) return 'risks'
  if (HIGHLIGHT_HEADING.test(title)) return 'highlights'
  return null
}

/**
 * 将 Dify 输出的 Markdown 智能解析为结构化报告
 * 解析不全时不会抛错，而是通过 complete=false 让 UI 优雅降级
 */
export function parseReport(markdown) {
  const raw = String(markdown || '')
  const text = raw.replace(/\r\n?/g, '\n')

  const score = detectScore(text)
  const conclusion = detectConclusion(text)

  const blocks = splitBlocks(text)
  const buckets = { risks: [], highlights: [], questions: [] }

  for (const block of blocks) {
    const kind = classify(block.title)
    if (!kind) continue
    const items = extractItems(block.body)
    for (const item of items) {
      if (item.length < 2) continue
      if (kind === 'questions') {
        const parsed = splitQuestion(item)
        if (parsed.question) buckets.questions.push(parsed)
      } else {
        buckets[kind].push(splitEvidence(item))
      }
    }
  }

  // 兜底：若未识别到面试题区块，尝试从全文提取带问号的句子
  if (!buckets.questions.length) {
    const candidates = text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => /[？?]/.test(line) && line.length > 10 && line.length < 180)
      .slice(0, 6)
    buckets.questions = candidates.map((line) =>
      splitQuestion(cleanInline(line.replace(/^([-*•+]|\d{1,2}[.、)．])\s*/, ''))),
    )
  }

  const riskText = buckets.risks.map((item) => `${item.text}${item.evidence}`).join(' ')
  // 去掉标题行后再检测，避免「防注水预警」这类章节标题造成误判
  const bodyText = text.replace(/^#{1,6}[^\n]*$/gm, '')
  const waterSignal = /注水/.test(bodyText) || /(注水|夸大|造假|伪造|虚构|包装|存疑|不实)/.test(riskText)
  const isWaterRisk = waterSignal

  const riskSummary =
    buckets.risks
      .map((item) => item.text)
      .filter(Boolean)
      .slice(0, 2)
      .join('；')
      .slice(0, 80) || (isWaterRisk ? '报告提示存在经历注水风险，请重点核验' : '未发现明显风险')

  const complete = score !== null && conclusion !== null && buckets.questions.length + buckets.highlights.length + buckets.risks.length > 0

  return {
    score,
    conclusion,
    risks: buckets.risks,
    highlights: buckets.highlights,
    questions: buckets.questions,
    riskSummary,
    isWaterRisk,
    complete,
    raw,
  }
}
