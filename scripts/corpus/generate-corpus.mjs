import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { fakerZH_CN as faker } from '@faker-js/faker'
import { Document, Packer, Paragraph, HeadingLevel, TextRun } from 'docx'
import ExcelJS from 'exceljs'
import PDFDocument from 'pdfkit'
import PptxGenJS from 'pptxgenjs'
import sharp from 'sharp'

import {
  actionPool,
  bulletPatterns,
  categoryLabels,
  categoryTopicPools,
  corpusSeed,
  goalPool,
  paragraphPatterns,
  renderTemplate,
  riskPool,
  slideTitlePatterns,
  stakeholderPool,
  supportedFormats,
  titlePatterns,
} from './templates.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outputRoot = path.join(__dirname, 'output')
const manifestPath = path.join(outputRoot, 'manifest.json')
const summaryPath = path.join(outputRoot, 'summary.json')
const countPerFormat = Number(process.env.CORPUS_COUNT_PER_FORMAT || 168)
const categories = ['career', 'leadership', 'project']

faker.seed(corpusSeed)

await fs.rm(outputRoot, { recursive: true, force: true })
for (const format of supportedFormats) {
  await fs.mkdir(path.join(outputRoot, format), { recursive: true })
}

const manifest = []
const counters = Object.fromEntries(supportedFormats.map((format) => [format, 0]))

for (const format of supportedFormats) {
  for (let index = 0; index < countPerFormat; index += 1) {
    const category = categories[index % categories.length]
    const topic = categoryTopicPools[category][index % categoryTopicPools[category].length]
    const record = buildRecord({ format, index, category, topic })
    const filePath = path.join(outputRoot, format, `${record.id}.${format}`)

    await renderRecord(filePath, record)
    const buffer = await fs.readFile(filePath)

    manifest.push({
      id: record.id,
      title: record.title,
      category: record.category,
      categoryLabel: categoryLabels[record.category],
      topic: record.topic,
      format,
      extension: format,
      source: record.source,
      tags: record.tags,
      relativePath: path.relative(outputRoot, filePath),
      bytes: buffer.byteLength,
      sha256: crypto.createHash('sha256').update(buffer).digest('hex'),
    })
    counters[format] += 1
  }
}

const summary = {
  seed: corpusSeed,
  totalDocuments: manifest.length,
  generatedAt: new Date().toISOString(),
  countPerFormat,
  formats: counters,
  requiredFormatsPresent: supportedFormats.every((format) => counters[format] > 0),
}

await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2))
await fs.writeFile(summaryPath, JSON.stringify(summary, null, 2))

console.log(`Generated ${manifest.length} corpus documents into ${outputRoot}`)
console.log(JSON.stringify(summary, null, 2))

function buildRecord({ format, index, category, topic }) {
  const id = `${category}_${format}_${String(index + 1).padStart(4, '0')}`
  const title = renderTemplate(titlePatterns[index % titlePatterns.length], { topic })
  const bullets = bulletPatterns.map((pattern, bulletIndex) =>
    renderTemplate(pattern, {
      goal: goalPool[(index + bulletIndex) % goalPool.length],
      action: actionPool[(index + bulletIndex) % actionPool.length],
      risk: riskPool[(index + bulletIndex) % riskPool.length],
      stakeholder: stakeholderPool[(index + bulletIndex) % stakeholderPool.length],
    }),
  )
  const paragraphs = paragraphPatterns[category].map((pattern, paragraphIndex) =>
    renderTemplate(pattern, { topic, index: index + paragraphIndex }),
  )

  return {
    id,
    format,
    category,
    topic,
    title,
    bullets,
    paragraphs,
    tags: [category, topic, format, 'synthetic', 'deterministic'],
    source: `ismart synthetic corpus / ${categoryLabels[category]}`,
  }
}

async function renderRecord(filePath, record) {
  switch (record.format) {
    case 'md':
      return renderMarkdown(filePath, record)
    case 'docx':
      return renderDocx(filePath, record)
    case 'pptx':
      return renderPptx(filePath, record)
    case 'xlsx':
      return renderXlsx(filePath, record)
    case 'png':
      return renderPng(filePath, record)
    case 'pdf':
      return renderPdf(filePath, record)
    default:
      throw new Error(`Unsupported format ${record.format}`)
  }
}

async function renderMarkdown(filePath, record) {
  const lines = [
    `# ${record.title}`,
    '',
    `- 分类：${categoryLabels[record.category]}`,
    `- 主题：${record.topic}`,
    `- 来源：${record.source}`,
    '',
    '## 摘要',
    '',
    ...record.paragraphs,
    '',
    '## 要点',
    '',
    ...record.bullets.map((bullet) => `- ${bullet}`),
    '',
  ]
  await fs.writeFile(filePath, lines.join('\n'), 'utf8')
}

async function renderDocx(filePath, record) {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({ text: record.title, heading: HeadingLevel.HEADING_1 }),
          new Paragraph(`分类：${categoryLabels[record.category]}`),
          new Paragraph(`来源：${record.source}`),
          ...record.paragraphs.map((paragraph) => new Paragraph(paragraph)),
          ...record.bullets.map(
            (bullet) =>
              new Paragraph({
                bullet: { level: 0 },
                children: [new TextRun(bullet)],
              }),
          ),
        ],
      },
    ],
  })

  const buffer = await Packer.toBuffer(doc)
  await fs.writeFile(filePath, buffer)
}

async function renderPptx(filePath, record) {
  const pptx = new PptxGenJS()
  pptx.author = 'OpenAI Codex'
  pptx.company = 'iSmart Demo'
  pptx.subject = record.topic
  pptx.title = record.title
  pptx.layout = 'LAYOUT_WIDE'

  const cover = pptx.addSlide()
  cover.addText(record.title, { x: 0.6, y: 0.6, w: 11, h: 0.8, fontSize: 24, bold: true, color: '1F2937' })
  cover.addText(`分类：${categoryLabels[record.category]}\n来源：${record.source}`, {
    x: 0.8,
    y: 1.5,
    w: 5.6,
    h: 1.0,
    fontSize: 12,
    color: '475569',
  })
  cover.addText(record.paragraphs.join('\n\n'), {
    x: 0.8,
    y: 2.5,
    w: 11,
    h: 2.5,
    fontSize: 16,
    color: '111827',
    margin: 0.08,
  })

  slideTitlePatterns.forEach((pattern, index) => {
    const slide = pptx.addSlide()
    slide.addText(renderTemplate(pattern, { topic: record.topic }), {
      x: 0.6,
      y: 0.5,
      w: 10.4,
      h: 0.6,
      fontSize: 22,
      bold: true,
      color: '1D4ED8',
    })
    slide.addText(record.paragraphs[index % record.paragraphs.length], {
      x: 0.8,
      y: 1.6,
      w: 5.6,
      h: 2.4,
      fontSize: 15,
      color: '334155',
      margin: 0.05,
    })
    slide.addText(record.bullets.map((bullet) => ({ text: bullet, options: { bullet: { indent: 18 } } })), {
      x: 6.7,
      y: 1.6,
      w: 5.2,
      h: 2.8,
      fontSize: 15,
      color: '334155',
      breakLine: true,
      margin: 0.08,
    })
  })

  await pptx.writeFile({ fileName: filePath })
}

async function renderXlsx(filePath, record) {
  const workbook = new ExcelJS.Workbook()
  const summarySheet = workbook.addWorksheet('Summary')
  summarySheet.columns = [
    { header: '字段', key: 'field', width: 18 },
    { header: '内容', key: 'value', width: 48 },
  ]
  summarySheet.addRows([
    { field: '标题', value: record.title },
    { field: '分类', value: categoryLabels[record.category] },
    { field: '主题', value: record.topic },
    { field: '来源', value: record.source },
  ])

  const actionSheet = workbook.addWorksheet('Actions')
  actionSheet.columns = [
    { header: '序号', key: 'index', width: 10 },
    { header: '动作项', key: 'bullet', width: 56 },
  ]
  record.bullets.forEach((bullet, index) => actionSheet.addRow({ index: index + 1, bullet }))

  const narrativeSheet = workbook.addWorksheet('Narrative')
  narrativeSheet.columns = [{ header: '段落', key: 'paragraph', width: 80 }]
  record.paragraphs.forEach((paragraph) => narrativeSheet.addRow({ paragraph }))

  await workbook.xlsx.writeFile(filePath)
}

async function renderPng(filePath, record) {
  const svg = `
  <svg width="1440" height="900" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#E0F2FE"/>
        <stop offset="100%" stop-color="#F8FAFC"/>
      </linearGradient>
    </defs>
    <rect width="1440" height="900" fill="url(#bg)"/>
    <rect x="72" y="72" width="1296" height="756" rx="24" fill="#FFFFFF" stroke="#BFDBFE" stroke-width="2"/>
    <text x="120" y="160" font-size="42" font-family="Arial, sans-serif" font-weight="700" fill="#1E3A8A">${escapeXml(record.title)}</text>
    <text x="120" y="220" font-size="24" font-family="Arial, sans-serif" fill="#475569">分类：${escapeXml(categoryLabels[record.category])}</text>
    <text x="120" y="260" font-size="24" font-family="Arial, sans-serif" fill="#475569">主题：${escapeXml(record.topic)}</text>
    <text x="120" y="320" font-size="26" font-family="Arial, sans-serif" fill="#0F172A">${escapeXml(record.paragraphs[0])}</text>
    <text x="120" y="380" font-size="26" font-family="Arial, sans-serif" fill="#0F172A">${escapeXml(record.paragraphs[1])}</text>
    <text x="120" y="440" font-size="26" font-family="Arial, sans-serif" fill="#0F172A">${escapeXml(record.paragraphs[2])}</text>
    <text x="120" y="560" font-size="24" font-family="Arial, sans-serif" font-weight="700" fill="#1D4ED8">关键动作</text>
    ${record.bullets.map((bullet, index) => `<text x="140" y="${620 + index * 46}" font-size="24" font-family="Arial, sans-serif" fill="#334155">• ${escapeXml(bullet)}</text>`).join('')}
  </svg>`

  await sharp(Buffer.from(svg)).png().toFile(filePath)
}

async function renderPdf(filePath, record) {
  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48 })
    const stream = createWriteStream(filePath)
    doc.pipe(stream)

    stream.on('finish', resolve)
    stream.on('error', reject)

    doc.fontSize(22).fillColor('#1E3A8A').text(record.title)
    doc.moveDown(0.5)
    doc.fontSize(12).fillColor('#475569').text(`分类：${categoryLabels[record.category]}`)
    doc.text(`主题：${record.topic}`)
    doc.text(`来源：${record.source}`)
    doc.moveDown()
    doc.fontSize(14).fillColor('#111827')
    for (const paragraph of record.paragraphs) {
      doc.text(paragraph, { lineGap: 4 })
      doc.moveDown(0.5)
    }
    doc.moveDown(0.5)
    doc.fontSize(13).fillColor('#0F172A')
    for (const bullet of record.bullets) {
      doc.text(`• ${bullet}`, { indent: 14, lineGap: 3 })
    }
    doc.end()
  })
}

function escapeXml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}
