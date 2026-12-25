import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import mammoth from 'mammoth'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export const ACCEPTED_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md']

export function isAcceptedFile(file) {
  const name = (file?.name || '').toLowerCase()
  return ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext))
}

/** 由文件名推导候选人姓名，如 "张三_简历.pdf" → "张三" */
export function guessCandidateName(fileName) {
  if (!fileName) return ''
  const base = fileName.replace(/\.[^.]+$/, '')
  const cleaned = base
    .replace(/[（(](简历|resume|cv|副本|copy)[^）)]*[）)]/gi, '')
    .replace(/(简历|resume|cv|个人简历)/gi, '')
    .replace(/[_\-—.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned || base.trim()
}

function normalizeWhitespace(text) {
  return text
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

async function extractPdf(file) {
  const buffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise
  const pages = []

  try {
    for (let pageNo = 1; pageNo <= pdf.numPages; pageNo += 1) {
      const page = await pdf.getPage(pageNo)
      const content = await page.getTextContent()
      const lines = []
      let currentLine = []
      let lastY = null

      for (const item of content.items) {
        if (!item || typeof item.str !== 'string') continue
        const y = item.transform?.[5] ?? null
        if (lastY === null || y === null || Math.abs(y - lastY) <= 3) {
          currentLine.push(item.str)
        } else {
          lines.push(currentLine.join(''))
          currentLine = [item.str]
        }
        lastY = y ?? lastY
        if (item.hasEOL) {
          lines.push(currentLine.join(''))
          currentLine = []
        }
      }

      if (currentLine.length) lines.push(currentLine.join(''))
      pages.push(lines.join('\n'))
    }
  } finally {
    await pdf.destroy?.()
  }

  return pages.join('\n\n')
}

async function extractDocx(file) {
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.extractRawText({ arrayBuffer })
  return result?.value || ''
}

/**
 * 纯前端提取简历文本，支持 .pdf / .docx / .txt / .md
 */
export async function extractTextFromFile(file) {
  const name = (file?.name || '').toLowerCase()

  if (name.endsWith('.pdf')) {
    const text = await extractPdf(file)
    return normalizeWhitespace(text)
  }

  if (name.endsWith('.docx')) {
    const text = await extractDocx(file)
    return normalizeWhitespace(text)
  }

  if (name.endsWith('.txt') || name.endsWith('.md')) {
    const text = await file.text()
    return normalizeWhitespace(text)
  }

  if (name.endsWith('.doc')) {
    throw new Error('暂不支持旧版 .doc，请另存为 .docx 后重试')
  }

  throw new Error('不支持的文件格式，仅支持 PDF / DOCX / TXT / MD')
}

/**
 * 批量解析文件，返回 [{ file, name, text }]，解析失败的文件会被跳过并记录原因
 */
export async function extractFiles(files) {
  const results = []
  const failures = []

  for (const file of files) {
    try {
      const text = await extractTextFromFile(file)
      if (!text || text.replace(/\s/g, '').length < 20) {
        throw new Error('文件内容为空或无法提取文字（可能是扫描件 PDF）')
      }
      results.push({ file, name: guessCandidateName(file.name), text })
    } catch (error) {
      failures.push({ file, message: error?.message || '解析失败' })
    }
  }

  return { results, failures }
}
